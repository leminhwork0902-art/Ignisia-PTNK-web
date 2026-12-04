import React from 'react';
import { safeImageUrl } from '../lib/socialUtil';

/** Ảnh đại diện tròn. Không có ảnh thì hiện chữ cái đầu trên nền cam của site. */
export default function Avatar({ src, name = '', size = 36, className = '' }) {
  const url = safeImageUrl(src);
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const style = { width: size, height: size, minWidth: size };
  if (url) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        style={style}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.42)) }}
      className={`flex items-center justify-center rounded-full bg-[#FF6B2C] font-extrabold text-white ${className}`}
    >
      {letter}
    </span>
  );
}
