/*
 * Lời chào sau khi đăng nhập bằng Google.
 * Đăng nhập Google làm trang tải lại, nên trước khi chuyển sang Google ta đặt một "cờ" ngắn hạn;
 * khi quay về mà đã có phiên đăng nhập thì hiện lời chào đúng một lần rồi xóa cờ.
 */
const FLAG_KEY = 'ignisia_oauth_welcome';
const MAX_AGE_MS = 10 * 60 * 1000;

export function markOAuthWelcome(now = Date.now()) {
  try {
    sessionStorage.setItem(FLAG_KEY, String(now));
  } catch {
    // bỏ qua
  }
}

export function clearOAuthWelcome() {
  try {
    sessionStorage.removeItem(FLAG_KEY);
  } catch {
    // bỏ qua
  }
}

/** Trả true đúng một lần nếu vừa đăng nhập Google xong (cờ còn hạn và đã có phiên). */
export function consumeOAuthWelcome(hasSession, now = Date.now()) {
  let raw = null;
  try {
    raw = sessionStorage.getItem(FLAG_KEY);
  } catch {
    return false;
  }
  if (raw === null) return false;
  clearOAuthWelcome();
  if (!hasSession) return false;
  const at = Number(raw);
  return Number.isFinite(at) && now - at >= 0 && now - at <= MAX_AGE_MS;
}