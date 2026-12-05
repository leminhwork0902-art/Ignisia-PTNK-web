import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Smartphone } from 'lucide-react';
import OtpInput from './OtpInput';
import { OTP_LENGTH } from '../lib/authOtp';
import { isWrongTotp, totpErrorMessage, totpGuardKey, verifyTotp } from '../lib/authTotp';
import { formatMmSs, lockLeft, recordFail, recordSuccess } from '../lib/otpGuard';
import { useTr } from '../lib/tr';

/**
 * Nhập mã 6 số từ ứng dụng xác thực (Google Authenticator, Authy...).
 * Dùng trong hộp thoại đăng nhập và trong màn chặn MfaGate. Nhập sai 5 lần khóa 5 phút.
 */
export default function TotpCodeStep({ factorId, userId, onVerified, onCancel, cancelLabel, className = 'mt-5' }) {
  const tr = useTr();
  const key = totpGuardKey(userId || factorId);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [locked, setLocked] = useState(() => lockLeft(key));
  const submitted = useRef('');
  const wasLocked = useRef(locked > 0);

  useEffect(() => {
    const timer = setInterval(() => setLocked(lockLeft(key)), 500);
    return () => clearInterval(timer);
  }, [key]);

  useEffect(() => {
    if (wasLocked.current && locked === 0) setError('');
    wasLocked.current = locked > 0;
  }, [locked]);

  const verify = useCallback(
    async (value) => {
      if (value.length !== OTP_LENGTH || verifying) return;
      const wait = lockLeft(key);
      if (wait > 0) {
        setLocked(wait);
        setError(totpErrorMessage(Object.assign(new Error('totp_locked'), { wait }), tr));
        setCode('');
        return;
      }
      submitted.current = value;
      setVerifying(true);
      setError('');
      try {
        await verifyTotp(factorId, value);
        recordSuccess(key);
        onVerified();
      } catch (e) {
        if (isWrongTotp(e)) {
          const g = recordFail(key);
          if (g.locked) {
            setLocked(g.left);
            setError(totpErrorMessage(Object.assign(new Error('totp_locked'), { wait: g.left }), tr));
          } else {
            const base = totpErrorMessage(e, tr);
            setError(
              g.triesLeft <= 3
                ? `${base} ${tr(`Bạn còn ${g.triesLeft} lần thử.`, `${g.triesLeft} attempts left.`, `还可尝试 ${g.triesLeft} 次。`)}`
                : base
            );
          }
        } else {
          setError(totpErrorMessage(e, tr));
        }
        setCode('');
        submitted.current = '';
      } finally {
        setVerifying(false);
      }
    },
    [factorId, key, onVerified, tr, verifying]
  );

  useEffect(() => {
    if (code.length === OTP_LENGTH && submitted.current !== code) verify(code);
  }, [code, verify]);

  return (
    <div className={className}>
      <div className="flex justify-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B2C]">
          <Smartphone className="h-6 w-6" aria-hidden="true" />
        </span>
      </div>
      <h3 className="mt-3 text-center text-lg font-extrabold text-slate-900">
        {tr('Xác thực bằng ứng dụng', 'Authenticator app check', '验证器应用验证')}
      </h3>
      <p className="mt-1 text-center text-xs leading-relaxed text-slate-500">
        {tr(
          'Mở ứng dụng xác thực trên điện thoại (Google Authenticator, Authy...) rồi nhập mã 6 số của IGNISIA.',
          'Open the authenticator app on your phone (Google Authenticator, Authy...) and enter the 6-digit IGNISIA code.',
          '打开手机上的验证器应用（Google Authenticator、Authy 等），输入 IGNISIA 的 6 位验证码。'
        )}
      </p>

      {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}

      <div className="mt-5">
        <OtpInput value={code} onChange={setCode} disabled={verifying || locked > 0} hasError={Boolean(error)} />
        {locked > 0 && (
          <p className="mt-3 text-center text-xs font-bold tabular-nums text-red-600">
            {tr('Đang tạm khóa, thử lại sau', 'Temporarily locked, try again in', '已暂时锁定，请稍后重试：')} {formatMmSs(locked)}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => verify(code)}
        disabled={code.length !== OTP_LENGTH || verifying || locked > 0}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF9A5A] to-[#F2561D] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {verifying && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {tr('Xác thực', 'Verify', '验证')}
      </button>

      {onCancel && (
        <p className="mt-4 text-center text-xs text-slate-500">
          <button type="button" onClick={onCancel} className="font-bold text-slate-600 hover:text-[#FF6B2C]">
            {cancelLabel || tr('Đăng xuất', 'Sign out', '退出登录')}
          </button>
        </p>
      )}
    </div>
  );
}