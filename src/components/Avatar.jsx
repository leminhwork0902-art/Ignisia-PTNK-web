import React, { useEffect, useState } from 'react';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { safeImageUrl } from '../lib/socialUtil';

/**
 * Ảnh đại diện tròn. Không có ảnh (hoặc ảnh lỗi) thì hiện chữ cái đầu trên nền cam của site.
 * Có `onClick` thì bọc thành nút bấm (VD: mở trang cá nhân của người đăng).
 */
export default function Avatar({ src, name = '', size = 36, className = '', onClick, label = '' }) {
  const rawUrl = safeImageUrl(src);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [rawUrl]);

  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const style = { width: size, height: size, minWidth: size };
  const clickable = typeof onClick === 'function';
  // Khi bấm được, lề ngoài (mt-0.5...) chuyển sang nút bọc để ảnh không bị lệch hàng.
  const marginRe = /(?:^|\s)(-?m[trblxy]?-\S+)/g;
  const wrapperMargin = clickable ? (className.match(marginRe) || []).join('').trim() : '';
  const innerClass = clickable ? className.replace(marginRe, ' ').trim() : className;

  // Ảnh Cloudinary được cắt đúng cỡ (tối đa 512px, gấp đôi cho màn hình nét) để nhẹ hơn nhiều.
  const px = Math.min(512, Math.max(32, Math.round(size * 2)));
  const url = rawUrl ? optimizeCloudinaryUrl(rawUrl, `f_auto,q_auto,w_${px},h_${px},c_fill,g_face`) : '';

  const inner =
    url && !failed ? (
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        style={style}
        onError={() => setFailed(true)}
        className={`rounded-full object-cover ${innerClass}`}
      />
    ) : (
      <span
        aria-hidden="true"
        style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.42)) }}
        className={`flex items-center justify-center rounded-full bg-[#FF6B2C] font-extrabold text-white ${innerClass}`}
      >
        {letter}
      </span>
    );

  if (clickable) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label || undefined}
        title={label || undefined}
        className={`shrink-0 rounded-full outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#FF6B2C] ${wrapperMargin}`}
      >
        {inner}
      </button>
    );
  }
  return inner;
}