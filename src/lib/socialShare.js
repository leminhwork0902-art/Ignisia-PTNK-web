/* Chia sẻ bài đăng mạng xã hội: tạo liên kết tới đúng bài trên web, liên kết chia sẻ Facebook, chép vào bộ nhớ tạm. */
import { safeHttpUrl } from './socialUtil';

export const SOCIAL_PAGE_PATH = '/mang-xa-hoi';

// Khóa bài chỉ gồm chữ, số, gạch ngang, gạch dưới (khóa theo link là "u" + chuỗi băm, bài tự đăng là mã UUID).
const KEY_RE = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidPostKey(key) {
  return typeof key === 'string' && KEY_RE.test(key);
}

/** Liên kết mở thẳng tới một bài trên web: https://tên-miền/mang-xa-hoi?bai=<khóa> */
export function postShareLink(key, origin) {
  if (!isValidPostKey(key)) return '';
  const base = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return safeHttpUrl(`${base}${SOCIAL_PAGE_PATH}?bai=${encodeURIComponent(key)}`);
}

/** Liên kết hộp thoại chia sẻ của Facebook (mở ở tab mới, người dùng tự bấm Đăng). */
export function facebookShareHref(link) {
  const href = safeHttpUrl(link);
  return href ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(href)}` : '';
}

/** Đọc khóa bài từ ?bai=... trên thanh địa chỉ. Giá trị lạ thì bỏ qua. */
export function readPostKeyFromSearch(search) {
  try {
    const v = new URLSearchParams(search || '').get('bai');
    return isValidPostKey(v) ? v : '';
  } catch {
    return '';
  }
}

/** Chép chữ vào bộ nhớ tạm. Trả về true nếu thành công. */
export async function copyToClipboard(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* thử cách cũ bên dưới */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}