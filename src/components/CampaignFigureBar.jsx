import React from 'react';
import { campaignFigures } from '../lib/campaignFacts';
import { formatVnd, useTr } from '../lib/tr';

/**
 * Khối "số đã gây quỹ + thanh tiến độ" nằm đè trên ảnh thẻ chiến dịch.
 * Chưa có số liệu có nguồn thì chỉ ghi "Đang cập nhật số liệu", không vẽ thanh 0%.
 */
export default function CampaignFigureBar({ camp, ended = false, compact = false }) {
  const tr = useTr();
  const f = campaignFigures(camp);
  const amountClass = compact ? 'truncate font-extrabold' : 'truncate text-sm font-extrabold tracking-tight text-white sm:text-base';

  if (f.mode === 'pending') {
    return (
      <div className="min-w-0 flex-1" data-testid="figure-pending">
        <p className={compact ? 'text-xs font-bold' : 'text-sm font-bold text-white'}>
          {tr('Đang cập nhật số liệu', 'Figures coming soon', '数据更新中')}
        </p>
      </div>
    );
  }
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={amountClass}>{formatVnd(f.raised, tr.lang)}</span>
        {f.mode === 'progress' ? <span className="shrink-0 font-extrabold">{f.pct}%</span> : null}
      </div>
      {f.mode === 'progress' ? (
        <div
          className={`${compact ? 'mt-1.5 h-1' : 'mt-2 h-1.5'} w-full overflow-hidden rounded-full bg-white/30`}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={f.pct}
        >
          <div
            className={`h-full rounded-full ${ended ? 'bg-emerald-400' : 'bg-brand'}`}
            style={{ width: `${f.pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
