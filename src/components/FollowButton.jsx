import React from 'react';
import { Bell, BellRing, Check, UserPlus } from 'lucide-react';
import { useFollow } from '../lib/follow';
import { compactCount, useTr } from '../lib/tr';

/**
 * Nút "Theo dõi" dùng chung cho chiến dịch, câu lạc bộ và trang cá nhân.
 *  - Chiến dịch: theo dõi để nhận thông báo khi có cập nhật mới (chuông + thông báo đẩy nếu đã bật).
 *  - Chưa đăng nhập: bấm sẽ mở khung đăng nhập.
 *  - Chưa chạy SQL theo dõi: nút tự ẩn.
 */
export default function FollowButton({ type = 'campaign', id, className = '', showCount = true, compact = false }) {
  const tr = useTr();
  const { available, following, count, toggle } = useFollow(type, id);
  if (!available || id === undefined || id === null || id === '') return null;

  const label = following
    ? type === 'campaign'
      ? tr('Đang theo dõi', 'Following', '已关注')
      : tr('Đang theo dõi', 'Following', '已关注')
    : tr('Theo dõi', 'Follow', '关注');
  const title =
    type === 'campaign'
      ? following
        ? tr('Bỏ theo dõi: không nhận cập nhật chiến dịch này nữa', 'Unfollow: stop getting updates for this campaign', '取消关注：不再收到该项目的更新')
        : tr('Theo dõi để nhận cập nhật mới của chiến dịch này trong chuông thông báo', 'Follow to get this campaign’s updates in the bell', '关注后可在铃铛中收到该项目的新进展')
      : label;
  const Icon = type === 'campaign' ? (following ? BellRing : Bell) : following ? Check : UserPlus;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      aria-pressed={following}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full font-extrabold transition ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-2 text-xs'
      } ${following ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-orange-50 text-brand hover:bg-orange-100'} ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
      {showCount && typeof count === 'number' && count > 0 && (
        <span className="rounded-full bg-white/70 px-1.5 text-[10px] font-bold">{compactCount(count, tr)}</span>
      )}
    </button>
  );
}
