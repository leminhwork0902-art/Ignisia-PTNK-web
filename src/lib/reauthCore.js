/*
 * Xác nhận lại bằng mã OTP gửi về email trước các thao tác nhạy cảm (đổi tài khoản ngân hàng / mã VietQR, xóa vĩnh viễn).
 *
 * LƯU Ý TRUNG THỰC: đây là bước xác nhận chống bấm nhầm và chống người khác dùng chung máy đang đăng nhập sẵn.
 * Nó chạy ở trình duyệt, KHÔNG phải rào chắn phía máy chủ; rào thật vẫn là RLS + xác thực 2 yếu tố (TOTP) của Ban Điều hành.
 *
 * Mã được xác minh bằng một client tạm KHÔNG lưu phiên, nên phiên hiện tại (kể cả mức aal2 của TOTP) không bị thay đổi.
 * Từ Đợt 12d, riêng việc đổi tài khoản quỹ / ảnh QR còn có rào phía máy chủ (supabase/dot-12d-fund-lock.sql, hàm set_fund_config):
 * client tạm này được giữ lại tới hết thời hạn xác nhận để gọi hàm đó, vì chỉ nó mang bằng chứng OTP còn mới.
 */
import { canSend, guardKey, lockLeft, recordFail, recordSend, recordSuccess } from './otpGuard.js';

export const REAUTH_TTL_MS = 5 * 60 * 1000;

export function createReauth({ client, probeClient, guard = { canSend, lockLeft, recordFail, recordSend, recordSuccess }, now = Date.now, ttl = REAUTH_TTL_MS } = {}) {
  let okAt = 0;
  let proof = null; // client tạm vừa xác minh OTP: mang JWT có mục "amr: otp" mới, dùng để gọi set_fund_config
  const keyOf = (email) => guardKey('reauth', email);

  return {
    /** Còn trong thời hạn xác nhận gần đây (mặc định 5 phút) thì khỏi hỏi lại. */
    isFresh: () => okAt > 0 && now() - okAt < ttl,
    forget: () => {
      okAt = 0;
      proof = null;
    },
    /** Client tạm đã xác minh OTP, chỉ trả về khi còn trong thời hạn xác nhận. */
    proofClient: () => (okAt > 0 && now() - okAt < ttl ? proof : null),
    /** Gửi mã về email. Trả null nếu thành công, hoặc Error có message là mã lỗi (otp_locked | otp_rate_limited | otp_hourly_limit | captcha_failed | otp_send_failed). */
    async send(email, captchaToken) {
      const key = keyOf(email);
      const gate = guard.canSend(key);
      if (!gate.ok) {
        const code = gate.reason === 'locked' ? 'otp_locked' : gate.reason === 'hourly' ? 'otp_hourly_limit' : 'otp_rate_limited';
        return Object.assign(new Error(code), { wait: gate.wait });
      }
      try {
        const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false, ...(captchaToken ? { captchaToken } : {}) } });
        if (!error) {
          guard.recordSend(key);
          return null;
        }
        if (/captcha/i.test(error.message || '')) return new Error('captcha_failed');
        return new Error(/rate|seconds|too many/i.test(error.message || '') ? 'otp_rate_limited' : 'otp_send_failed');
      } catch {
        return new Error('otp_send_failed');
      }
    },
    /** Kiểm tra mã. Trả { ok: true } hoặc { ok: false, code, wait? }. */
    async confirm(email, code) {
      const key = keyOf(email);
      const left = guard.lockLeft(key);
      if (left > 0) return { ok: false, code: 'otp_locked', wait: left };
      const token = String(code || '').replace(/\D/g, '');
      if (token.length !== 6) return { ok: false, code: 'otp_invalid' };
      try {
        const probe = probeClient();
        const { error } = await probe.auth.verifyOtp({ email, token, type: 'email' });
        if (error) {
          guard.recordFail(key);
          return { ok: false, code: 'otp_invalid' };
        }
        guard.recordSuccess(key);
        okAt = now();
        proof = probe;
        return { ok: true };
      } catch {
        return { ok: false, code: 'otp_error' };
      }
    },
  };
}

/** Thay đổi nào của cấu hình CLB đụng tới nơi nhận tiền (tài khoản ngân hàng, nội dung chuyển khoản, ảnh mã VietQR). */
export function bankConfigChanged(prev, next) {
  if (!next) return false;
  const a = (prev && prev.fundAccount) || {};
  const b = next.fundAccount;
  const norm = (v) => String(v == null ? '' : v).trim();
  if (b && typeof b === 'object') {
    for (const k of ['owner', 'bank', 'accountNumber', 'defaultSyntax']) {
      if (norm(a[k]) !== norm(b[k])) return true;
    }
  }
  if (Object.prototype.hasOwnProperty.call(next, 'qrImage') && norm(prev && prev.qrImage) !== norm(next.qrImage)) return true;
  return false;
}
