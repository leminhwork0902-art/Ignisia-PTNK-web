/*
 * Bộ máy hỏi đáp mờ cho Bé Lửa và trang Hỏi đáp: tìm câu FAQ gần nhất với câu hỏi của người dùng.
 * Thuần JS (không React, không Supabase) để chạy được ở trình duyệt, máy chủ api/chat.js và bài kiểm tra.
 *
 * Mỗi mục: { id, cat, q:{vi,en,zh}, a:{vi,en,zh}, kw: chuỗi | {vi:[],en:[],zh:[]}, link?, audience }.
 * Chữ dùng để so khớp = câu hỏi cả 3 ngôn ngữ + từ khóa phụ (không gồm câu trả lời, để không khớp nhầm vì lời giải thích).
 */
import { buildIndex, normalizeSearch, scoreAt, tokenize } from './fuzzy.js';

/** Ngưỡng trả lời thẳng (không hỏi AI): điểm cao nhất ≥ DIRECT_MIN và hơn điểm thứ hai ≥ DIRECT_GAP. */
export const DIRECT_MIN = 0.86;
export const DIRECT_GAP = 0.07;
/** Ngưỡng đưa một câu vào danh sách gợi ý / ngữ cảnh cho AI. */
export const CANDIDATE_MIN = 0.4;

function flattenKw(kw) {
  if (!kw) return '';
  if (typeof kw === 'string') return kw;
  if (Array.isArray(kw)) return kw.join(' ');
  return Object.values(kw)
    .map((v) => (Array.isArray(v) ? v.join(' ') : String(v || '')))
    .join(' ');
}

export function faqSearchText(entry) {
  const q = entry?.q || {};
  return [q.vi, q.en, q.zh, flattenKw(entry?.kw)].filter(Boolean).join(' ');
}

/** Gói các mục thành bộ máy tìm kiếm. `entries` nên là các mục người hỏi được phép thấy (đã lọc theo audience). */
/**
 * Từ đệm trong câu hỏi tự nhiên ("mình muốn ... thì làm thế nào", "can I ... please"): không giúp phân biệt mục nào,
 * nhưng làm tụt điểm khớp vì không có trong câu hỏi mẫu. Bỏ chúng khỏi truy vấn trước khi chấm điểm.
 * Chỉ bỏ từ thật sự trống nghĩa; giữ "không", "ban", "where", "when", "not"... vì chúng đổi nghĩa câu hỏi.
 */
const FILLERS = new Set([
  // tiếng Việt (đã bỏ dấu)
  'minh', 'toi', 'tui', 'muon', 'thi', 'vay', 'nhe', 'nha', 'oi', 'a', 'ah', 'nhi', 'ha', 'cho', 'hoi', 'xin', 'giup', 'duoc', 'la', 'gi', 'the',
  // tiếng Anh
  'i', 'me', 'my', 'we', 'us', 'our', 'you', 'your', 'can', 'could', 'do', 'does', 'did', 'how', 'what', 'is', 'are', 'am', 'was', 'be', 'a', 'an',
  'to', 'of', 'in', 'on', 'for', 'with', 'and', 'or', 'it', 'its', 'this', 'that', 'would', 'will', 'should', 'there', 'any', 'at', 'by', 'from',
  'if', 'so', 'just', 'please', 'still', 'get', 'ever', 'about', 'want', 'like',
  // chữ Hán hay đứng cuối / đầu câu hỏi
  '我', '们', '的', '了', '吗', '呢', '吧', '啊', '也', '就', '都', '还', '请',
]);

/** Bỏ từ đệm; nếu câu toàn từ đệm thì giữ nguyên để không biến thành truy vấn rỗng. */
export function stripFillers(query) {
  const tokens = tokenize(query);
  const kept = tokens.filter((t) => !FILLERS.has(t));
  return kept.length && kept.length < tokens.length ? kept.join(' ') : String(query ?? '');
}

