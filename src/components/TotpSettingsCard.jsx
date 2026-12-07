import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import OtpInput from './OtpInput';
import { OTP_LENGTH } from '../lib/authOtp';
import { beginTotpEnroll, cancelTotpEnroll, getTotpStatus, removeTotp, totpErrorMessage, verifyTotp } from '../lib/authTotp';
import { useTr } from '../lib/tr';

/**
 * Thẻ bật / tắt xác thực bằng ứng dụng (TOTP) trong Cài đặt tài khoản. Chỉ hiện cho Quản trị viên.
 */
export default function TotpSettingsCard() {
  const tr = useTr();
  const [status, setStatus] = useState(null);
  const [enroll, setEnroll] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const refresh = useCallback(async () => {
    try {
      setStatus(await getTotpStatus());
    } catch {
      setStatus({ verified: [], unverified: [], currentLevel: null });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const ok = (text) => setMsg({ type: 'ok', text });
  const bad = (err) => setMsg({ type: 'err', text: totpErrorMessage(err, tr) });

  const start = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      setEnroll(await beginTotpEnroll());
      setCode('');
      setShowSecret(false);
    } catch (err) {
      bad(err);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    const id = enroll?.factorId;
    setEnroll(null);
    setCode('');
    await cancelTotpEnroll(id);
    refresh();
  };

  const confirm = async () => {
    if (!enroll || code.length !== OTP_LENGTH) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await verifyTotp(enroll.factorId, code);
      setEnroll(null);
      setCode('');
      ok(tr('Đã bật xác thực bằng ứng dụng. Từ lần đăng nhập sau bạn sẽ nhập thêm mã 6 số.', 'Authenticator app verification is on. From your next sign-in you will also enter a 6-digit code.', '已开启验证器应用验证。下次登录起需额外输入 6 位验证码。'));
      await refresh();
    } catch (err) {
      setCode('');
      bad(err);
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    const id = status?.verified?.[0]?.id;
    if (!id) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await removeTotp(id);
      setConfirmOff(false);
      ok(tr('Đã tắt xác thực bằng ứng dụng.', 'Authenticator app verification is off.', '已关闭验证器应用验证。'));
      await refresh();
    } catch (err) {
      bad(err);
    } finally {
      setBusy(false);
    }
  };

  const on = Boolean(status?.verified?.length);

  return (
    <div className="border-b border-slate-100 pb-5">
      <div className="flex flex-wrap items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-brand-deep" aria-hidden="true" />
        <p className="text-sm font-semibold text-slate-800">{tr('Xác thực bằng ứng dụng (TOTP)', 'Authenticator app (TOTP)', '验证器应用（TOTP）')}</p>
        {status && (
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${on ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            {on ? tr('Đang bật', 'On', '已开启') : tr('Chưa bật', 'Off', '未开启')}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        {tr(
          'Dành cho Quản trị viên. Ngoài mật khẩu và mã gửi qua email, bạn nhập thêm mã 6 số từ ứng dụng trên điện thoại. Đây là lớp bảo vệ mạnh nhất cho tài khoản có quyền chỉnh sửa website.',
          'For administrators. On top of your password and the emailed code, you enter a 6-digit code from an app on your phone. This is the strongest protection for accounts that can edit the website.',
          '面向管理员。除密码和邮件验证码外，还需输入手机应用中的 6 位验证码。这是对可编辑网站的账户最强的保护。'
        )}
      </p>

      {msg.text && (
        <p className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${msg.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}

      {!status && (
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          {tr('Đang kiểm tra...', 'Checking...', '检查中...')}
        </p>
      )}

      {status && !on && !enroll && (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white disabled:opacity-60"
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {tr('Bật xác thực bằng ứng dụng', 'Turn on authenticator app', '开启验证器应用')}
        </button>
      )}

      {enroll && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[11rem_1fr]">
          <div className="flex flex-col items-center">
            <img
              src={enroll.qr}
              alt={tr('Mã QR để thêm vào ứng dụng xác thực', 'QR code to add to your authenticator app', '添加到验证器应用的二维码')}
              width="176"
              height="176"
              className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2"
            />
            <button type="button" onClick={() => setShowSecret((v) => !v)} className="mt-2 text-xs font-semibold text-brand-deep hover:underline">
              {showSecret ? tr('Ẩn khóa nhập thủ công', 'Hide manual key', '隐藏手动密钥') : tr('Hiện khóa nhập thủ công', 'Show manual key', '显示手动密钥')}
            </button>
            {showSecret && (
              <p className="mt-1 break-all rounded-lg bg-slate-50 px-2 py-1.5 text-center font-mono text-xs text-slate-700" translate="no">
                {enroll.secret}
              </p>
            )}
          </div>
          <div>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
              <li>{tr('Mở Google Authenticator, Microsoft Authenticator hoặc Authy, chọn thêm tài khoản rồi quét mã QR.', 'Open Google Authenticator, Microsoft Authenticator or Authy, add an account and scan the QR code.', '打开 Google Authenticator、Microsoft Authenticator 或 Authy，添加账户并扫描二维码。')}</li>
              <li>{tr('Nên quét cùng lúc trên 2 điện thoại, hoặc lưu khóa nhập thủ công vào trình quản lý mật khẩu, để có bản dự phòng khi mất máy.', 'Scan it on 2 phones at the same time, or save the manual key in a password manager, so you have a backup if you lose a phone.', '建议同时在 2 部手机上扫描，或把手动密钥保存到密码管理器，丢失手机时可作备份。')}</li>
              <li>{tr('Nhập mã 6 số đang hiện trong ứng dụng rồi bấm Xác nhận.', 'Enter the 6-digit code shown in the app, then press Confirm.', '输入应用中显示的 6 位验证码，然后点击确认。')}</li>
            </ol>
            <div className="mt-3">
              <OtpInput value={code} onChange={setCode} disabled={busy} autoFocus={false} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={confirm}
                disabled={busy || code.length !== OTP_LENGTH}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-soft to-brand-deep px-5 py-3 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {tr('Xác nhận và bật', 'Confirm and turn on', '确认并开启')}
              </button>
              <button type="button" onClick={cancel} disabled={busy} className="rounded-xl px-4 py-3 text-xs font-bold text-slate-500 hover:text-brand-deep">
                {tr('Hủy', 'Cancel', '取消')}
              </button>
            </div>
          </div>
        </div>
      )}

      {status && on && !enroll && (
        <div className="mt-3">
          {!confirmOff ? (
            <button type="button" onClick={() => setConfirmOff(true)} className="text-xs font-semibold text-brand-deep hover:underline">
              {tr('Tắt xác thực bằng ứng dụng', 'Turn off authenticator app', '关闭验证器应用')}
            </button>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs leading-relaxed text-amber-900">
                {tr(
                  'Tắt đi thì tài khoản chỉ còn mật khẩu và mã email. Khi chính sách bảo mật nâng cao của hệ thống đã bật, bạn sẽ không chỉnh sửa được nội dung quản trị cho tới khi bật lại. Bạn chắc chắn muốn tắt?',
                  'If you turn it off, the account only has the password and the email code. Once the system’s advanced security policy is on, you will not be able to edit admin content until you turn it on again. Are you sure?',
                  '关闭后账户仅剩密码和邮件验证码。系统高级安全策略开启后，在重新开启之前您将无法编辑管理内容。确定要关闭吗？'
                )}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={turnOff} disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">
                  {tr('Vẫn tắt', 'Turn off anyway', '仍然关闭')}
                </button>
                <button type="button" onClick={() => setConfirmOff(false)} disabled={busy} className="rounded-lg px-4 py-2 text-xs font-bold text-slate-600">
                  {tr('Giữ nguyên', 'Keep it on', '保持开启')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}