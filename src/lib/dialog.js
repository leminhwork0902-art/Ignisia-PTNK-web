// Hộp thoại đẹp thay cho window.confirm / window.alert / window.prompt.
// Gọi từ bất cứ đâu:  if (!(await confirmDialog({ message: '...' }))) return;
// Thành phần <DialogHost /> (gắn một lần trong App) sẽ vẽ hộp thoại. Chưa có DialogHost thì lùi về hộp thoại của trình duyệt.
const listeners = new Set();
let hostCount = 0;

export function subscribeDialogs(fn) {
  listeners.add(fn);
  hostCount += 1;
  return () => {
    listeners.delete(fn);
    hostCount -= 1;
  };
}

function push(spec) {
  return new Promise((resolve) => {
    if (hostCount === 0) {
      // Chưa có giao diện hộp thoại (ví dụ lúc chạy thử): dùng hộp thoại gốc để không mất thao tác.
      try {
        if (spec.kind === 'confirm') resolve(Boolean(window.confirm(spec.message || spec.title || '')));
        else if (spec.kind === 'prompt') resolve(window.prompt(spec.message || spec.title || '', spec.defaultValue || ''));
        else {
          window.alert(spec.message || spec.title || '');
          resolve(true);
        }
      } catch {
        resolve(spec.kind === 'prompt' ? null : false);
      }
      return;
    }
    listeners.forEach((fn) => fn({ ...spec, resolve }));
  });
}

/** @returns {Promise<boolean>} */
export function confirmDialog({ title = '', message = '', confirmLabel = '', cancelLabel = '', tone = 'default' } = {}) {
  return push({ kind: 'confirm', title, message, confirmLabel, cancelLabel, tone });
}

/** Thông báo một nút "Đã hiểu". tone: info | success | warning | error */
export function noticeDialog({ title = '', message = '', okLabel = '', tone = 'info' } = {}) {
  return push({ kind: 'notice', title, message, okLabel, tone });
}

/** Hỏi một đoạn chữ (ví dụ lý do từ chối). Trả về chuỗi hoặc null nếu hủy. */
export function promptDialog({
  title = '',
  message = '',
  placeholder = '',
  defaultValue = '',
  required = false,
  multiline = true,
  maxLength = 500,
  confirmLabel = '',
  cancelLabel = '',
} = {}) {
  return push({ kind: 'prompt', title, message, placeholder, defaultValue, required, multiline, maxLength, confirmLabel, cancelLabel });
}
