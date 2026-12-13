/*
 * Link mời bạn bè: https://…/?ref=<tên đăng nhập>. Người được mời mở link thì mã được nhớ trên chính trình duyệt đó (30 ngày),
 * dòng ?ref= được gỡ khỏi thanh địa chỉ, và nếu họ tạo tài khoản thì mã đi kèm hồ sơ tài khoản để CLB biết ai đã mời.
 * Mã chính là tên đăng nhập công khai của người mời: không lộ thêm thông tin nào. Không có phần thưởng nào gắn với mã này.
 */
export const REF_KEY = 'ignisia_ref_v1';
export const REF_TTL_MS = 30 * 24 * 3600 * 1000;

/** Chỉ nhận chữ thường, số, dấu chấm, gạch dưới, gạch ngang; 2 đến 32 ký tự. Còn lại bỏ hết (chống nhét chữ lạ vào hồ sơ). */
export function cleanRef(value) {
  const v = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{1,31}$/.test(v) ? v : '';
}

/** `base` là địa chỉ gốc đã chuẩn hóa, ví dụ printOrigin(window.location.origin). */
export function inviteLink(username, base) {
  const code = cleanRef(username);
  return code && base ? `${base}/?ref=${encodeURIComponent(code)}` : '';
}

/** Địa chỉ sau khi gỡ tham số ref (giữ nguyên các tham số khác và phần #). */
export function withoutRef(search, pathname = '/', hash = '') {
  const p = new URLSearchParams(String(search || ''));
  p.delete('ref');
  const q = p.toString();
  return `${pathname}${q ? `?${q}` : ''}${hash || ''}`;
}

/** Đọc ?ref= (nếu hợp lệ) và lưu lại. Trả về mã đã lưu hoặc ''. */
export function captureInviteRef({ search, storage, now = Date.now() } = {}) {
  const raw = new URLSearchParams(String(search || '')).get('ref');
  if (raw === null) return '';
  const code = cleanRef(raw);
  if (!code) return '';
  try {
    storage.setItem(REF_KEY, JSON.stringify({ code, at: now }));
  } catch {
    // trình duyệt chặn lưu: bỏ qua, không ảnh hưởng gì khác
  }
  return code;
}

/** Mã đã lưu và còn hạn, ngược lại ''. */
export function storedInviteRef(storage, now = Date.now()) {
  try {
    const v = JSON.parse(storage.getItem(REF_KEY) || 'null');
    if (v && cleanRef(v.code) && Number.isFinite(v.at) && now - v.at >= 0 && now - v.at < REF_TTL_MS) return cleanRef(v.code);
  } catch {
    // dữ liệu hỏng
  }
  return '';
}

/** Dùng khi khởi động trang: lưu mã nếu có và gỡ ?ref= khỏi thanh địa chỉ. */
export function runInviteRefCapture(win = typeof window === 'undefined' ? null : window) {
  if (!win) return '';
  const { search, pathname, hash } = win.location;
  if (!/(^|[?&])ref=/.test(search)) return '';
  let store = null;
  try {
    store = win.localStorage;
  } catch {
    store = null;
  }
  const code = store ? captureInviteRef({ search, storage: store }) : '';
  try {
    win.history.replaceState(win.history.state, '', withoutRef(search, pathname, hash));
  } catch {
    // ignore
  }
  return code;
}
