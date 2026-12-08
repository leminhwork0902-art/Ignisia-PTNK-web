import { createClient } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createReauth } from './reauthCore';

const REAUTH_EVENT = 'ignisia:reauth-ask';

function probe() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'ignisia-reauth-probe' } });
}

export const reauth = createReauth({ client: isSupabaseConfigured ? supabase : null, probeClient: probe });

let hosts = 0;
export function registerReauthHost() {
  hosts += 1;
  return () => {
    hosts -= 1;
  };
}

/**
 * Hỏi mã OTP (gửi về email đang đăng nhập) trước một thao tác nhạy cảm.
 * Trả về Promise<boolean>. Đã xác nhận trong 5 phút qua thì trả true ngay. Chưa có giao diện hỏi thì trả false (an toàn).
 */
export function askReauth({ email, reason = '' } = {}) {
  if (!isSupabaseConfigured) return Promise.resolve(true); // chế độ thử nghiệm không có Supabase: không có gì để bảo vệ
  if (reauth.isFresh()) return Promise.resolve(true);
  if (hosts === 0 || !email) return Promise.resolve(false);
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent(REAUTH_EVENT, { detail: { email, reason, resolve } }));
  });
}

export { REAUTH_EVENT };
