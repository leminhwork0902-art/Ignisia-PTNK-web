/*
 * "Đi tới" từ kết quả tìm kiếm / Bé Lửa: cuộn tới một vị trí trên trang và làm nổi bật ngắn.
 * Trang đích có thể đang tải (lazy), nên tìm phần tử theo chu kỳ ngắn rồi mới cuộn.
 * Trang nào muốn mở sẵn mục được nhắc (ví dụ câu hỏi trong trang Hỏi đáp) lắng nghe sự kiện JUMP_EVENT
 * hoặc đọc getPendingJump() khi mới hiện.
 */

export const JUMP_EVENT = 'ignisia:jump';
const FLASH_CLASS = 'search-flash';
let pending = null;

export function getPendingJump(maxAgeMs = 6000, now = Date.now()) {
  if (!pending || now - pending.at > maxAgeMs) return null;
  return pending;
}

export function clearPendingJump() {
  pending = null;
}

/** Cuộn tới phần tử và nháy sáng; trả về true nếu tìm thấy. `doc` để kiểm thử. */
export function flashElement(doc, id, { smooth = true, flashMs = 2400 } = {}) {
  const el = doc && doc.getElementById ? doc.getElementById(id) : null;
  if (!el) return false;
  try {
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
  } catch {
    // bỏ qua
  }
  el.classList.remove(FLASH_CLASS);
  // Gọi lại layout để animation chạy lại khi nhảy tới cùng một chỗ lần nữa.
  void el.offsetWidth;
  el.classList.add(FLASH_CLASS);
  setTimeout(() => el.classList.remove(FLASH_CLASS), flashMs);
  return true;
}

/**
 * Đi tới phần tử có id. Chờ tối đa `waitMs` để trang đích dựng xong.
 * @returns {Promise<boolean>}
 */
export function jumpToAnchor(id, { waitMs = 3000, every = 100, doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!id || !doc) return Promise.resolve(false);
  pending = { id, at: Date.now() };
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(JUMP_EVENT, { detail: { id } }));
  } catch {
    // bỏ qua
  }
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (flashElement(doc, id)) return resolve(true);
      if (Date.now() - started >= waitMs) return resolve(false);
      return setTimeout(tick, every);
    };
    // Cho trang đích một nhịp để dựng sau khi đổi trang.
    setTimeout(tick, 60);
  });
}
