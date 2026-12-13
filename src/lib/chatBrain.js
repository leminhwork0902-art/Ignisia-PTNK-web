/*
 * Bộ não phía máy chủ của Bé Lửa (dùng trong api/chat.js, chạy được cả trong Node lẫn bài kiểm tra).
 *   - takeQuota: trừ một lượt trong hạn mức hỏi AI mỗi ngày (khách 15, thành viên 40) bằng hàm SQL chat_quota_take.
 *   - fetchBotKnowledge: đọc FAQ, ghi chú kiến thức và nội dung động do quản trị viên sửa. Người đã đăng nhập dùng
 *     chính token của họ nên RLS tự quyết định có được thấy mục "chỉ thành viên" hay không (không dùng service_role).
 *   - buildKnowledgeContext: chọn các mục liên quan tới câu hỏi để đưa cho AI.
 * Mọi hàm đều "thất bại êm": lỗi mạng / bảng chưa tạo thì trả null, trợ lý vẫn trả lời bằng dữ liệu nền.
 */
import { INTRO } from '../data/introContent.js';
import { mergeSections } from './contentCore.js';
import { createFaqEngine, faqText, mergeFaq, rowToFaq, visibleFaq } from './faqEngine.js';
import { buildIndex, rankItems } from './fuzzy.js';
import { pickLang, squeeze } from './chatText.js';

