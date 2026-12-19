import React, { useMemo } from 'react';
import { isCampaignEnded, isMerchOrWorkshopItem } from '../lib/campaignState';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { buildEventList, filterEvents } from '../lib/eventList';
import { formatDateIso } from '../lib/format';
import { useTr } from '../lib/tr';
import SafeImg from './SafeImg';

/** Cuối Bảng tin: chiến dịch mới nhất và sự kiện gần nhất, để người đọc tin có chỗ đi tiếp. */
export default function FeedHighlights({
  campaigns = [],
  scheduleItems = [],
  todayIso,
  onOpenCampaign,
  onOpenSchedule,
  onNavigatePage,
  onSeeEvents,
}) {
  const tr = useTr();
  const newest = useMemo(() => campaigns.filter((c) => c && !isMerchOrWorkshopItem(c)).slice(0, 3), [campaigns]);
  const { events, upcoming } = useMemo(() => {
    const all = buildEventList({ scheduleItems, campaigns, todayIso });
    const next = filterEvents(all, { tab: 'upcoming' });
    return next.length
      ? { events: next.slice(0, 3), upcoming: true }
      : { events: filterEvents(all, { tab: 'past' }).slice(0, 3), upcoming: false };
  }, [scheduleItems, campaigns, todayIso]);
  if (newest.length === 0 && events.length === 0) return null;

  const card = 'min-w-0 rounded-3xl border border-slate-200 bg-white p-5';
  const all = 'min-h-9 shrink-0 text-xs font-bold text-brand underline-offset-4 hover:underline';
  const row = 'group flex min-h-14 w-full items-center gap-3 py-2.5 text-left';
  return (
    <div
      className="mx-auto grid max-w-7xl gap-5 px-4 pb-16 sm:px-6 md:grid-cols-2 lg:px-8"
      data-testid="feed-highlights"
    >
      {newest.length > 0 && (
        <section aria-labelledby="feed-camps" className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="feed-camps" className="text-base font-extrabold text-slate-900">
              {tr('Chiến dịch mới nhất', 'Latest campaigns', '最新项目')}
            </h2>
            <button type="button" className={all} onClick={() => onNavigatePage?.('campaigns')}>
              {tr('Xem tất cả', 'See all', '查看全部')}
            </button>
          </div>
          <ul className="mt-2 divide-y divide-slate-100">
            {newest.map((c) => (
              <li key={c.id}>
                <button type="button" className={row} onClick={() => onOpenCampaign?.(c)}>
                  <SafeImg
                    src={optimizeCloudinaryUrl(c.image, 'f_auto,q_auto,w_160')}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-brand">
                      {c.title}
                    </span>
                    <span className="block text-xs text-slate-600">
                      {isCampaignEnded(c) ? tr('Đã diễn ra', 'Completed', '已结束') : tr('Đang mở', 'Open', '进行中')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {events.length > 0 && (
        <section aria-labelledby="feed-events" className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="feed-events" className="text-base font-extrabold text-slate-900">
              {upcoming
                ? tr('Sự kiện gần nhất', 'Nearest events', '近期活动')
                : tr('Sự kiện vừa qua', 'Recent events', '刚结束的活动')}
            </h2>
            <button type="button" className={all} onClick={onSeeEvents}>
              {tr('Xem tất cả', 'See all', '查看全部')}
            </button>
          </div>
          <ul className="mt-2 divide-y divide-slate-100">
            {events.map((ev) => (
              <li key={ev.key}>
                <button
                  type="button"
                  className={row}
                  onClick={() => (ev.type === 'campaign' ? onOpenCampaign?.(ev.camp) : onOpenSchedule?.(ev.id))}
                >
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-brand">
                      {ev.title}
                    </span>
                    <span className="block text-xs text-slate-600">{formatDateIso(ev.date, tr.lang)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
