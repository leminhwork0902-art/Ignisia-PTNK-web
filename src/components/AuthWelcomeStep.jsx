import React, { useMemo } from 'react';
import { Sparkles, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { MASCOT_NOEL_SRC, seasonLogo, welcomeMascotKind } from '../lib/season';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useTr } from '../lib/tr';

/**
 * Lời chào sau mỗi lần đăng nhập mới.
 * - Từ 1/12 đến hết 24/1 (giờ Việt Nam): linh vật áo trắng mừng Giáng sinh.
 * - Ngày thường: logo câu lạc bộ.
 * Có nút Cập nhật hồ sơ, nút "Để sau" và (khi showClose) nút X đóng nhanh.
 */
export default function AuthWelcomeStep({ user, onEditProfile, onSkip, showClose = false, className = 'mt-6' }) {
  const tr = useTr();
  const noel = useMemo(
    () => welcomeMascotKind(new Date(), typeof window !== 'undefined' ? window.location.search : '') === 'noel',
    []
  );
  const name = String(user?.fullName || '').trim();

  return (
    <div className={`relative text-center ${className}`}>
      {showClose && (
        <button
          type="button"
          onClick={onSkip}
          aria-label={tr('Đóng', 'Close', '关闭')}
          className="absolute -right-2 -top-2 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <div className="flex justify-center">
        <div className="animate-welcome-float relative">
          {noel ? (
            <img
              src={MASCOT_NOEL_SRC}
              width="640"
              height="640"
              decoding="async"
              alt={tr('Linh vật IGNISIA mừng Giáng sinh', 'The IGNISIA mascot dressed for Christmas', 'IGNISIA 圣诞吉祥物')}
              className="animate-welcome-in h-48 w-48 rounded-[2rem] object-cover shadow-lg shadow-pink-200 ring-4 ring-white sm:h-52 sm:w-52"
            />
          ) : (
            <img
              src={optimizeCloudinaryUrl(seasonLogo(CLUB_CONFIG.logo), 'f_auto,q_auto,w_320')}
              width="160"
              height="160"
              decoding="async"
              alt={tr('Logo IGNISIA PTNK', 'IGNISIA PTNK logo', 'IGNISIA PTNK 标志')}
              className="animate-welcome-in h-32 w-32 rounded-full object-cover shadow-md ring-4 ring-orange-100"
            />
          )}
          <Sparkles className="absolute -left-3 top-3 h-5 w-5 animate-pulse text-brand-soft" aria-hidden="true" />
          <Sparkles className="absolute -right-3 bottom-6 h-4 w-4 animate-pulse text-pink-400" aria-hidden="true" />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
        {tr('Chào chiến sĩ!', 'Hello, warrior!', '你好，战士！')}
      </h3>
      {name && (
        <p className="mx-auto mt-0.5 max-w-full truncate text-sm font-bold text-brand-deep" translate="no">
          {name}
        </p>
      )}
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {tr(
          'Chào mừng bạn đến với website của tổ chức chúng tôi. Chúng tôi rất vinh dự và thật sự cảm ơn đóng góp của bạn.',
          'Welcome to our organization’s website. We are truly honored, and sincerely thankful for your contribution.',
          '欢迎来到我们组织的网站。我们深感荣幸，并由衷感谢你的贡献。'
        )}
      </p>
      {noel && (
        <p className="mt-1.5 text-sm font-semibold text-pink-500">
          {tr(
            'Chúc bạn một mùa Giáng sinh ấm áp và bình an.',
            'Wishing you a warm and peaceful Christmas season.',
            '祝你圣诞节温暖平安。'
          )}
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        {tr(
          'Bạn có thể cung cấp thêm thông tin cho chúng mình biết những người hùng trước màn hình kia là ai không?',
          'Could you tell us a little more about who the heroes behind the screen are?',
          '可以告诉我们屏幕背后的英雄是谁吗？'
        )}
      </p>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-soft to-brand-deep px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
        >
          {tr('Cập nhật thông tin cá nhân', 'Update my profile', '完善个人信息')}
        </button>
        <button type="button" onClick={onSkip} className="rounded-full px-5 py-2 text-xs font-bold text-slate-500 hover:text-brand">
          {tr('Để sau, về trang web', 'Later, take me to the site', '稍后再说，返回网站')}
        </button>
      </div>
    </div>
  );
}