export const GUEST_DAILY_LIMIT = 15;
export const MEMBER_DAILY_LIMIT = 40;
const TIMEOUT_MS = 3000;

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function headersFor(anonKey, token) {
  return {
    apikey: anonKey,
    Authorization: `Bearer ${token || anonKey}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

/**
 * Trừ một lượt. Trả về { allowed, used, limit, member } hoặc null nếu không hỏi được (hàm SQL chưa cài, lỗi mạng...).
 * Khi null, máy chủ vẫn cho hỏi nhưng dùng bộ đếm tạm trong bộ nhớ.
 */
export async function takeQuota({ url, anonKey, token = '', guestKey = '', fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  if (!base || !anonKey || typeof fetchImpl !== 'function') return null;
  try {
    const res = await fetchImpl(`${base}/rest/v1/rpc/chat_quota_take`, {
      method: 'POST',
      headers: headersFor(anonKey, token),
      body: JSON.stringify({ p_guest_key: String(guestKey || '').slice(0, 64), p_guest_limit: GUEST_DAILY_LIMIT, p_member_limit: MEMBER_DAILY_LIMIT }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!isPlain(d) || typeof d.allowed !== 'boolean') return null;
    return { allowed: d.allowed, used: Number(d.used) || 0, limit: Number(d.limit) || 0, member: d.member === true };
  } catch {
    return null;
  }
}

/**
 * Xem còn bao nhiêu lượt hôm nay mà KHÔNG trừ lượt (hàm SQL chat_quota_peek, supabase/dot-12c-bot-questions.sql).
 * Trả về { used, limit, member } hoặc null nếu hàm chưa cài / lỗi mạng (giao diện khi đó nói mức mặc định).
 */
export async function peekQuota({ url, anonKey, token = '', guestKey = '', fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  if (!base || !anonKey || typeof fetchImpl !== 'function') return null;
  try {
    const res = await fetchImpl(`${base}/rest/v1/rpc/chat_quota_peek`, {
      method: 'POST',
      headers: headersFor(anonKey, token),
      body: JSON.stringify({ p_guest_key: String(guestKey || '').slice(0, 64), p_guest_limit: GUEST_DAILY_LIMIT, p_member_limit: MEMBER_DAILY_LIMIT }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!isPlain(d) || !Number(d.limit)) return null;
    return { used: Number(d.used) || 0, limit: Number(d.limit) || 0, member: d.member === true };
  } catch {
    return null;
  }
}

/** Đọc FAQ + ghi chú + nội dung động. Mỗi nguồn lỗi thì chỉ nguồn đó là null. Luôn lọc status=published để bản nháp không lọt vào bộ nhớ tạm. */
export async function fetchBotKnowledge({ url, anonKey, token = '', fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  if (!base || !anonKey || typeof fetchImpl !== 'function') return null;
  const headers = headersFor(anonKey, token);
  const get = async (path) => {
    try {
      const res = await fetchImpl(`${base}/rest/v1/${path}`, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  };
  const [faq, notes, content] = await Promise.all([
    get('faq?select=id,category,q,a,kw,link,audience,status,sort&status=eq.published&order=sort.asc&limit=600'),
    get('bot_notes?select=id,title,body,audience,sort&status=eq.published&order=sort.asc&limit=200'),
    get('site_content?select=key,value&or=(key.like.intro.*,key.eq.recruit)&limit=100'),
  ]);
  return { faq, notes, content, fetchedAt: Date.now() };
}

/** Bảng key → value của nội dung động. */
export function contentMap(rows) {
  const out = {};
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    if (r && typeof r.key === 'string') out[r.key] = r.value;
  });
  return out;
}

/** INTRO gốc ghép với bản quản trị viên đã sửa (bản sửa sai kiểu bị bỏ qua, giống ở trang web). */
export function mergedIntro(content) {
  return mergeSections(INTRO, contentMap(content), 'intro.');
}

/**
 * Các đoạn kiến thức gắn với câu hỏi.
 * @returns {string[]} các dòng; rỗng nếu không có gì đủ liên quan
 */
export function buildKnowledgeContext({ knowledge, seedFaq = [], question = '', previous = '', lang = 'vi', member = false, maxChars = 1800 } = {}) {
  if (!question) return [];
  const query = String(question).trim().length < 24 && previous ? `${question} ${previous}` : question;
  const faqList = visibleFaq(mergeFaq(seedFaq, knowledge && knowledge.faq), { member });
  const lines = [];
  let used = 0;
  const push = (text) => {
    if (used + text.length + 1 > maxChars) return false;
    lines.push(text);
    used += text.length + 1;
    return true;
  };

  if (faqList.length) {
    const hits = createFaqEngine(faqList).search(query, { limit: 3, threshold: 0.45 });
    if (hits.length) {
      push('Câu hỏi thường gặp liên quan (đã được CLB duyệt, ưu tiên dùng):');
      for (const h of hits) {
        if (!push(`  + Hỏi: ${faqText(h.item, 'q', lang)} | Đáp: ${squeeze(faqText(h.item, 'a', lang), 330)}`)) break;
      }
    }
  }

  const notes = (knowledge && Array.isArray(knowledge.notes) ? knowledge.notes : [])
    .filter((n) => n && n.title && n.body && (n.audience !== 'member' || member));
  if (notes.length) {
    const idx = buildIndex(notes.map((n) => `${n.title} ${n.title} ${n.body}`));
    const hits = rankItems(query, notes, (n) => `${n.title} ${n.title} ${n.body}`, { threshold: 0.5, limit: 2, index: idx });
    if (hits.length) {
      push('Ghi chú kiến thức của CLB:');
      for (const h of hits) {
        if (!push(`  + ${h.item.title}: ${squeeze(h.item.body, 520)}`)) break;
      }
    }
  }
  void pickLang;
  return lines;
}

/** Ghép snapshot nền với nội dung động (INTRO đã sửa, tình trạng tuyển) để chatKnowledge.buildServerContext dùng. */
export function attachDynamicContent(snapshot, knowledge) {
  if (!isPlain(snapshot)) return snapshot;
  const map = contentMap(knowledge && knowledge.content);
  const next = { ...snapshot };
  if (Object.keys(map).length) next.intro = mergeSections(INTRO, map, 'intro.');
  if (isPlain(map.recruit)) next.recruit = map.recruit;
  return next;
}

export { rowToFaq };
