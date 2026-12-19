import React from 'react';
import { HeartHandshake } from 'lucide-react';
import { formatVnd } from '../lib/format';
import { useTr } from '../lib/tr';

/** Thẻ một trang đồng hành: người kêu gọi, lời nhắn, số tiền đã nhận theo mã. */
export default function CompanionCard({ item, campaignTitle, onOpen, onDonate, big = false }) {
  const tr = useTr();
  const name = item.name || tr('Người đồng hành', 'A supporter', '同行者');
  return (
    <article
      className={`flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white ${big ? 'p-5 sm:p-6' : 'p-4'}`}
      data-testid="companion-card"
    >
      <h4 translate="no" className={`break-words font-extrabold text-slate-900 ${big ? 'text-xl' : 'text-sm'}`}>
        {name}
      </h4>
      <p className="mt-0.5 break-words text-xs text-slate-600">
        {tr('kêu gọi cho', 'raising for', '为以下项目筹款：')} <b className="text-slate-800">{campaignTitle}</b>
      </p>
      <p
        translate="no"
        className={`mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 ${big ? '' : 'line-clamp-4'}`}
      >
        {item.message}
      </p>
      <div className="mt-auto pt-4">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-slate-700">
          <span>
            <b className="tabular-nums text-slate-900">{formatVnd(item.raised, tr.lang)}</b>
            {item.goal > 0 && (
              <>
                {' '}
                / <span className="tabular-nums">{formatVnd(item.goal, tr.lang)}</span>
              </>
            )}
          </span>
          <span className="text-xs text-slate-600">
            {tr(`${item.gifts} lượt ủng hộ`, `${item.gifts} ${item.gifts === 1 ? 'donation' : 'donations'}`, `${item.gifts} 笔捐赠`)}
          </span>
        </p>
        {item.pct !== null && (
          <div
            role="progressbar"
            aria-label={tr('Tiến độ', 'Progress', '进度')}
            aria-valuenow={item.pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${item.pct}%` }} />
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {onDonate && (
            <button
              type="button"
              onClick={() => onDonate(item)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-orange-700 px-4 text-sm font-bold text-white transition hover:bg-orange-800"
              data-testid="companion-donate"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              {tr('Ủng hộ qua trang này', 'Give through this page', '通过此页捐赠')}
            </button>
          )}
          {onOpen && (
            <button
              type="button"
              onClick={() => onOpen(item)}
              aria-label={tr(`Xem trang của ${name}`, `View ${name}'s page`, `查看 ${name} 的页面`)}
              className="inline-flex min-h-9 items-center rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand"
            >
              {tr('Xem trang', 'View page', '查看页面')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
