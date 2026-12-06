import React from 'react';

/** Xanh đậm lấy từ logo Trường Phổ thông Năng khiếu. */
export const PTNK_BLUE = '#0C448C';
export const SCHOOL_LOGO = '/images/logo-ptnk.png';

/** Chữ PTNK màu xanh đậm. Dùng khi viết trực tiếp trong code giao diện. */
export function Ptnk({ children = 'PTNK', className = '' }) {
  return (
    <span className={className} style={{ color: PTNK_BLUE }}>
      {children}
    </span>
  );
}

const SIZES = {
  sm: { text: 'text-base', logo: 'h-4 w-4' },
  md: { text: 'text-lg', logo: 'h-5 w-5' },
  // Dùng riêng cho thanh trên cùng: nhỏ hơn một chút trên điện thoại để không tràn.
  nav: { text: 'text-base sm:text-lg', logo: 'h-4 w-4 sm:h-5 sm:w-5' },
  lg: { text: 'text-2xl', logo: 'h-7 w-7' },
  xl: { text: 'text-3xl sm:text-4xl', logo: 'h-9 w-9' },
};

/**
 * Tên thương hiệu: "Ignisia" cam, ".ptnk" xanh đậm, kèm logo trường ngay bên cạnh.
 * onDark: đặt trên nền tối thì bọc trong viên thuốc trắng để chữ xanh đậm vẫn đọc rõ.
 */
export default function BrandWordmark({ size = 'md', logo = true, onDark = false, className = '' }) {
  const s = SIZES[size] || SIZES.md;
  const inner = (
    <span className={`inline-flex items-center gap-1.5 font-extrabold leading-none tracking-tight ${s.text} ${className}`}>
      <span>
        <span className="text-[#FF6B2C]">Ignisia</span>
        <span style={{ color: PTNK_BLUE }}>.ptnk</span>
      </span>
      {logo && (
        <img
          src={SCHOOL_LOGO}
          alt="Logo Trường Phổ thông Năng khiếu"
          width="28"
          height="28"
          decoding="async"
          className={`${s.logo} shrink-0 object-contain`}
        />
      )}
    </span>
  );
  if (!onDark) return inner;
  return <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 shadow-sm">{inner}</span>;
}
