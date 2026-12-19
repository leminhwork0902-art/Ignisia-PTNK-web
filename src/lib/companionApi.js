/*
 * Trang đồng hành có lưu trên máy chủ (bảng companions, supabase/dot-15-dong-hanh.sql). Nhận `client` Supabase từ ngoài để kiểm thử.
 * Chưa chạy SQL: danh sách trả `available: false`, trang /dong-hanh vẫn soạn và chia sẻ bài như cũ.
 */
import { isMissingTableError } from './contentStore.js';

export const COMPANION_MESSAGE_MIN = 10;
const CODE_RE = /^DH[0-9A-F]{6}$/;

/** Mã hợp lệ dạng DHxxxxxx hoặc ''. */
export function cleanCompanionCode(value) {
  const code = String(value ?? '').trim().toUpperCase();
  return CODE_RE.test(code) ? code : '';
}

/** Đọc ?ma=DHxxxxxx. */
export function companionCodeFromSearch(search) {
  return cleanCompanionCode(new URLSearchParams(String(search || '')).get('ma'));
}

export const companionPageLink = (code, base) => `${base}/dong-hanh?ma=${cleanCompanionCode(code)}`;

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function normalizeCompanion(row) {
  const code = cleanCompanionCode(row?.code);
  if (!code) return null;
  const goal = num(row.goal);
  const raised = num(row.raised);
  return {
    id: String(row.id ?? ''),
    code,
    name: String(row.owner_name ?? '').trim(),
    campaignId: String(row.campaign_id ?? ''),
    goal,
    raised,
    gifts: Math.round(num(row.gifts)),
    pct: goal > 0 ? Math.min(100, Math.floor((raised / goal) * 100)) : null,
    message: String(row.message ?? ''),
    status: ['pending', 'published', 'hidden'].includes(row.status) ? row.status : 'pending',
    mine: row.mine === true,
  };
}

/** @returns {Promise<{available:boolean, failed:boolean, rows:object[]}>} available: máy chủ đã có tính năng này. */
export async function listCompanions(client, { code = null, campaignId = null, mine = false, limit = 12 } = {}) {
  const none = { available: false, failed: false, rows: [] };
  if (!client) return none;
  try {
    const { data, error } = await client.rpc('companion_list', { p_code: code, p_campaign: campaignId, p_mine: mine, p_limit: limit });
    if (error) return isMissingTableError(error) ? none : { ...none, failed: true };
    return { available: true, failed: false, rows: (Array.isArray(data) ? data : []).map(normalizeCompanion).filter(Boolean) };
  } catch {
    return { ...none, failed: true };
  }
}

export function companionErrorKey(err) {
  const msg = String(err?.message || err || '');
  if (/not_authenticated|jwt/i.test(msg)) return 'login';
  if (/invalid_message/.test(msg)) return 'message';
  if (/invalid_goal/.test(msg)) return 'goal';
  if (/invalid_campaign/.test(msg)) return 'campaign';
  if (/too_many_companions/.test(msg)) return 'too_many';
  if (isMissingTableError(err)) return 'missing';
  return 'other';
}

export async function saveCompanion(client, { campaignId = '', goal = 0, message = '' }) {
  if (!client) return { ok: false, error: 'missing' };
  const text = String(message).trim();
  if (text.length < COMPANION_MESSAGE_MIN) return { ok: false, error: 'message' };
  try {
    const { data, error } = await client.rpc('save_companion', { p_campaign: String(campaignId), p_goal: goal > 0 ? Math.round(goal) : null, p_message: text });
    if (error) return { ok: false, error: companionErrorKey(error) };
    const code = cleanCompanionCode(data?.code);
    return code ? { ok: true, error: '', code } : { ok: false, error: 'other' };
  } catch (e) {
    return { ok: false, error: companionErrorKey(e) };
  }
}

/** Xóa trang của mình. RLS chặn thì 0 dòng, không được báo đã xóa. */
export async function deleteCompanion(client, id) {
  if (!client) return false;
  try {
    const { data, error } = await client.from('companions').delete().eq('id', id).select('id');
    return !error && Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
}

/** Ban Điều hành duyệt hoặc ẩn. */
export async function setCompanionStatus(client, id, status) {
  if (!client) return { ok: false, error: 'missing' };
  if (!['pending', 'published', 'hidden'].includes(status)) return { ok: false, error: 'invalid' };
  try {
    const { data, error } = await client.from('companions').update({ status }).eq('id', id).select('id');
    if (error) return { ok: false, error: isMissingTableError(error) ? 'missing' : /permission|row-level/i.test(String(error.message)) ? 'denied' : 'other' };
    return Array.isArray(data) && data.length ? { ok: true, error: '' } : { ok: false, error: 'denied' };
  } catch {
    return { ok: false, error: 'other' };
  }
}
