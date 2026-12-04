import { useMemo } from 'react';
import { useLanguage } from './i18n';

/**
 * Chọn chữ theo ngôn ngữ đang bật (VI / EN / ZH).
 * Dùng cho các thành phần mới của bản v2.0:  tr('Bình luận', 'Comments', '评论')
 * Thiếu bản dịch thì lùi về EN rồi VI, không bao giờ để trống.
 */
export function pickLang(lang, vi, en, zh) {
  if (lang === 'en') return en ?? vi;
  if (lang === 'zh') return zh ?? en ?? vi;
  return vi;
}

export function useTr() {
  const { lang } = useLanguage();
  return useMemo(() => {
    const tr = (vi, en, zh) => pickLang(lang, vi, en, zh);
    tr.lang = lang;
    return tr;
  }, [lang]);
}

/** "vừa xong", "5 phút trước", "2 giờ trước"... theo ngôn ngữ đang bật. */
export function timeAgo(iso, tr) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const sec = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (sec < 45) return tr('vừa xong', 'just now', '刚刚');
  const min = Math.round(sec / 60);
  if (min < 60) return tr(`${min} phút trước`, `${min}m ago`, `${min} 分钟前`);
  const hr = Math.round(min / 60);
  if (hr < 24) return tr(`${hr} giờ trước`, `${hr}h ago`, `${hr} 小时前`);
  const day = Math.round(hr / 24);
  if (day < 30) return tr(`${day} ngày trước`, `${day}d ago`, `${day} 天前`);
  const loc = tr.lang === 'en' ? 'en-GB' : tr.lang === 'zh' ? 'zh-CN' : 'vi-VN';
  return new Date(then).toLocaleDateString(loc);
}

/** 1200 -> "1,2N" (VI), "1.2K" (EN), "1.2千" (ZH). Dưới 1000 giữ nguyên. */
export function compactCount(n, tr) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  const x = Math.round((v / 1000) * 10) / 10;
  if (tr.lang === 'vi') return `${String(x).replace('.', ',')} N`;
  if (tr.lang === 'zh') return `${x} 千`;
  return `${x}K`;
}

export function formatVnd(n) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(n) || 0);
}
