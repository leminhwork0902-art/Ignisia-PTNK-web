import React, { useEffect } from 'react';
import AuthWelcomeStep from './AuthWelcomeStep';
import { goToPath } from '../lib/profileApi';

/** Lời chào dạng cửa sổ nổi, dùng cho người vừa đăng nhập bằng Google (không đi qua hộp thoại đăng nhập). */
export default function WelcomeOverlay({ user, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label="Chào mừng"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <AuthWelcomeStep
          user={user}
          showClose
          className="mt-0"
          onSkip={onClose}
          onEditProfile={() => {
            onClose();
            setTimeout(() => goToPath('/chinh-sua-ho-so'), 0);
          }}
        />
      </div>
    </div>
  );
}