/*
 * Hỏi đáp và nhật ký hành trình dưới mỗi chiến dịch (bảng campaign_qna, campaign_updates; xem supabase/dot-10b.sql).
 * Phần này thuần JS: nhận `client` Supabase từ bên ngoài để kiểm thử bằng bản giả.
 */
import { isMissingTableError } from './contentStore.js';
import { pickText } from './contentCore.js';

export const QNA_MIN = 5;
export const QNA_MAX = 500;
export const ANSWER_MAX = 1500;

/** @returns {{ok:boolean, text:string, reason:''|'short'|'long'}} */
export function validateQuestion(raw) {
  const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (text.length < QNA_MIN) return { ok: false, text, reason: 'short' };
  if (text.length > QNA_MAX) return { ok: false, text, reason: 'long' };
  return { ok: true, text, reason: '' };
}

/** Quy lỗi Supabase về vài nhóm để hiện chữ dễ hiểu. */
export function qnaErrorKey(err) {
  const msg = String((err && (err.message || err.details || err.hint)) || err || '');
  if (/not_authenticated|jwt|not authenticated/i.test(msg)) return 'login';
  if (/too_many_questions/i.test(msg)) return 'too_many';
  if (isMissingTableError(err)) return 'missing';
  if (/forbidden|row-level security|permission/i.test(msg)) return 'forbidden';
  return 'other';
}

export async function askQuestion(client, { campaignId, question }) {
  const v = validateQuestion(question);
  if (!v.ok) return { ok: false, error: v.reason };
  if (!client) return { ok: false, error: 'missing' };
  try {
    const { error } = await client.from('campaign_qna').insert({ campaign_id: String(campaignId), question: v.text });
    if (error) return { ok: false, error: qnaErrorKey(error) };
    return { ok: true, error: '' };
  } catch (e) {
    return { ok: false, error: qnaErrorKey(e) };
  }
}

/** Ban Điều hành trả lời / ẩn / hiện câu hỏi. status: pending | published | hidden. */
export async function answerQuestion(client, id, { answer, status }) {
  if (!client) return { ok: false, error: 'missing' };
  const text = String(answer == null ? '' : answer).trim();
  if (status === 'published' && !text) return { ok: false, error: 'empty_answer' };
  if (text.length > ANSWER_MAX) return { ok: false, error: 'long' };
  if (!['pending', 'published', 'hidden'].includes(status)) return { ok: false, error: 'other' };
  try {
    const patch = { status };
    if (text) patch.answer = text;
    const { data, error } = await client.from('campaign_qna').update(patch).eq('id', id).select('id');
    if (error) return { ok: false, error: qnaErrorKey(error) };
    // 0 dòng = RLS chặn (không báo lỗi), không được báo "đã trả lời".
    if (Array.isArray(data) && data.length === 0) return { ok: false, error: 'forbidden' };
    return { ok: true, error: '' };
  } catch (e) {
    return { ok: false, error: qnaErrorKey(e) };
  }
}

/** Chia danh sách theo người xem: công khai (đã trả lời), của tôi (chưa duyệt), chờ trả lời (cho admin). */
export function splitQna(rows, { uid = '', isAdmin = false } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  const published = list.filter((r) => r.status === 'published' && r.answer);
  const mine = list.filter((r) => uid && r.asker === uid && !(r.status === 'published' && r.answer));
  const pending = isAdmin ? list.filter((r) => r.status === 'pending') : [];
  const hidden = isAdmin ? list.filter((r) => r.status === 'hidden') : [];
  const byNew = (a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''));
  return {
    published: published.slice().sort(byNew),
    mine: mine.slice().sort(byNew),
    pending: pending.slice().sort(byNew),
    hidden: hidden.slice().sort(byNew),
  };
}

/** Nhật ký hành trình: mới nhất trước; chỉ lấy mục hiển thị trừ khi là admin. */
export function sortUpdates(rows, { isAdmin = false, lang = 'vi' } = {}) {
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r && (r.visible !== false || isAdmin))
    .map((r) => ({
      id: r.id,
      date: String(r.happened_on || '').slice(0, 10),
      title: pickText(r.title, lang),
      body: pickText(r.body, lang),
      image: r.image_url || '',
      visible: r.visible !== false,
      sort: Number(r.sort) || 0,
    }))
    .filter((r) => r.title)
    .sort((a, b) => b.date.localeCompare(a.date) || b.sort - a.sort);
}

/** Admin thêm một mục nhật ký. title/body: { vi, en?, zh? }. Thiếu en/zh thì để trống, web tự lùi về tiếng Việt. */
export async function addCampaignUpdate(client, { campaignId, title, body = null, happenedOn = '', imageUrl = '' }) {
  const t = {};
  ['vi', 'en', 'zh'].forEach((l) => {
    const s = String((title && title[l]) || '').trim();
    if (s) t[l] = s.slice(0, 200);
  });
  if (!t.vi) return { ok: false, error: 'empty_title' };
  const b = {};
  ['vi', 'en', 'zh'].forEach((l) => {
    const s = String((body && body[l]) || '').trim();
    if (s) b[l] = s.slice(0, 2000);
  });
  if (!client) return { ok: false, error: 'missing' };
  const row = { campaign_id: String(campaignId), title: t, body: Object.keys(b).length ? b : null };
  if (/^\d{4}-\d{2}-\d{2}$/.test(happenedOn)) row.happened_on = happenedOn;
  if (/^(https:\/\/|\/images\/)/.test(imageUrl)) row.image_url = imageUrl;
  try {
    const { error } = await client.from('campaign_updates').insert(row);
    if (error) return { ok: false, error: qnaErrorKey(error) };
    return { ok: true, error: '' };
  } catch (e) {
    return { ok: false, error: qnaErrorKey(e) };
  }
}
