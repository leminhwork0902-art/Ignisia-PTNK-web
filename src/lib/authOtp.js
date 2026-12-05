/*
 * Đăng nhập 2 bước (mật khẩu + mã OTP gửi qua email).
 *
 * Bước 1: kiểm tra email + mật khẩu bằng một client tạm KHÔNG lưu phiên, nên lúc này chưa ai được coi là đã đăng nhập.
 * Bước 2: gửi mã 6 số qua email, người dùng nhập mã, chỉ khi đúng mới tạo phiên thật.
 *
 * Tắt tạm 2 bước (ví dụ chưa cài xong email gửi mã): đặt VITE_LOGIN_OTP=off trong Vercel rồi build lại.
 * Đăng nhập bằng Google không đi qua bước này (Google đã có xác thực riêng).
 */
import { createClient } from '@supabase/supabase-js';
import { checkIsAdminEmail, isSupabaseConfigured, supabase } from './supabaseClient';
import { canSend, formatMmSs, guardKey, lockLeft, recordSend } from './otpGuard';
import { isCaptchaError } from './turnstile';

export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 120;

export function isLoginOtpEnabled() {
  const flag = String(import.meta.env.VITE_LOGIN_OTP || '').trim().toLowerCase();
  return isSupabaseConfigured && flag !== 'off' && flag !== 'false' && flag !== '0';
}

function isolatedClient() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'ignisia-otp-probe',
    },
  });
}

const withWait = (code, wait) => Object.assign(new Error(code), { wait });

/** Khóa theo dõi OTP của một email (dùng chung cho gửi mã, nhập mã, xin lại mã). */
export const otpGuardKey = (email) => guardKey('otp', email);

async function captchaTokenOf(getCaptchaToken) {
  try {
    return (await getCaptchaToken?.()) || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Gửi mã OTP về email. Trả null nếu thành công, hoặc Error có message là một mã lỗi:
 * otp_locked | otp_hourly_limit | otp_rate_limited | captcha_failed | otp_send_failed (kèm .wait là số giây chờ nếu có).
 */
export async function sendLoginOtp(email, captchaToken) {
  const key = otpGuardKey(email);
  const gate = canSend(key);
  if (!gate.ok) {
    if (gate.reason === 'locked') return withWait('otp_locked', gate.wait);
    if (gate.reason === 'hourly') return withWait('otp_hourly_limit', gate.wait);
    return withWait('otp_rate_limited', gate.wait);
  }
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, ...(captchaToken ? { captchaToken } : {}) },
  });
  if (!error) {
    recordSend(key);
    return null;
  }
  if (isCaptchaError(error)) return new Error('captcha_failed');
  return new Error(/rate|seconds|too many/i.test(error.message || '') ? 'otp_rate_limited' : 'otp_send_failed');
}

/**
 * Thay cho supabase.auth.signInWithPassword trong AuthModal.
 * - Bật OTP: kiểm tra mật khẩu rồi gửi mã, trả { data: { user: null, otpSent: true }, error: null, otpSent: true }.
 *   (otpSent nằm cả trong data lẫn ở ngoài, vì AuthModal đọc data.otpSent. Bản cũ chỉ để ở ngoài nên màn nhập mã không hiện.)
 *   Nếu mã vừa được gửi cách đây chưa đủ 120 giây thì dùng lại mã đó (otpSent: true, reused: true), không gửi thêm.
 * - Tắt OTP: đăng nhập như cũ.
 * getCaptchaToken (tuỳ chọn): hàm trả Promise mã Turnstile mới, mỗi lần gọi một mã (mã chỉ dùng được 1 lần).
 */
