import React from 'react';
import { Heart } from 'lucide-react';
import { useHeart } from '../lib/engagement';
import { compactCount, useTr } from '../lib/tr';

/**
 * Nút thả tim dùng chung.
 *  variant="chip"  : tim nhỏ + số, đặt trong thẻ chiến dịch (bấm không mở thẻ)
 *  variant="pill"  : nút lớn có chữ, đặt ở thanh tương tác của bài
 *  variant="text"  : dòng chữ nhỏ kiểu "Thích" dưới bình luận
 */
export default function HeartButton({ type, id, variant = 'chip', className = '' }) {
  const tr = useTr();
  const { count, mine, toggle } = useHeart(type, id);

  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle();
  };
  const title = mine
    ? tr('Bỏ quan tâm', 'Remove heart', '取消关注')
    : tr('Thả tim để quan tâm', 'Heart to follow this', '点亮爱心表示关注');

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={mine}
        title={title}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
          mine ? 'bg-rose-50 text-rose-600' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
        } ${className}`}
      >
        <Heart className={`h-3.5 w-3.5 ${mine ? 'fill-rose-500' : ''}`} aria-hidden="true" />
        <span>{mine ? tr('Đã thả tim', 'Hearted', '已点赞') : tr('Thả tim', 'Heart', '点赞')}</span>
        {count > 0 && <span className="text-[11px] font-semibold opacity-80">{compactCount(count, tr)}</span>}
      </button>
    );
  }

  if (variant === 'text') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={mine}
        className={`inline-flex items-center gap-1 text-[11px] font-bold transition ${
          mine ? 'text-rose-600' : 'text-slate-500 hover:text-brand'
        } ${className}`}
      >
        <span>{mine ? tr('Đã thả tim', 'Hearted', '已点赞') : tr('Thả tim', 'Heart', '点赞')}</span>
        {count > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-rose-600">
            <Heart className="h-2.5 w-2.5 fill-rose-500" aria-hidden="true" />
            {compactCount(count, tr)}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={mine}
      title={title}
      aria-label={title}
      className={`mr-2 inline-flex min-h-6 min-w-6 items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold transition ${
        mine ? 'bg-rose-50 text-rose-600' : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
      } ${className}`}
    >
      <Heart className={`h-3.5 w-3.5 ${mine ? 'fill-rose-500' : ''}`} aria-hidden="true" />
      <span>{compactCount(count, tr)}</span>
    </button>
  );
}
