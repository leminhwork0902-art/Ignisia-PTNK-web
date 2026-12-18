import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck } from 'lucide-react';
import OtpInput from './OtpInput';
import CaptchaSlot from './CaptchaSlot';
import { REAUTH_EVENT, reauth, registerReauthHost } from '../lib/reauth';
import { formatMmSs } from '../lib/otpGuard';
import { useTr } from '../lib/tr';

/** Gắn MỘT lần ở App: hộp thoại nhập mã OTP xác nhận lại trước thao tác nhạy cảm (xem lib/reauthCore.js). */
export default function ReauthHost() {
  const tr = useTr();
  const [req, setReq] = useState(null);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const captchaRef = useRef(null);

  useEffect(() => registerReauthHost(), []);
  useEffect(() => {
    const onAsk = (e) => {
      setReq(e.detail);
      setCode('');
      setSent(false);
      setMsg('');
    };
    window.addEventListener(REAUTH_EVENT, onAsk);
    return () => window.removeEventListener(REAUTH_EVENT, onAsk);
  }, []);

  const finish = useCallback(
    (ok) => {
      req?.resolve(ok);
      setReq(null);
    },
    [req]
  );

  const errText = useCallback(
    (err) => {
      const m = err && err.message;
      if (m === 'otp_locked') return tr(`Nhập sai nhiều lần, thử lại sau ${formatMmSs(err.wait || 300)}.`, `Too many wrong codes, try again in ${formatMmSs(err.wait || 300)}.`, `错误次数过多，请 ${formatMmSs(err.wait || 300)} 后再试。`);
      if (m === 'otp_rate_limited' || m === 'otp_hourly_limit') return tr(`Bạn xin mã hơi nhanh, đợi ${formatMmSs(err.wait || 120)} nữa nhé.`, `Please wait ${formatMmSs(err.wait || 120)} before asking for another code.`, `请等待 ${formatMmSs(err.wait || 120)} 后再获取验证码。`);
      if (m === 'captcha_failed') return tr('Chưa qua bước xác minh robot, bạn thử lại.', 'The robot check did not pass, please try again.', '机器人验证未通过，请重试。');
      return tr('Chưa gửi được mã, bạn thử lại sau ít phút.', 'Could not send the code. Please try again shortly.', '验证码发送失败，请稍后再试。');
    },
    [tr]
  );

  const send = async () => {
    setBusy(true);
    setMsg('');
    const token = captchaRef.current ? await captchaRef.current.getToken() : null;
    const err = await reauth.send(req.email, token || undefined);
    setBusy(false);
    if (err) setMsg(errText(err));
    else setSent(true);
  };

  const confirm = async () => {
    setBusy(true);
    setMsg('');
    const r = await reauth.confirm(req.email, code);
    setBusy(false);
    if (r.ok) return finish(true);
    setCode('');
    if (r.code === 'otp_locked') setMsg(errText({ message: 'otp_locked', wait: r.wait }));
    else setMsg(tr('Mã chưa đúng hoặc đã hết hạn.', 'The code is wrong or has expired.', '验证码错误或已过期。'));
    return undefined;
  };

  if (!req || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-4" role="presentation">
      <div className="absolute inset-0 bg-slate-900/55" onClick={() => finish(false)} />
      <div role="dialog" aria-modal="true" aria-label={tr('Xác nhận bằng mã OTP', 'Confirm with a one-time code', '使用验证码确认')} className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl" data-testid="reauth-dialog">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-3 text-base font-extrabold text-slate-900">{tr('Xác nhận lại bằng mã OTP', 'Confirm with a one-time code', '使用验证码再次确认')}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {req.reason || tr('Thao tác này nhạy cảm nên cần xác nhận lại.', 'This action is sensitive, so we ask you to confirm again.', '此操作较为敏感，需要再次确认。')}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {tr('Mã 6 số sẽ gửi về', 'A 6-digit code will be sent to', '6 位验证码将发送到')} <b className="text-slate-800">{req.email}</b>
        </p>
        {!sent ? (
          <>
            <div className="mt-3">
              <CaptchaSlot ref={captchaRef} action="reauth" />
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => finish(false)} className="flex-1 rounded-full bg-slate-100 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200">
                {tr('Hủy', 'Cancel', '取消')}
              </button>
              <button type="button" disabled={busy} onClick={send} className="flex-1 rounded-full bg-orange-700 py-2.5 text-sm font-extrabold text-white hover:bg-orange-800 disabled:opacity-60">
                {tr('Gửi mã', 'Send code', '发送验证码')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-4">
              <OtpInput value={code} onChange={setCode} disabled={busy} hasError={Boolean(msg)} />
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => finish(false)} className="flex-1 rounded-full bg-slate-100 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200">
                {tr('Hủy', 'Cancel', '取消')}
              </button>
              <button type="button" disabled={busy || code.length !== 6} onClick={confirm} className="flex-1 rounded-full bg-orange-700 py-2.5 text-sm font-extrabold text-white hover:bg-orange-800 disabled:opacity-60">
                {tr('Xác nhận', 'Confirm', '确认')}
              </button>
            </div>
          </>
        )}
        {msg && (
          <p role="alert" className="mt-3 text-xs font-semibold text-red-600">
            {msg}
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}
