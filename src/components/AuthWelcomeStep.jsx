import React from 'react';
import { PartyPopper } from 'lucide-react';
import Avatar from './Avatar';
import { useTr } from '../lib/tr';

/** Màn chúc mừng sau khi đăng nhập thành công, mời cập nhật hồ sơ. */
export default function AuthWelcomeStep({ user, onEditProfile, onSkip }) {
  const tr = useTr();
  return (
    <div className="mt-6 text-center">
      <div className="flex justify-center">
        <span className="relative inline-flex">
          <Avatar src={user?.avatarUrl} name={user?.fullName} size={72} className="ring-4 ring-orange-100" />
          <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#FF6B2C] text-white shadow">
            <PartyPopper className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
      </div>
      <h3 className="mt-4 text-xl font-extrabold text-slate-900">
        {tr('Chúc mừng bạn đăng nhập thành công!', 'Congratulations, you are signed in!', '恭喜，登录成功！')}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {tr(
          'Cảm ơn chiến sĩ đã góp phần ngày một làm cho hệ thống thiện nguyện của chúng mình đủ đầy hơn!',
          'Thank you, warrior, for helping our charity system grow fuller every day!',
          '感谢你，战士，为让我们的公益体系一天天更加充实贡献力量！'
        )}
      </p>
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
          className="inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#FF9A5A] to-[#F2561D] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
        >
          {tr('Cập nhật thông tin cá nhân', 'Update my profile', '完善个人信息')}
        </button>
        <button type="button" onClick={onSkip} className="rounded-full px-5 py-2 text-xs font-bold text-slate-500 hover:text-[#FF6B2C]">
          {tr('Để sau, về trang web', 'Later, take me to the site', '稍后再说，返回网站')}
        </button>
      </div>
    </div>
  );
}
