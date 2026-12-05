import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Loader2, ShieldCheck } from 'lucide-react';
import OtpInput from './OtpInput';
import {
  OTP_LENGTH,
  OTP_RESEND_SECONDS,
  mapAuthUser,
  otpErrorMessage,
  otpGuardKey,
  sendLoginOtp,
  verifyLoginOtp,
} from '../lib/authOtp';
import { formatMmSs, lockLeft, recordFail, recordSuccess, resendLeft } from '../lib/otpGuard';
import { useTr } from '../lib/tr';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * Bước 2 của đăng nhập: nhập mã OTP 6 số gửi qua email. Có nút "Dán mã" và đếm ngược 120 giây để gửi lại.
 * Nhập sai 5 lần thì khóa 5 phút; thời gian chờ gửi lại được nhớ cả khi tải lại trang (xem lib/otpGuard.js).
 * getCaptchaToken (tuỳ chọn): lấy mã Turnstile mới cho mỗi lần bấm Gửi lại.
 */
export default function AuthOtpStep({ email, onVerified, onBack, getCaptchaToken }) {
  const tr = useTr();
  const key = otpGuardKey(email);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [left, setLeft] = useState(() => resendLeft(key));
  const [locked, setLocked] = useState(() => lockLeft(key));
  const endAt = useRef(Date.now() + resendLeft(key) * 1000);
  const submitted = useRef('');

  useEffect(() => {
    const timer = setInterval(() => {
      setLeft(Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000)));
      setLocked(lockLeft(key));
    }, 500);
    return () => clearInterval(timer);
  }, [key]);

  // Hết thời gian khóa thì xóa thông báo "đang khóa" cũ.
  const wasLocked = useRef(locked > 0);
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
        setError(otpErrorMessage(Object.assign(new Error('otp_locked'), { wait }), tr));
        setCode('');
        return;
      }
      submitted.current = value;
      setVerifying(true);
      setError('');
      try {
        const user = await verifyLoginOtp(email, value);
        if (!user) throw new Error('invalid');
        recordSuccess(key);
        onVerified(mapAuthUser(user));
      } catch (e) {
        // Chỉ tính là "nhập sai" khi Supabase báo mã sai / hết hạn, không tính lỗi mạng.
        const wrong = /expired|invalid|token/i.test(String(e?.message || ''));
        if (wrong) {
          const g = recordFail(key);
          if (g.locked) {
            setLocked(g.left);
            setError(otpErrorMessage(Object.assign(new Error('otp_locked'), { wait: g.left }), tr));
          } else {
            const base = otpErrorMessage(e, tr);
            setError(
              g.triesLeft <= 3
                ? `${base} ${tr(`Bạn còn ${g.triesLeft} lần thử.`, `${g.triesLeft} attempts left.`, `还可尝试 ${g.triesLeft} 次。`)}`
                : base
            );
          }
        } else {
          setError(otpErrorMessage(e, tr));
        }
        setCode('');
        submitted.current = '';
      } finally {
        setVerifying(false);
      }
    },
    [email, key, onVerified, tr, verifying]
  );

  // Đủ 6 số (gõ tay hoặc dán) thì tự xác thực, không cần bấm thêm.
  useEffect(() => {
    if (code.length === OTP_LENGTH && submitted.current !== code) verify(code);
  }, [code, verify]);

  const pasteFromClipboard = async () => {
    setError('');
    setInfo('');
    try {
      const text = await navigator.clipboard.readText();
      const digits = (text || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
      if (digits.length === OTP_LENGTH) {
        setCode(digits);
      } else {
        setError(
          tr(
            'Trong bộ nhớ tạm chưa có mã 6 số. Bạn sao chép mã trong email trước nhé.',
            'The clipboard does not hold a 6-digit code. Copy the code from the email first.',
            '剪贴板里没有 6 位验证码，请先复制邮件中的验证码。'
          )
        );
      }
    } catch {
      setInfo(
        tr(
          'Trình duyệt chưa cho đọc bộ nhớ tạm. Bạn bấm vào ô đầu tiên rồi nhấn Ctrl+V (hoặc giữ ngón tay rồi chọn Dán).',
          'Your browser did not allow clipboard access. Click the first box and press Ctrl+V (or long-press and choose Paste).',
          '浏览器未允许读取剪贴板。请点击第一个输入框后按 Ctrl+V（手机上长按并选择粘贴）。'
        )
      );
    }
  };

  const resend = async () => {
    if (left > 0 || resending) return;
    setResending(true);
    setError('');
    setInfo('');
    let token;
    try {
      token = (await getCaptchaToken?.()) || undefined;
    } catch {
      token = undefined;
    }
    const err = await sendLoginOtp(email, token);
    setResending(false);
    if (err) {
      setError(otpErrorMessage(err, tr));
      if (err.message === 'otp_locked') setLocked(err.wait || 300);
      return;
    }
    endAt.current = Date.now() + OTP_RESEND_SECONDS * 1000;
    setLeft(OTP_RESEND_SECONDS);
    setCode('');
    submitted.current = '';
    setInfo(tr('Đã gửi lại mã mới. Mã cũ không dùng được nữa.', 'A new code was sent. The old one no longer works.', '已重新发送验证码，旧验证码已失效。'));
  };

  return (
    <div className="mt-5">
      <div className="flex justify-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B2C]">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
      </div>
      <h3 className="mt-3 text-center text-lg font-extrabold text-slate-900">
        {tr('Xác thực 2 bước', 'Two-step verification', '两步验证')}
      </h3>
      <p className="mt-1 text-center text-xs leading-relaxed text-slate-500">
        {tr('Mã xác thực 6 số đã gửi đến:', 'A 6-digit code was sent to:', '6 位验证码已发送至：')}
      </p>
      <p className="mt-0.5 break-all text-center text-sm font-bold text-slate-900" translate="no">
        {email}
      </p>

      {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}
      {info && <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{info}</p>}

      <div className="mt-5">
        <OtpInput value={code} onChange={setCode} disabled={verifying || locked > 0} hasError={Boolean(error)} />
        {locked > 0 && (
          <p className="mt-3 text-center text-xs font-bold tabular-nums text-red-600">
            {tr('Đang tạm khóa, thử lại sau', 'Temporarily locked, try again in', '已暂时锁定，请稍后重试：')} {formatMmSs(locked)}
          </p>
        )}
      </div>

      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={pasteFromClipboard}
          disabled={verifying || locked > 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/70 px-4 py-1.5 text-xs font-bold text-[#FF6B2C] transition hover:bg-orange-100 disabled:opacity-60"
        >
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Dán mã', 'Paste code', '粘贴验证码')}
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        {tr('Chưa nhận được mã xác thực?', 'Did not get the code?', '没有收到验证码？')}{' '}
        {left > 0 ? (
          <span>
            {tr('Gửi lại sau', 'Resend in', '重新发送倒计时')}{' '}
            <b className="font-extrabold tabular-nums text-[#FF6B2C]">{mmss(left)}</b>
          </span>
        ) : (
          <button type="button" onClick={resend} disabled={resending} className="font-extrabold text-[#FF6B2C] hover:underline disabled:opacity-60">
            {resending ? tr('Đang gửi...', 'Sending...', '发送中...') : tr('Gửi lại', 'Resend', '重新发送')}
          </button>
        )}
      </p>

      <button
        type="button"
        onClick={() => verify(code)}
        disabled={code.length !== OTP_LENGTH || verifying || locked > 0}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF9A5A] to-[#F2561D] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {verifying && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {tr('Xác thực', 'Verify', '验证')}
      </button>

      <p className="mt-4 text-center text-xs text-slate-500">
        <button type="button" onClick={onBack} className="font-bold text-slate-600 hover:text-[#FF6B2C]">
          {tr('Quay lại đăng nhập', 'Back to sign in', '返回登录')}
        </button>
      </p>
    </div>
  );
}