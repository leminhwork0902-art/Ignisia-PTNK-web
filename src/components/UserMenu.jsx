import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, HandHeart, LogOut, Pencil, Settings, UserRound } from 'lucide-react';
import Avatar from './Avatar';
import { useTr } from '../lib/tr';

/**
 * Nút tài khoản trên thanh điều hướng: giữ nguyên dáng nút cũ, bấm vào mở menu 5 mục
 * (Xem trang cá nhân, Chỉnh sửa thông tin cá nhân, Cài đặt tài khoản, Ủng hộ của tôi, Đăng xuất).
 */
export default function UserMenu({ currentUser, onNavigatePage, onLogout }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (page) => {
    setOpen(false);
    if (onNavigatePage) onNavigatePage(page);
  };

  const items = [
    { icon: UserRound, label: tr('Xem trang cá nhân', 'View profile', '查看个人主页'), onClick: () => go('profile') },
    { icon: Pencil, label: tr('Chỉnh sửa thông tin cá nhân', 'Edit profile', '编辑个人信息'), onClick: () => go('profileedit') },
    { icon: Settings, label: tr('Cài đặt tài khoản', 'Account settings', '账户设置'), onClick: () => go('account') },
    { icon: HandHeart, label: tr('Ủng hộ của tôi', 'My donations', '我的捐赠'), onClick: () => go('mysupport') },
    {
      icon: LogOut,
      label: tr('Đăng xuất', 'Sign out', '退出登录'),
      onClick: () => {
        setOpen(false);
        if (onLogout) onLogout();
      },
      danger: true,
    },
  ];

  if (!currentUser) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={currentUser.fullName}
        aria-label={currentUser.fullName}
        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-2.5 text-xs font-bold text-slate-800 hover:border-[#FF6B2C] lg:pr-3.5 xl:pr-2.5 2xl:pr-3.5"
      >
        <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size={24} />
        <span className="hidden max-w-[120px] truncate lg:inline xl:hidden 2xl:inline">{currentUser.fullName}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl"
        >
          {items.map((it, i) => {
            const Icon = it.icon;
            return (
              <button
                key={i}
                type="button"
                role="menuitem"
                onClick={it.onClick}
                className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-orange-50 ${
                  it.danger ? 'border-t border-slate-100 text-slate-600 hover:text-red-600' : 'text-slate-700 hover:text-[#FF6B2C]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{it.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
