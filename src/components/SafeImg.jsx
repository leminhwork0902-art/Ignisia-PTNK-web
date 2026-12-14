import React, { useEffect, useState } from 'react';

const DEFAULT_FALLBACK = '/images/logo-ignisia-320.jpg';

/**
 * Thẻ <img> có ảnh dự phòng: link ảnh chết (Facebook hết hạn, ảnh bị xóa) không để lại icon vỡ.
 * Khung ảnh do thẻ cha giữ tỉ lệ cố định, nên khi lỗi bố cục không nhảy; logo CLB hiện vừa khung trên nền cam nhạt.
 */
export default function SafeImg({
  src,
  alt = '',
  fallback = DEFAULT_FALLBACK,
  fallbackClassName = 'object-contain bg-orange-50 p-8',
  className = '',
  onError,
  ...rest
}) {
  const [failed, setFailed] = useState(0); // 0 = ảnh gốc, 1 = đang dùng ảnh dự phòng, 2 = cả hai đều lỗi
  useEffect(() => setFailed(0), [src]);

  const useFallback = !src || failed >= 1;
  const finalSrc = useFallback ? fallback : src;
  const finalClass = useFallback ? `${className} ${fallbackClassName}` : className;

  return (
    <img
      {...rest}
      src={finalSrc}
      alt={alt}
      className={finalClass}
      style={failed >= 2 ? { visibility: 'hidden', ...(rest.style || {}) } : rest.style}
      onError={(e) => {
        if (onError) onError(e);
        setFailed((n) => Math.min(2, n + 1));
      }}
    />
  );
}
