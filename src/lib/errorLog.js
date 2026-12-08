/*
 * Nhật ký lỗi kỹ thuật cho Ban Dev.
 *  - Tự bắt lỗi JavaScript chưa xử lý, lời hứa (Promise) bị từ chối và lỗi hiển thị React.
 *  - KHÔNG gửi email, số điện thoại, token, mật khẩu: mọi chuỗi đều được lọc trước khi gửi.
 *  - Chống tràn: tối đa 8 lỗi/phiên, bỏ lỗi trùng; máy chủ còn có giới hạn 60 lỗi/phút.
 *  - Bảng chưa tạo hoặc mất mạng thì bỏ qua, không bao giờ ném lỗi mới.
 */
import { redactSensitive } from './chatText';

const MAX_PER_SESSION = 8;
// Lỗi vô hại của trình duyệt/tiện ích, không đáng ghi.
const IGNORE = [/ResizeObserver loop/i, /Script error\.?$/i, /Non-Error promise rejection/i, /Load failed$/i, /Failed to fetch$/i, /NetworkError/i, /AbortError/i];

export function scrub(text, max) {
  let s = redactSensitive(String(text == null ? '' : text), []);
  s = s
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g, '[token]') // JWT
    .replace(/\b(sb|sk|pk|gsk)_[A-Za-z0-9_-]{16,}\b/g, '[key]')
    .replace(/([?&#](?:access_token|refresh_token|token|code|key|apikey)=)[^&\s]+/gi, '$1[x]')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  return s.length > max ? s.slice(0, max) : s;
}

export function buildErrorRow(err, extra = {}) {
  const e = err && typeof err === 'object' ? err : { message: String(err || '') };
  const message = scrub(e.message || extra.message || 'Lỗi không rõ', 400);
  if (!message.trim()) return null;
  if (IGNORE.some((re) => re.test(message))) return null;
  const stack = e.stack ? scrub(e.stack, 2000) : null;
  const href = extra.url || (typeof location !== 'undefined' ? location.pathname : '');
  return {
    message,
    stack,
    url: scrub(href, 300) || null,
    ua: scrub(extra.ua || (typeof navigator !== 'undefined' ? navigator.userAgent : ''), 240) || null,
    release: extra.release ? scrub(extra.release, 40) : null,
  };
}

export function createErrorLogger({ client, release = '', max = MAX_PER_SESSION } = {}) {
  const seen = new Set();
  let count = 0;
  async function report(err, extra = {}) {
    if (!client || count >= max) return false;
    const row = buildErrorRow(err, { ...extra, release });
    if (!row) return false;
    const sig = row.message.slice(0, 160);
    if (seen.has(sig)) return false;
    seen.add(sig);
    count += 1;
    try {
      const { error } = await client.from('client_errors').insert(row);
      return !error;
    } catch {
      return false;
    }
  }
  return { report };
}

/** Gắn bộ bắt lỗi toàn trang (gọi một lần). Trả về hàm gỡ. */
export function installErrorReporting(logger, target = typeof window !== 'undefined' ? window : null) {
  if (!target || !logger) return () => {};
  const onError = (ev) => logger.report(ev && (ev.error || { message: ev.message }));
  const onRejection = (ev) => {
    const r = ev && ev.reason;
    logger.report(r instanceof Error ? r : { message: typeof r === 'string' ? r : (r && r.message) || 'Unhandled rejection' });
  };
  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}
