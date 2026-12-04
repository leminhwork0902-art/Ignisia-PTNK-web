import React, { useEffect, useState } from 'react';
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

const LOCAL_USERS_KEY = 'ignisia_ptnk_local_users_v1';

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

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  redirectToCreate = false,
  onClose,
  onAuthSuccess,
}) {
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

  useEffect(() => {
    setMode(initialMode || 'login');
    setError('');
    setNotice('');
    setShowPassword(false);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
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
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: loginEmail.trim(),
          password: loginPassword,
        });
        if (signInErr) throw signInErr;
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

      // Chế độ cục bộ chỉ dành cho máy phát triển, không bao giờ chạy trên bản triển khai thật
      if (!import.meta.env.DEV) {
        throw new Error(
          'Hệ thống đăng nhập chưa được cấu hình. Vui lòng liên hệ Ban Web Developer IGNISIA PTNK.'
        );
      }
      // Biến VITE_* bị đóng gói công khai, nên chỉ đọc khi chạy máy phát triển để giá trị
      // không lọt vào bản build triển khai.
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
        const emailVal = loginEmail.trim() || 'dev@ignisia.ptnk';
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
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: regEmail.trim(),
          password: regPassword,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
              phone_unit: phoneOrUnit.trim(),
              role_label: 'Thành viên / Người ủng hộ',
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

      if (!import.meta.env.DEV) {
        throw new Error(
          'Hệ thống đăng ký chưa được cấu hình. Vui lòng liên hệ Ban Web Developer IGNISIA PTNK.'
        );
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
      setError(err.message || 'Không thể đăng ký tài khoản.');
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
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(loginEmail.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetErr) throw resetErr;
      setNotice('Đã gửi liên kết đặt lại mật khẩu vào hộp thư email của bạn!');
    } catch (err) {
      setError(err.message || 'Không thể gửi email khôi phục mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đăng nhập IGNISIA PTNK"
        className="relative grid max-h-[95vh] w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-pop md:grid-cols-12"
      >
        {/* CỘT TRÁI */}
        <div className="relative hidden flex-col justify-between border-r border-line bg-paper-deep p-8 text-ink md:col-span-5 md:flex">
          <div className="flex items-center gap-3">
            <img
              src={CLUB_CONFIG.logo}
              alt="IGNISIA PTNK"
              width="40"
              height="40"
              className="h-10 w-10 rounded-full border border-line object-cover"
            />
            <div>
              <span className="text-lg font-bold tracking-tight text-ink">Ignisia.ptnk</span>
              <p className="text-xs font-medium text-ink-soft">{CLUB_CONFIG.generation}</p>
            </div>
          </div>
          <div className="my-auto py-4">
            <p className="text-lg font-bold leading-snug tracking-tight text-ink">
              Tài khoản cho thành viên câu lạc bộ và người theo dõi chiến dịch
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Ai cũng xem được sao kê và chiến dịch mà không cần đăng nhập. Không gian nội bộ chỉ mở
              cho thành viên đã được Ban Điều Hành cấp quyền.
            </p>
          </div>
          <p className="text-xs text-ink-soft">Trường Phổ thông Năng khiếu, ĐHQG-HCM</p>
        </div>

        {/* CỘT PHẢI */}
        <div className="relative flex max-h-[95vh] flex-col justify-center overflow-y-auto px-6 py-8 sm:px-12 md:col-span-7">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto w-full max-w-sm">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-md border border-ember-100 bg-ember-50/60 px-4 py-1.5 text-xs font-bold text-slate-600 transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
              >
                <Home className="h-3.5 w-3.5 text-ember" />
                <span>Trang chủ</span>
              </button>
            </div>

            <h2 className="mt-5 text-2xl font-bold text-slate-900">
              {mode === 'login'
                ? 'Đăng nhập'
                : mode === 'register'
                  ? 'Đăng ký tài khoản'
                  : 'Quên mật khẩu'}
            </h2>

            {redirectToCreate && (
              <p className="mt-1 text-xs font-medium text-ember">
                Đăng nhập bằng tài khoản thành viên hoặc Ban Điều Hành để tiếp tục
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-md border border-wine-200 bg-wine-50 p-3 text-xs text-wine-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-wine-500" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="mt-4 flex items-start gap-2 rounded-md border border-moss-200 bg-moss-50 p-3 text-xs text-moss-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-moss-600" />
                <span>{notice}</span>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleEmailLogin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Nhập địa chỉ email"
                    className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-ember focus:ring-2 focus:ring-ember-100"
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
                      className="w-full rounded-md border border-slate-200 bg-white py-3 pl-4 pr-11 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-ember focus:ring-2 focus:ring-ember-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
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
                    className="text-xs font-semibold text-slate-500 underline-offset-2 hover:text-ember hover:underline"
                  >
                    Quên mật khẩu
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-ember py-3.5 text-sm font-bold text-white transition hover:bg-ember-hover disabled:opacity-50"
                >
                  {loading ? 'Đang xác thực...' : 'Đăng nhập'}
                </button>

                <div className="relative my-3 flex items-center justify-center">
                  <span className="h-px w-full bg-slate-200" />
                  <span className="bg-white px-3 text-[11px] font-semibold text-slate-400">
                    hoặc
                  </span>
                  <span className="h-px w-full bg-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2.5 rounded-md border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 transition hover:border-ember-200 hover:bg-ember-50/40 disabled:opacity-50"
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
                    className="font-bold text-ember hover:underline"
                  >
                    Đăng ký ngay
                  </button>
                </p>
                <p className="text-center text-[11px] leading-relaxed text-slate-400">
                  Bằng việc tiếp tục, bạn đã đồng ý với{' '}
                  <span className="font-semibold text-ember">Điều khoản sử dụng</span> của{' '}
                  {CLUB_CONFIG.name}
                </p>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Họ và tên *</label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Họ và tên"
                      className="w-full rounded-md border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-ember"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email *</label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Nhập địa chỉ email (Gmail)"
                      className="w-full rounded-md border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-ember"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Lớp / Đơn vị (hoặc Ban nếu là thành viên CLB)
                  </label>
                  <div className="relative mt-1">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={phoneOrUnit}
                      onChange={(e) => setPhoneOrUnit(e.target.value)}
                      placeholder="Lớp, ban đang tham gia"
                      className="w-full rounded-md border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-ember"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Mật khẩu *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="mt-1 w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-ember"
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
                      className="mt-1 w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-ember"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full rounded-full bg-ember py-3 text-sm font-bold text-white transition hover:bg-ember-hover disabled:opacity-50"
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
                    className="font-bold text-ember hover:underline"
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
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Nhập địa chỉ email"
                      className="w-full rounded-md border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-ember"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-ember py-3 text-sm font-bold text-white transition hover:bg-ember-hover disabled:opacity-50"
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
                    className="font-bold text-ember hover:underline"
                  >
                    Quay lại đăng nhập
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}