export function createFaqEngine(entries) {
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && e.id && e.q && e.a);
  const index = buildIndex(list.map(faqSearchText));

  /** Danh sách ứng viên, điểm cao trước. */
  function search(query, { limit = 5, threshold = CANDIDATE_MIN } = {}) {
    if (!normalizeSearch(query)) return [];
    // Điểm = cao hơn của (câu gốc, câu đã bỏ từ đệm): câu đúng nguyên văn mục vẫn được điểm tối đa, câu nói tự nhiên không bị tụt.
    const cleaned = stripFillers(query);
    const out = [];
    for (let i = 0; i < list.length; i += 1) {
      const score = Math.max(scoreAt(index, i, query), cleaned === query ? 0 : scoreAt(index, i, cleaned));
      if (score >= threshold) out.push({ item: list[i], score, percent: Math.round(score * 100), index: i });
    }
    out.sort((a, b) => b.score - a.score || a.index - b.index);
    return out.slice(0, limit);
  }

  /**
   * Quyết định cách xử lý một câu hỏi.
   * - { kind: 'direct', entry, percent }  khớp rất cao và rõ ràng: trả lời luôn.
   * - { kind: 'candidates', items }       có vài câu gần đúng: gợi ý hoặc đưa cho AI làm ngữ cảnh.
   * - { kind: 'none' }                    không có gì đủ gần.
   */
  function decide(query) {
    const hits = search(query, { limit: 4 });
    if (!hits.length) return { kind: 'none' };
    const [top, second] = hits;
    const gap = second ? top.score - second.score : 1;
    // Truy vấn chỉ một từ (ví dụ "ủng hộ") khớp hàng chục mục: không bao giờ coi là rõ ràng.
    const oneWord = tokenize(query).length <= 1;
    if (!oneWord && top.score >= DIRECT_MIN && gap >= DIRECT_GAP) return { kind: 'direct', entry: top.item, percent: top.percent, score: top.score };
    return { kind: 'candidates', items: hits.map((h) => ({ entry: h.item, percent: h.percent, score: h.score })) };
  }

  return { size: list.length, search, decide, scoreOf: (i, query) => scoreAt(index, i, query) };
}

/** Lọc mục theo người hỏi: khách chỉ thấy 'public'; thành viên thấy cả 'member'. */
export function visibleFaq(entries, { member = false } = {}) {
  return (Array.isArray(entries) ? entries : []).filter((e) => e && (e.audience !== 'member' || member) && (e.status == null || e.status === 'published'));
}

/** Chuyển một hàng bảng `faq` của Supabase thành mục dùng được (cột `category` → `cat`). */
export function rowToFaq(row) {
  if (!row || typeof row !== 'object' || !row.id) return null;
  const q = row.q && typeof row.q === 'object' ? row.q : null;
  const a = row.a && typeof row.a === 'object' ? row.a : null;
  if (!q || !a || typeof q.vi !== 'string' || typeof a.vi !== 'string') return null;
  return {
    id: String(row.id),
    cat: String(row.category || row.cat || 'general'),
    q,
    a,
    kw: row.kw || '',
    link: row.link || '',
    audience: row.audience === 'member' ? 'member' : 'public',
    status: row.status || 'published',
    sort: Number(row.sort) || 0,
  };
}

/** Lấy chữ đúng ngôn ngữ; thiếu bản en/zh thì lùi về vi. */
export function faqText(entry, part, lang) {
  const v = entry?.[part] || {};
  return String(v[lang] || v.vi || v.en || '');
}

/** Gộp: có hàng DB hợp lệ thì dùng DB (nguồn chính, admin có thể sửa/ẩn), không thì dùng bộ gốc đóng gói sẵn. */
export function mergeFaq(seed, dbRows) {
  const fromDb = (Array.isArray(dbRows) ? dbRows : []).map(rowToFaq).filter(Boolean);
  const list = fromDb.length ? fromDb : Array.isArray(seed) ? seed : [];
  return [...list].sort((a, b) => (a.sort || 0) - (b.sort || 0));
}
