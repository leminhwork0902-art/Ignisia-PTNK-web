/*
 * Tờ A4 để in hoặc lưu thành PDF bằng hộp thoại in của trình duyệt (cùng cách với Báo cáo minh bạch ở trang Sao kê):
 * không cần thư viện PDF, chữ Việt và chữ Hán luôn đúng vì do chính trình duyệt dựng.
 * Phần này không dùng React nên kiểm thử được bằng Node.
 */
import { KNOWN_HOSTS, DEFAULT_ORIGIN } from './seoFeeds.js';

export const SHEET_CLASS = 'printing-sheet';
export const SHEET_ROOT_ID = 'print-sheet-root';

/** Địa chỉ gốc để in vào mã QR: tên miền của CLB nếu đang mở đúng nó, còn lại (bản xem trước, máy cá nhân) dùng tên miền chính thức. */
export function printOrigin(currentOrigin) {
  try {
    const u = new URL(String(currentOrigin || ''));
    if (u.protocol === 'https:' && KNOWN_HOSTS.includes(u.hostname.toLowerCase())) return `https://${u.hostname.toLowerCase()}`;
  } catch {
    // dùng mặc định
  }
  return DEFAULT_ORIGIN;
}

/** Cắt chữ ở ranh giới từ gần nhất, thêm "…" nếu bị cắt. */
export function clip(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Đợi các ảnh trong tờ in tải xong (tối đa `timeoutMs`) để PDF không bị khung trống. */
export function waitForImages(root, timeoutMs = 2500) {
  if (!root || typeof root.querySelectorAll !== 'function') return Promise.resolve();
  const pending = Array.from(root.querySelectorAll('img')).filter((img) => !img.complete);
  if (pending.length === 0) return Promise.resolve();
  return new Promise((resolve) => {
    let left = pending.length;
    const timer = setTimeout(resolve, timeoutMs);
    const done = () => {
      left -= 1;
      if (left <= 0) {
        clearTimeout(timer);
        resolve();
      }
    };
    pending.forEach((img) => {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  });
}

/** Bật chế độ in tờ A4, mở hộp thoại in, rồi trả trang về như cũ. Trả về khi hộp thoại đóng (hoặc sau `maxWaitMs` nếu trình duyệt không báo). */
export function runSheetPrint({ delay = 60, maxWaitMs = 120000 } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return Promise.resolve();
  const root = document.documentElement;
  return new Promise((resolve) => {
    let finished = false;
    let guard = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      root.classList.remove(SHEET_CLASS);
      window.removeEventListener('afterprint', finish);
      resolve();
    };
    window.addEventListener('afterprint', finish);
    root.classList.add(SHEET_CLASS);
    waitForImages(document.getElementById(SHEET_ROOT_ID)).then(() => {
      setTimeout(() => {
        try {
          window.print();
        } catch {
          finish();
        }
      }, delay);
    });
    guard = setTimeout(finish, maxWaitMs);
  });
}
