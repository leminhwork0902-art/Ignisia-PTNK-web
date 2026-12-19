import React, { useMemo } from 'react';
import { CAMPAIGN_CAUSES, countCauses } from '../lib/campaignCauses';
import { useTr } from '../lib/tr';

/** Lối tắt theo lĩnh vực ở trang chủ: bấm là mở danh sách chiến dịch đã lọc sẵn. */
export default function CauseShortcuts({ campaigns = [], onPick }) {
  const tr = useTr();
  const counts = useMemo(() => countCauses(campaigns), [campaigns]);
  const list = CAMPAIGN_CAUSES.filter((c) => counts[c.id] > 0);
  if (list.length < 2) return null;
  return (
    <section aria-labelledby="cause-shortcuts-title" className="border-b border-slate-100 bg-white py-8" data-testid="cause-shortcuts">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="cause-shortcuts-title" className="text-xl font-extrabold text-slate-900 sm:text-2xl">
          {tr('Bạn quan tâm lĩnh vực nào?', 'Which cause matters to you?', '你关心哪个领域？')}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 transition hover:border-brand hover:text-brand"
            >
              {tr(c.label.vi, c.label.en, c.label.zh)}
              <span className="text-xs font-semibold text-slate-600">
                {tr(`${counts[c.id]} hoạt động`, `${counts[c.id]} ${counts[c.id] === 1 ? 'activity' : 'activities'}`, `${counts[c.id]} 项活动`)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
