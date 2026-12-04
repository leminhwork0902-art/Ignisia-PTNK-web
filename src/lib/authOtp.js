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

export async function sendLoginOtp(email) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  return error || null;
}

/**
 * Thay cho supabase.auth.signInWithPassword trong AuthModal.
 * - Bật OTP: kiểm tra mật khẩu rồi gửi mã, trả { data: { user: null }, error: null, otpSent: true }.
 * - Tắt OTP: đăng nhập như cũ.
 */
export async function passwordStepOfLogin({ email, password }) {
  if (!isLoginOtpEnabled()) {
    return supabase.auth.signInWithPassword({ email, password });
  }
  const probe = isolatedClient();
  const { error } = await probe.auth.signInWithPassword({ email, password });
  if (error) return { data: { user: null }, error };
  try {
    await probe.auth.signOut({ scope: 'local' });
  } catch {
    // ignore
  }
  const sendError = await sendLoginOtp(email);
  if (sendError) {
    const wrapped = new Error(
      /rate|seconds|too many/i.test(sendError.message || '')
        ? 'otp_rate_limited'
        : 'otp_send_failed'
    );
    return { data: { user: null }, error: wrapped };
  }
  return { data: { user: null }, error: null, otpSent: true };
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
