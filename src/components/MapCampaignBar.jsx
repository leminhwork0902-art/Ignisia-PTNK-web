import React, { useMemo } from 'react';
import { CAMPAIGN_CAUSES, countCauses } from '../lib/campaignCauses';
import { hasAcceptanceReport, isCampaignEnded } from '../lib/campaignState';
import { companionCampaigns } from '../lib/companion';
import { useTr } from '../lib/tr';

/** Hàng thông tin trên bản đồ: số chiến dịch theo trạng thái, lọc điểm theo lĩnh vực, gợi ý chiến dịch đang nhận ủng hộ. */
export default function MapCampaignBar({ campaigns = [], cause, onCause, onSelectCampaign }) {
  const tr = useTr();
  const counts = useMemo(() => countCauses(campaigns), [campaigns]);
  const open = useMemo(() => companionCampaigns(campaigns).slice(0, 3), [campaigns]);
  if (campaigns.length === 0) return null;
  const ended = campaigns.filter(isCampaignEnded).length;
  const accepted = campaigns.filter(hasAcceptanceReport).length;
  const stats = [
    [campaigns.length - ended, tr('đang mở', 'open', '进行中')],
    [ended, tr('đã diễn ra', 'completed', '已结束')],
    [accepted, tr('đã nghiệm thu', 'audited', '已验收')],
  ];

  return (
    <div className="mt-3 space-y-3 border-t border-slate-100 pt-3" data-testid="map-campaign-bar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          {stats.map(([n, label]) => (
            <span key={label}>
              <b className="text-sm text-slate-900">{n}</b> {label}
            </span>
          ))}
        </p>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          {tr('Lĩnh vực', 'Cause', '领域')}
          <select
            value={cause}
            onChange={(e) => onCause(e.target.value)}
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 outline-none focus:border-brand"
            data-testid="map-cause"
          >
            <option value="ALL">{tr('Tất cả', 'All', '全部')}</option>
            {CAMPAIGN_CAUSES.filter((c) => counts[c.id] > 0).map((c) => (
              <option key={c.id} value={c.id}>
                {tr(c.label.vi, c.label.en, c.label.zh)} ({counts[c.id]})
              </option>
            ))}
          </select>
        </label>
      </div>
      {open.length > 0 && onSelectCampaign && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700">{tr('Đang nhận ủng hộ:', 'Open for donations:', '正在接受支持：')}</span>
          {open.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCampaign(c)}
              className="min-h-9 max-w-full truncate rounded-full border border-orange-200 bg-orange-50 px-3 text-xs font-bold text-brand hover:bg-orange-100"
            >
              {c.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
