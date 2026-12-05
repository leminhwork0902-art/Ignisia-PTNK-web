/*
 * Xác thực 2 yếu tố bằng ứng dụng (TOTP) cho Quản trị viên.
 * Dùng API MFA có sẵn của Supabase. Khi đã bật, phiên đăng nhập phải lên mức aal2 (đã nhập mã TOTP);
 * file supabase/dot-2-aal2.sql bắt quyền Admin trong cơ sở dữ liệu phải ở aal2 (đây mới là chốt chặn thật).
 */
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { formatMmSs, guardKey } from './otpGuard';

const EMPTY = { verified: [], unverified: [], currentLevel: null };

/** Trạng thái TOTP của phiên hiện tại: các yếu tố đã xác nhận / chưa xác nhận và mức aal hiện tại. */
export async function getTotpStatus() {
  if (!isSupabaseConfigured || !supabase) return { ...EMPTY };
  const [aal, list] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  const all = list?.data?.all || [];
  const verified = (list?.data?.totp || []).filter((f) => f.status === 'verified');
  const unverified = all.filter((f) => f.factor_type === 'totp' && f.status !== 'verified');
  return { verified, unverified, currentLevel: aal?.data?.currentLevel || null };
}

/** Có yếu tố TOTP đã xác nhận mà phiên chưa ở aal2 -> bắt nhập mã. */
export function needsTotp(status) {
  return Boolean(status && status.verified.length > 0 && status.currentLevel !== 'aal2');
}

/** Bắt đầu bật TOTP: dọn yếu tố dở dang cũ rồi tạo mã QR + khóa thủ công. */
export async function beginTotpEnroll() {
  const st = await getTotpStatus();
  for (const f of st.unverified) {
    await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'IGNISIA Admin',
    issuer: 'IGNISIA PTNK',
  });
  if (error) throw error;
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Hủy việc bật dở dang. */
export async function cancelTotpEnroll(factorId) {
  if (!factorId) return;
  try {
    await supabase.auth.mfa.unenroll({ factorId });
  } catch {
    // bỏ qua
  }
}

/** Nhập mã 6 số: thành công thì phiên được nâng lên aal2. */
export async function verifyTotp(factorId, code) {
  const ch = await supabase.auth.mfa.challenge({ factorId });
  if (ch.error) throw ch.error;
  const res = await supabase.auth.mfa.verify({
    factorId,
    challengeId: ch.data.id,
    code: String(code || '').replace(/\D/g, ''),
  });
  if (res.error) throw res.error;
  return res.data;
}

/** Tắt TOTP (Supabase yêu cầu phiên đang ở aal2). */
export async function removeTotp(factorId) {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

export const totpGuardKey = (id) => guardKey('totp', id);

/** Lỗi do mã sai / hết hạn (đáng tính vào số lần nhập sai), không tính lỗi mạng hay giới hạn tốc độ. */
export function isWrongTotp(err) {
  return err?.code === 'mfa_verification_failed' || /invalid.*(totp|code)|verification failed/i.test(String(err?.message || ''));
}

export function totpErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg === 'totp_locked') {
    return tr(
      `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${formatMmSs(err?.wait || 300)}.`,
      `Too many wrong attempts. Please try again in ${formatMmSs(err?.wait || 300)}.`,
      `输入错误次数过多，请在 ${formatMmSs(err?.wait || 300)} 后重试。`
    );
  }
  if (isWrongTotp(err)) {
    return tr(
      'Mã chưa đúng hoặc đã đổi (mã đổi mỗi 30 giây). Nếu vẫn sai, hãy kiểm tra giờ trên điện thoại đang để tự động.',
      'That code is wrong or has changed (codes change every 30 seconds). If it keeps failing, check that your phone clock is set to automatic.',
      '验证码错误或已更新（每 30 秒更换一次）。如仍失败，请检查手机时间是否设为自动。'
    );
  }
  if (/aal2/i.test(msg)) {
    return tr(
      'Cần xác thực bằng mã ứng dụng trong phiên này trước. Hãy đăng xuất, đăng nhập lại và nhập mã TOTP rồi thử lại.',
      'This needs an authenticator code in the current session first. Sign out, sign in again with your TOTP code, then retry.',
      '需要先在本次会话中通过验证器验证。请退出后重新登录并输入 TOTP 验证码，再重试。'
    );
  }
  if (/rate|too many|over_request/i.test(msg)) {
    return tr(
      'Bạn thao tác hơi nhanh. Hãy đợi một chút rồi thử lại.',
      'You are going a bit fast. Please wait a moment and try again.',
      '操作过快，请稍等片刻再试。'
    );
  }
  return tr('Không xác thực được, bạn thử lại nhé.', 'Verification failed, please try again.', '验证失败，请重试。');
}