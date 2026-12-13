/*
 * Đăng ký nhận bản tin (supabase/dot-10c.sql). Web chỉ THU email có đồng ý; việc gửi thư do Ban Điều hành làm bên ngoài,
 * luôn gắn liên kết hủy dạng  /?huy-ban-tin=<mã>  (mã nằm trong danh sách xuất CSV).
 */
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const normalizeEmail = (v) => String(v == null ? '' : v).trim().toLowerCase();

export function isValidEmail(v) {
  const e = normalizeEmail(v);
  return e.length >= 5 && e.length <= 254 && EMAIL_RE.test(e);
}

export function newsletterErrorKey(error) {
  const msg = String((error && error.message) || error || '').toLowerCase();
  const code = String((error && error.code) || '');
  if (code === 'PGRST202' || msg.includes('could not find the function')) return 'missing';
  if (msg.includes('invalid_email')) return 'invalid_email';
  if (msg.includes('too_many')) return 'too_many';
  if (msg.includes('network') || msg.includes('fetch')) return 'network';
  return 'other';
}

/** @returns {Promise<{ok:true}|{ok:false,error:string}>} */
export async function subscribeNewsletter(client, email, lang = 'vi') {
  if (!client || typeof client.rpc !== 'function') return { ok: false, error: 'missing' };
  if (!isValidEmail(email)) return { ok: false, error: 'invalid_email' };
  try {
    const { error } = await client.rpc('newsletter_subscribe', { p_email: normalizeEmail(email), p_lang: ['vi', 'en', 'zh'].includes(lang) ? lang : 'vi' });
    return error ? { ok: false, error: newsletterErrorKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: newsletterErrorKey(e) };
  }
}

export function parseUnsubToken(search) {
  try {
    const v = new URLSearchParams(String(search || '').replace(/^\?/, '')).get('huy-ban-tin');
    return v && UUID_RE.test(v) ? v.toLowerCase() : '';
  } catch {
    return '';
  }
}

/** @returns {Promise<{ok:true,changed:boolean}|{ok:false,error:string}>} */
export async function unsubscribeNewsletter(client, token) {
  if (!client || typeof client.rpc !== 'function') return { ok: false, error: 'missing' };
  if (!UUID_RE.test(String(token || ''))) return { ok: false, error: 'invalid_token' };
  try {
    const { data, error } = await client.rpc('newsletter_unsubscribe', { p_token: String(token).toLowerCase() });
    return error ? { ok: false, error: newsletterErrorKey(error) } : { ok: true, changed: data === true };
  } catch (e) {
    return { ok: false, error: newsletterErrorKey(e) };
  }
}

const csvCell = (v) => {
  let s = String(v == null ? '' : v);
  // Chặn "công thức" khi mở bằng Excel / Sheets: ô bắt đầu bằng = + - @ sẽ bị thêm dấu nháy.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV chỉ gồm người ĐANG đăng ký: email, ngôn ngữ, ngày đăng ký, mã hủy (để gắn vào liên kết hủy trong thư). */
export function subscribersToCsv(rows, { baseUrl = '' } = {}) {
  const active = (rows || []).filter((r) => r && !r.unsubscribed_at);
  const head = ['email', 'lang', 'created_at', 'unsubscribe_link'];
  const lines = active.map((r) => [r.email, r.lang, r.created_at, baseUrl && r.unsub_token ? `${baseUrl.replace(/\/+$/, '')}/?huy-ban-tin=${r.unsub_token}` : r.unsub_token || ''].map(csvCell).join(','));
  return `\uFEFF${[head.join(','), ...lines].join('\r\n')}\r\n`;
}

export function summarizeSubscribers(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const active = list.filter((r) => r && !r.unsubscribed_at);
  const byLang = { vi: 0, en: 0, zh: 0 };
  active.forEach((r) => {
    if (byLang[r.lang] !== undefined) byLang[r.lang] += 1;
  });
  return { total: list.length, active: active.length, unsubscribed: list.length - active.length, byLang };
}
