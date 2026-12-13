import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { checkIsAdminEmail, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useEscapeKey } from '../lib/useEscapeKey';
import AuthOtpStep from './AuthOtpStep';
import AuthWelcomeStep from './AuthWelcomeStep';
import CaptchaSlot from './CaptchaSlot';
import TotpCodeStep from './TotpCodeStep';
import PolicyDialog from './PolicyDialog';
import { LEGAL_VERSION } from '../data/legal/constants';
import { storedInviteRef } from '../lib/inviteRef';
import { otpErrorMessage, passwordStepOfLogin } from '../lib/authOtp';
import { getTotpStatus, needsTotp } from '../lib/authTotp';
import { clearOAuthWelcome, markOAuthWelcome } from '../lib/loginWelcome';
import { goToPath } from '../lib/profileApi';
import { seasonLogo } from '../lib/season';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { isCaptchaError, isTurnstileEnabled } from '../lib/turnstile';
import { useTr } from '../lib/tr';
import BrandWordmark from '../lib/brand';

const LOCAL_USERS_KEY = 'ignisia_ptnk_local_users_v1';
// Đăng nhập cục bộ (không qua Supabase) chỉ dùng khi chạy `npm run dev`. Bản triển khai thật không có đường này.
const LOCAL_AUTH_ENABLED = import.meta.env.DEV;

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.79 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#34A853"
        d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
    </svg>
  );
}