export async function passwordStepOfLogin({ email, password, getCaptchaToken }) {
  if (!isLoginOtpEnabled()) {
    const captchaToken = await captchaTokenOf(getCaptchaToken);
    return supabase.auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
  }
  const key = otpGuardKey(email);
  const locked = lockLeft(key);
  if (locked > 0) return { data: { user: null }, error: withWait('otp_locked', locked) };

  const probe = isolatedClient();
  const probeToken = await captchaTokenOf(getCaptchaToken);
  const { error } = await probe.auth.signInWithPassword({
    email,
    password,
    ...(probeToken ? { options: { captchaToken: probeToken } } : {}),
  });
  if (error) return { data: { user: null }, error };
  try {
    await probe.auth.signOut({ scope: 'local' });
  } catch {
    // ignore
  }

  const gate = canSend(key);
  if (!gate.ok && gate.reason === 'cooldown') {
    return { data: { user: null, otpSent: true, reused: true }, error: null, otpSent: true, reused: true };
  }
  const sendToken = await captchaTokenOf(getCaptchaToken);
  const sendError = await sendLoginOtp(email, sendToken);
  if (sendError) return { data: { user: null }, error: sendError };
  return { data: { user: null, otpSent: true }, error: null, otpSent: true };
}

export async function verifyLoginOtp(email, token) {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: String(token || '').replace(/\D/g, ''),
    type: 'email',
  });
  if (error) throw error;
  return data?.user || null;
}

export function mapAuthUser(u) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.user_metadata?.full_name || u.user_metadata?.name || (u.email || '').split('@')[0],
    phoneOrUnit: u.user_metadata?.phone_unit || '',
    roleLabel: u.user_metadata?.role_label || 'Thành viên',
    avatarUrl: u.user_metadata?.avatar_url || u.user_metadata?.picture || '',
    isAdmin: checkIsAdminEmail(u.email),
  };
}

export function otpErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg === 'otp_locked') {
    return tr(
      `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${formatMmSs(err?.wait || 300)}.`,
      `Too many wrong attempts. Please try again in ${formatMmSs(err?.wait || 300)}.`,
      `输入错误次数过多，请在 ${formatMmSs(err?.wait || 300)} 后重试。`
    );
  }
  if (msg === 'otp_hourly_limit') {
    return tr(
      `Bạn đã xin mã quá nhiều lần trong 1 giờ. Hãy thử lại sau ${formatMmSs(err?.wait || 3600)}.`,
      `You requested too many codes within an hour. Please try again in ${formatMmSs(err?.wait || 3600)}.`,
      `1 小时内请求验证码次数过多，请在 ${formatMmSs(err?.wait || 3600)} 后重试。`
    );
  }
  if (msg === 'captcha_failed' || isCaptchaError(err)) {
    return tr(
      'Chưa xác minh được bạn không phải robot. Hãy tải lại trang (hoặc tắt trình chặn quảng cáo) rồi thử lại.',
      'We could not confirm you are not a robot. Reload the page (or turn off your ad blocker) and try again.',
      '未能确认您不是机器人。请刷新页面（或关闭广告拦截器）后重试。'
    );
  }
  if (msg === 'otp_rate_limited') {
    return tr(
      'Bạn vừa xin mã gần đây. Hãy đợi một chút rồi gửi lại nhé.',
      'You asked for a code very recently. Please wait a moment and try again.',
      '您刚刚请求过验证码，请稍等片刻再试。'
    );
  }
  if (msg === 'otp_send_failed') {
    return tr(
      'Chưa gửi được mã về email. Ban Dev cần kiểm tra cài đặt gửi email (SMTP) của Supabase.',
      'We could not send the code by email. The web team needs to check the Supabase email (SMTP) settings.',
      '验证码邮件发送失败，需要网站组检查 Supabase 的邮件（SMTP）设置。'
    );
  }
  if (/expired|invalid|token/i.test(msg)) {
    return tr(
      'Mã chưa đúng hoặc đã hết hạn. Bạn kiểm tra lại hoặc bấm Gửi lại.',
      'That code is wrong or has expired. Check it again or request a new one.',
      '验证码错误或已过期，请检查后重试，或重新发送。'
    );
  }
  return tr('Không xác thực được, bạn thử lại nhé.', 'Verification failed, please try again.', '验证失败，请重试。');
}