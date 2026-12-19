import React, { useMemo } from 'react';
import { relatedCampaigns } from '../lib/campaignCauses';
import { campaignFigures } from '../lib/campaignFacts';
import { isCampaignEnded } from '../lib/campaignState';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { formatDateIso, formatVnd } from '../lib/format';
import { useTr } from '../lib/tr';
import SafeImg from './SafeImg';

/** "Các chiến dịch khác" ở cuối trang chi tiết: đang mở trước, rồi cùng lĩnh vực. */
export default function RelatedCampaigns({ campaign, campaigns = [], onSelect, onSeeAll }) {
  const tr = useTr();
  const list = useMemo(
    () => relatedCampaigns(campaign, campaigns, { limit: 3, isEnded: isCampaignEnded }),
    [campaign, campaigns]
  );
  if (!onSelect || list.length === 0) return null;
  return (
    <section
      aria-labelledby="related-title"
      className="mt-10 border-t border-slate-200 pt-8"
      data-testid="related-campaigns"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="related-title" className="text-lg font-extrabold text-slate-900">
          {tr('Các chiến dịch khác', 'Other campaigns', '其他项目')}
        </h2>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="min-h-9 text-sm font-bold text-brand underline-offset-4 hover:underline"
          >
            {tr('Xem tất cả', 'See all', '查看全部')}
          </button>
        )}
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {list.map((c) => {
          const fig = campaignFigures(c);
          const ended = isCampaignEnded(c);
          const day = formatDateIso(c.eventDate, tr.lang);
          return (
            <li key={c.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(c)}
                className="group flex h-full w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-orange-200 sm:flex-col"
              >
                <SafeImg
                  src={optimizeCloudinaryUrl(c.image, 'f_auto,q_auto,w_500')}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-24 shrink-0 rounded-xl object-cover sm:aspect-[16/10] sm:h-auto sm:w-full"
                />
                <span className="min-w-0 flex-1">
                  <span className={`text-[11px] font-bold ${ended ? 'text-slate-600' : 'text-emerald-700'}`}>
                    {ended ? tr('Đã diễn ra', 'Completed', '已结束') : tr('Đang mở', 'Open', '进行中')}
                    {day ? ` · ${day}` : ''}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-brand">
                    {c.title}
                  </span>
                  {fig.mode !== 'pending' && (
                    <span className="mt-1 block text-xs text-slate-600">
                      {tr('Đã đạt', 'Raised', '已筹')} {formatVnd(fig.raised, tr.lang)}
                      {fig.mode === 'progress' ? ` (${fig.pct}%)` : ''}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