/* Minh họa hũ trái tim gây quỹ */
function CharityJarIllustration() {
  return (
    <svg viewBox="0 0 320 320" className="mx-auto h-64 w-64 drop-shadow-lg" aria-hidden="true">
      <defs>
        <radialGradient id="sunGlow" cx="50%" cy="52%" r="50%">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--o-50))', stopOpacity: 0.65 }} />
          <stop offset="100%" style={{ stopColor: 'rgb(var(--brand-light))', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'rgb(var(--brand))' }} />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <circle cx="160" cy="175" r="135" fill="url(#sunGlow)" />
      <g>
        <circle cx="195" cy="48" r="15" fill="#FACC15" stroke="#FEF08A" strokeWidth="2.5" />
        <text x="195" y="53" textAnchor="middle" fill="#A16207" fontSize="13" fontWeight="bold">
          ₫
        </text>
      </g>
      <g>
        <circle cx="222" cy="76" r="13" fill="#FDE047" stroke="#FEF9C3" strokeWidth="2" />
        <text x="222" y="80" textAnchor="middle" fill="#A16207" fontSize="11" fontWeight="bold">
          ♥
        </text>
      </g>
      <g>
        <circle cx="166" cy="84" r="14" fill="#FACC15" stroke="#FEF08A" strokeWidth="2.5" />
        <text x="166" y="89" textAnchor="middle" fill="#A16207" fontSize="12" fontWeight="bold">
          ₫
        </text>
      </g>
      <rect
        x="98"
        y="122"
        width="124"
        height="136"
        rx="28"
        fill="#FFFFFF"
        fillOpacity="0.28"
        stroke="#FFFFFF"
        strokeWidth="3.5"
      />
      <rect
        x="112"
        y="108"
        width="96"
        height="16"
        rx="8"
        fill="#FFFFFF"
        fillOpacity="0.55"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <path
        d="M160 220 C160 220 118 193 118 166 C118 151 130 141 143 141 C151 141 157 146 160 152 C163 146 169 141 177 141 C190 141 202 151 202 166 C202 193 160 220 160 220 Z"
        fill="url(#heartGrad)"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <path
        d="M72 232 C72 256 105 276 146 276 L146 262 C116 262 94 248 92 228 Z"
        style={{ fill: 'rgb(var(--o-200))' }}
      />
      <path
        d="M248 232 C248 256 215 276 174 276 L174 262 C204 262 226 248 228 228 Z"
        style={{ fill: 'rgb(var(--o-200))' }}
      />
    </svg>
  );
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  redirectToCreate = false,
  onClose,
  onAuthSuccess,
}) {
  const closeRef = useRef(null);
  useEscapeKey(() => closeRef.current?.());
  const tr = useTr();
  const gap = tr.lang === 'zh' ? '' : ' '; // tiếng Trung không cách chữ
  const captchaRef = useRef(null);
  const [captchaHost, setCaptchaHost] = useState(null); // chỗ đặt ô xác minh: ngay trên nút gửi của biểu mẫu đang mở
  const getCaptchaToken = () => (captchaRef.current ? captchaRef.current.getToken() : Promise.resolve(null));
  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phoneOrUnit, setPhoneOrUnit] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpStage, setOtpStage] = useState(null); // null | 'otp' | 'totp' | 'welcome'
  const [welcomeUser, setWelcomeUser] = useState(null);
  const [totpFactorId, setTotpFactorId] = useState(null);
  const [legalTab, setLegalTab] = useState(null); // hộp thoại Pháp lý: null hoặc mã tab ('terms', 'privacy'...)
  const [agreeLegal, setAgreeLegal] = useState(false); // ô đồng ý khi đăng ký

  // Đang ở màn chào mừng thì đóng hộp thoại (X, Esc, Trang chủ) cũng coi như "Để sau", để vẫn vào đúng trang.
  const closeModal = () => {
    if (legalTab) setLegalTab(null);
    else if (otpStage === 'welcome' && welcomeUser) onAuthSuccess(welcomeUser, redirectToCreate);
    else onClose();
  };
  closeRef.current = closeModal;

  useEffect(() => {
    setMode(initialMode || 'login');
    setError('');
    setNotice('');
    setShowPassword(false);
    setAgreeLegal(false);
    setLegalTab(null);
    setOtpStage(null);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    if (!isSupabaseConfigured || !supabase) {
      setError(
        'Chưa cấu hình Supabase trong file .env nên chưa thể mở cổng Google. Bạn có thể đăng nhập bằng Email bên dưới.'
      );
      return;
    }
    setLoading(true);
    try {
      markOAuthWelcome(); // quay về từ Google sẽ hiện lời chào một lần
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      clearOAuthWelcome();
      setError(err.message || 'Không thể đăng nhập bằng Google.');
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: signInErr } = await passwordStepOfLogin({
          email: loginEmail.trim(),
          password: loginPassword,
          getCaptchaToken,
        });
        if (signInErr) {
          if (/^(otp_|captcha_)/.test(signInErr.message || '') || isCaptchaError(signInErr)) {
            setError(otpErrorMessage(signInErr, tr));
            return;
          }
          throw signInErr;
        }
        // Bước 2/2: đã gửi mã OTP về email, chuyển sang màn nhập mã.
        if (data?.otpSent) {
          setOtpStage('otp');
          return;
        }
        const u = data.user;
        const userProfile = {
          id: u.id,
          email: u.email,
          fullName: u.user_metadata?.full_name || u.email.split('@')[0],
          phoneOrUnit: u.user_metadata?.phone_unit || '',
          roleLabel: u.user_metadata?.role_label || 'Thành viên',
          avatarUrl: u.user_metadata?.avatar_url || '',
          isAdmin: checkIsAdminEmail(u.email),
        };
        onAuthSuccess(userProfile, redirectToCreate);
        return;
      }

      if (!LOCAL_AUTH_ENABLED) {
        setError('Đăng nhập chưa được cấu hình trên trang này. Vui lòng liên hệ Ban Điều Hành.');
        return;
      }
      // Chỉ đọc mật khẩu thử nghiệm khi chạy `npm run dev`; bản build luôn là chuỗi rỗng.
      const fallbackPass = import.meta.env.DEV ? import.meta.env.VITE_ADMIN_PASSWORD || '' : '';
      const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      const matched = localUsers.find(
        (u) =>
          u.email.toLowerCase() === loginEmail.trim().toLowerCase() && u.password === loginPassword
      );
      if (matched) {
        onAuthSuccess(
          {
            id: matched.id,
            email: matched.email,
            fullName: matched.fullName,
            phoneOrUnit: matched.phoneOrUnit,
            roleLabel: matched.roleLabel,
            avatarUrl: '',
            isAdmin: checkIsAdminEmail(matched.email),
          },
          redirectToCreate
        );
        return;
      }
      if (fallbackPass && loginPassword === fallbackPass) {
        const emailVal = loginEmail.trim() || 'dev@example.com';
        onAuthSuccess(
          {
            id: 'local-admin',
            email: emailVal,
            fullName: 'Ban Điều Hành IGNISIA',
            phoneOrUnit: 'PTNK ĐHQG-HCM',
            roleLabel: 'Ban Điều Hành / Dev',
            avatarUrl: '',
            isAdmin: true,
          },
          redirectToCreate
        );
        return;
      }
      setError('Email hoặc mật khẩu chưa chính xác.');
    } catch (err) {
      setError(
        err.message === 'Invalid login credentials'
          ? 'Email hoặc mật khẩu chưa đúng (hoặc bạn chưa xác nhận link kích hoạt trong Gmail).'
          : err.message || 'Đăng nhập thất bại.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!fullName.trim()) {
      setError('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!agreeLegal) {
      setError(
        tr(
          'Vui lòng tích vào ô đồng ý Điều khoản và Chính sách quyền riêng tư để tiếp tục.',
          'Please tick the box to agree to the Terms and Privacy Policy to continue.',
          '请勾选同意使用条款和隐私政策后再继续。'
        )
      );
      return;
    }
    if (regPassword.length < 6) {
      setError('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const captchaToken = await getCaptchaToken();
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: regEmail.trim(),
          password: regPassword,
          options: {
            ...(captchaToken ? { captchaToken } : {}),
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
              phone_unit: phoneOrUnit.trim(),
              role_label: 'Thành viên / Người ủng hộ',
              legal_consent_version: LEGAL_VERSION,
              legal_consent_at: new Date().toISOString(),
              ...(storedInviteRef(window.localStorage) ? { invited_by: storedInviteRef(window.localStorage) } : {}),
            },
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.user && !data.session) {
          setNotice(
            'Đăng ký thành công! Vui lòng kiểm tra hộp thư Gmail và bấm vào link xác nhận để kích hoạt tài khoản.'
          );
          return;
        }
        if (data.user && data.session) {
          onAuthSuccess(
            {
              id: data.user.id,
              email: data.user.email,
              fullName: fullName.trim(),
              phoneOrUnit: phoneOrUnit.trim(),
              roleLabel: 'Thành viên / Người ủng hộ',
              avatarUrl: '',
              isAdmin: checkIsAdminEmail(data.user.email),
            },
            redirectToCreate
          );
          return;
        }
      }

      if (!LOCAL_AUTH_ENABLED) {
        setError('Đăng ký chưa được cấu hình trên trang này. Vui lòng liên hệ Ban Điều Hành.');
        return;
      }
      const localUsers = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      if (localUsers.some((u) => u.email.toLowerCase() === regEmail.trim().toLowerCase())) {
        setError('Email này đã được đăng ký trước đó.');
        return;
      }
      const newUser = {
        id: `user-${Date.now()}`,
        fullName: fullName.trim(),
        email: regEmail.trim(),
        phoneOrUnit: phoneOrUnit.trim(),
        roleLabel: 'Thành viên / Người ủng hộ',
        password: regPassword,
      };
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([...localUsers, newUser]));
      onAuthSuccess(
        {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          phoneOrUnit: newUser.phoneOrUnit,
          roleLabel: newUser.roleLabel,
          avatarUrl: '',
          isAdmin: checkIsAdminEmail(newUser.email),
        },
        redirectToCreate
      );
    } catch (err) {
      setError(isCaptchaError(err) ? otpErrorMessage(err, tr) : err.message || 'Không thể đăng ký tài khoản.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!loginEmail.trim()) {
      setError('Vui lòng nhập địa chỉ email cần khôi phục mật khẩu.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setNotice('Vui lòng liên hệ Ban Web Developer IGNISIA PTNK để được hỗ trợ đặt lại mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const captchaToken = await getCaptchaToken();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(loginEmail.trim(), {
        redirectTo: window.location.origin,
        ...(captchaToken ? { captchaToken } : {}),
      });
      if (resetErr) throw resetErr;
      setNotice('Đã gửi liên kết đặt lại mật khẩu vào hộp thư email của bạn!');
    } catch (err) {
      setError(isCaptchaError(err) ? otpErrorMessage(err, tr) : err.message || 'Không thể gửi email khôi phục mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thoại đăng nhập"
        className="relative grid max-h-[95vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-12"
      >
        {/* CỘT TRÁI */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-soft via-brand-light to-brand-deep p-8 text-white md:col-span-5 md:flex">
          <div className="flex items-center gap-2.5">
            <img
              src={optimizeCloudinaryUrl(seasonLogo(CLUB_CONFIG.logo), 'f_auto,q_auto,w_120')}
              alt="IGNISIA PTNK"
              className="h-10 w-10 rounded-full border-2 border-white/80 object-cover shadow-xs"
            />
            <div>
              <BrandWordmark size="md" onDark />
              <p className="text-[11px] font-medium text-orange-100">{CLUB_CONFIG.generation}</p>
            </div>
          </div>
          <div className="my-auto py-4 text-center">
            <CharityJarIllustration />
            <p className="mt-2 text-sm font-extrabold text-white">
              Thắp sáng ngọn lửa sẻ chia
            </p>
            <p className="mt-1 text-xs leading-relaxed text-orange-50/90">
              Đăng nhập để theo dõi chiến dịch, xem không gian nội bộ và quản lý nội dung nếu bạn có quyền.
            </p>
          </div>
          <p className="text-center text-[11px] text-orange-100/85">
            Trường Phổ thông Năng khiếu • ĐHQG-HCM
          </p>
        </div>

        {/* CỘT PHẢI */}
        <div className="relative flex max-h-[95vh] flex-col justify-center overflow-y-auto px-6 py-8 sm:px-12 md:col-span-7">
          <button
            type="button"
            onClick={closeModal}
            className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto w-full max-w-sm">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50/60 px-4 py-1.5 text-xs font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
              >
                <Home className="h-3.5 w-3.5 text-brand" />
                <span>Trang chủ</span>
              </button>
            </div>

            {otpStage !== 'welcome' && (
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">
                {mode === 'login'
                  ? 'Đăng nhập'
                  : mode === 'register'
                    ? 'Đăng ký tài khoản'
                    : 'Quên mật khẩu'}
              </h2>
            )}

            {redirectToCreate && otpStage !== 'welcome' && (
              <p className="mt-1 text-xs font-medium text-brand">
                Đăng nhập tài khoản Ban Điều Hành / Thành viên CLB để tiếp tục
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{notice}</span>
              </div>
            )}

            {otpStage === 'otp' && (
              <AuthOtpStep
                email={loginEmail.trim()}
                getCaptchaToken={getCaptchaToken}
                onVerified={async (verifiedUser) => {
                  setWelcomeUser(verifiedUser);
                  setError('');
                  // Tài khoản đã bật TOTP (Quản trị viên) phải nhập thêm mã ứng dụng trước khi vào.
                  try {
                    const st = await getTotpStatus();
                    if (needsTotp(st)) {
                      setTotpFactorId(st.verified[0].id);
                      setOtpStage('totp');
                      return;
                    }
                  } catch {
                    // không đọc được trạng thái TOTP: đi tiếp, màn chặn MfaGate và RLS vẫn bảo vệ
                  }
                  setOtpStage('welcome');
                }}
                onBack={() => {
                  setError('');
                  setOtpStage(null);
                }}
              />
            )}

            {otpStage === 'totp' && (
              <TotpCodeStep
                factorId={totpFactorId}
                userId={welcomeUser?.id}
                onVerified={() => setOtpStage('welcome')}
                cancelLabel={tr('Quay lại đăng nhập', 'Back to sign in', '返回登录')}
                onCancel={async () => {
                  try {
                    await supabase.auth.signOut();
                  } catch {
                    // bỏ qua
                  }
                  setError('');
                  setOtpStage(null);
                }}
              />
            )}

            {otpStage === 'welcome' && (
              <AuthWelcomeStep
                user={welcomeUser}
                onEditProfile={() => {
                  onAuthSuccess(welcomeUser, false);
                  setTimeout(() => goToPath('/chinh-sua-ho-so'), 0);
                }}
                onSkip={() => onAuthSuccess(welcomeUser, redirectToCreate)}
              />
            )}

            {mode === 'login' && !otpStage && (
              <form onSubmit={handleEmailLogin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-orange-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Mật khẩu</label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-4 pr-11 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-orange-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setNotice('');
                    }}
                    className="text-xs font-semibold text-slate-500 underline-offset-2 hover:text-brand hover:underline"
                  >
                    Quên mật khẩu
                  </button>
                </div>
                {isTurnstileEnabled() && <div ref={setCaptchaHost} />}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-gradient-to-r from-brand-light to-brand-deep py-3.5 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:brightness-95 active:scale-[0.99] disabled:opacity-50"
                >
                  {loading ? 'Đang xác thực...' : 'Đăng nhập'}
                </button>

                <div className="relative my-3 flex items-center justify-center">
                  <span className="h-px w-full bg-slate-200" />
                  <span className="bg-white px-3 text-[11px] font-semibold text-slate-500">
                    hoặc
                  </span>
                  <span className="h-px w-full bg-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-orange-200 hover:bg-orange-50/40 disabled:opacity-50"
                >
                  <GoogleIcon />
                  <span>Tiếp tục với Google (Gmail)</span>
                </button>

                <p className="pt-2 text-center text-xs text-slate-600">
                  Bạn chưa có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setNotice('');
                    }}
                    className="font-extrabold text-brand hover:underline"
                  >
                    Đăng ký ngay
                  </button>
                </p>
                <p className="text-center text-[11px] leading-relaxed text-slate-500">
                  {tr('Bằng việc tiếp tục, bạn đã đồng ý với', 'By continuing, you agree to the', '继续即表示您同意')}{gap}
                  <button
                    type="button"
                    onClick={() => setLegalTab('terms')}
                    className="font-semibold text-brand hover:underline"
                  >
                    {tr('Điều khoản sử dụng', 'Terms of Use', '使用条款')}
                  </button>{gap}
                  {tr('và', 'and', '和')}{gap}
                  <button
                    type="button"
                    onClick={() => setLegalTab('privacy')}
                    className="font-semibold text-brand hover:underline"
                  >
                    {tr('Chính sách quyền riêng tư', 'Privacy Policy', '隐私政策')}
                  </button>
                  {tr(` của ${CLUB_CONFIG.name}`, ` of ${CLUB_CONFIG.name}`, '。')}
                </p>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Họ và tên *</label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email *</label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Nhập địa chỉ email (Gmail)"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Lớp / Đơn vị (hoặc Ban nếu là thành viên CLB)
                  </label>
                  <div className="relative mt-1">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={phoneOrUnit}
                      onChange={(e) => setPhoneOrUnit(e.target.value)}
                      placeholder="VD: 11 Toán PTNK - Ban PR"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {/* Ô đồng ý: order-last để nằm dưới hai ô mật khẩu, trên nút Đăng ký */}
                  <div className="order-last sm:col-span-2">
                    <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-relaxed text-slate-600">
                      <input
                        type="checkbox"
                        required
                        checked={agreeLegal}
                        onChange={(e) => setAgreeLegal(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-brand"
                      />
                      <span>
                        {tr('Mình đã đọc và đồng ý với', 'I have read and agree to the', '我已阅读并同意')}{gap}
                        <button
                          type="button"
                          onClick={() => setLegalTab('terms')}
                          className="font-bold text-brand hover:underline"
                        >
                          {tr('Điều khoản sử dụng', 'Terms of Use', '使用条款')}
                        </button>{gap}
                        {tr('và', 'and', '和')}{gap}
                        <button
                          type="button"
                          onClick={() => setLegalTab('privacy')}
                          className="font-bold text-brand hover:underline"
                        >
                          {tr('Chính sách quyền riêng tư', 'Privacy Policy', '隐私政策')}
                        </button>
                        {tr(
                          '. Nếu mình dưới 16 tuổi, mình đã được cha mẹ hoặc người giám hộ đồng ý.',
                          '. If I am under 16, my parent or guardian has agreed.',
                          '。如我未满16岁，已获得父母或监护人同意。'
                        )}
                      </span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Mật khẩu *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Xác nhận mật khẩu *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                </div>
                {isTurnstileEnabled() && <div ref={setCaptchaHost} />}
                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full rounded-full bg-gradient-to-r from-brand-light to-brand-deep py-3 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:brightness-95 disabled:opacity-50"
                >
                  {loading ? 'Đang tạo tài khoản...' : 'Đăng ký ngay'}
                </button>
                <p className="pt-1 text-center text-xs text-slate-600">
                  Đã có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setNotice('');
                    }}
                    className="font-extrabold text-brand hover:underline"
                  >
                    Đăng nhập
                  </button>
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-slate-500">
                  Nhập địa chỉ email đã đăng ký tài khoản, hệ thống sẽ gửi liên kết đặt lại mật khẩu mới.
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email</label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Nhập địa chỉ email"
                      className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>
                {isTurnstileEnabled() && <div ref={setCaptchaHost} />}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-gradient-to-r from-brand-light to-brand-deep py-3 text-sm font-extrabold text-white shadow-md shadow-orange-200 transition hover:brightness-95 disabled:opacity-50"
                >
                  {loading ? 'Đang gửi...' : 'Gửi link khôi phục mật khẩu'}
                </button>
                <p className="text-center text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setNotice('');
                    }}
                    className="font-bold text-brand hover:underline"
                  >
                    ← Quay lại Đăng nhập
                  </button>
                </p>
              </form>
            )}

            {/* Kiểm tra robot (Cloudflare Turnstile): luôn hiện ô xác minh, đặt ngay trên nút gửi của biểu mẫu (captchaHost); các bước khác (nhập mã OTP...) thì hiện tại chỗ này. Cloudflare tự quyết người thật tự qua hay phải tích. */}
            <CaptchaSlot ref={captchaRef} action="auth" host={captchaHost} />

            {/* Hộp thoại Pháp lý & quyền dữ liệu (hiện bằng portal, nằm trên cùng) */}
            {legalTab && (
              <PolicyDialog
                activeTab={legalTab}
                onTabChange={setLegalTab}
                onClose={() => setLegalTab(null)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}