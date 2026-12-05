import React, { useEffect, useState } from 'react';
import TotpCodeStep from './TotpCodeStep';
import { getTotpStatus, needsTotp } from '../lib/authTotp';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/**
 * Màn chặn toàn trang: tài khoản đã bật TOTP nhưng phiên hiện tại mới ở bước 1 (aal1) thì phải nhập mã mới dùng tiếp.
 * Bắt cả trường hợp đăng nhập Google và phiên được nhớ sau khi mở lại trình duyệt.
 * Khi hộp thoại đăng nhập đang mở (suppress) thì hộp thoại tự lo bước này.
 * Lưu ý: đây là lớp giao diện. Chốt chặn thật là chính sách aal2 trong cơ sở dữ liệu (supabase/dot-2-aal2.sql).
 */
export default function MfaGate({ user, suppress = false, onSignOut }) {
  const tr = useTr();
  const [factorId, setFactorId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id || suppress || !isSupabaseConfigured) {
      setFactorId(null);
      return undefined;
    }
    (async () => {
      try {
        const st = await getTotpStatus();
        if (!cancelled) setFactorId(needsTotp(st) ? st.verified[0].id : null);
      } catch {
        if (!cancelled) setFactorId(null); // lỗi mạng: không chặn giao diện, RLS vẫn bảo vệ dữ liệu
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, suppress]);

  if (!factorId) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={tr('Xác thực bằng ứng dụng', 'Authenticator app check', '验证器应用验证')}
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <TotpCodeStep
          className="mt-0"
          factorId={factorId}
          userId={user.id}
          onVerified={() => setFactorId(null)}
          onCancel={onSignOut}
        />
      </div>
    </div>
  );
}