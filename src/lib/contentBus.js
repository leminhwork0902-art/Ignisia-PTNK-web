/* Cầu nối nhỏ: nút ✏️ ở bất kỳ đâu bấm vào thì mở trình sửa nội dung (do ContentEditorHost vẽ, gắn một lần trong App). */
const listeners = new Set();

export function subscribeContentEditor(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Mở trình sửa cho một khóa nội dung (vd 'intro.lead'). Không có người nghe thì không làm gì. */
export function openContentEditor(key) {
  listeners.forEach((fn) => {
    try {
      fn(key);
    } catch {
      // bỏ qua
    }
  });
}
