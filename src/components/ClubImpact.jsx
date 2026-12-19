import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { clubImpact, reportedCampaigns } from '../lib/clubImpact';
import { formatVnd } from '../lib/format';
import { useTr } from '../lib/tr';

/** Thành tựu và báo cáo của câu lạc bộ, đếm từ chiến dịch và sao kê đang công khai. */
export default function ClubImpact({ campaigns = [], stats, onSelectCampaign, onNavigatePage }) {
  const tr = useTr();
  const items = useMemo(() => clubImpact(campaigns, stats), [campaigns, stats]);
  const reports = useMemo(() => reportedCampaigns(campaigns), [campaigns]);
  if (items.length === 0) return null;
  const label = {
    campaigns: tr('hoạt động đã đăng', 'activities published', '项已发布活动'),
    done: tr('hoạt động đã diễn ra', 'activities completed', '项已完成活动'),
    gifts: tr('khoản thu trên sao kê', 'incoming transfers on the statement', '笔流水收入'),
    spent: tr('đã chi theo sao kê', 'spent, per the statement', '流水支出总额'),
  };
  return (
    <section aria-labelledby="club-impact-title" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6" data-testid="club-impact">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
        <h2 id="club-impact-title" className="text-xl font-extrabold text-slate-900">
          {tr('Đã làm được gì', 'What we have done', '我们做了什么')}
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {items.map((it) => (
            <div key={it.id} className="flex min-w-0 flex-col-reverse justify-end">
              <dt className="text-xs text-slate-600">{label[it.id]}</dt>
              <dd className="break-words text-xl font-extrabold tabular-nums text-slate-900">
                {it.id === 'spent' ? formatVnd(it.value, tr.lang) : it.value}
              </dd>
            </div>
          ))}
        </dl>
        {reports.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-extrabold text-slate-900">
              {tr('Báo cáo sau hoạt động', 'Reports after each activity', '活动后报告')}
            </h3>
            <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
              {reports.map((c) => (
                <li key={c.id} className="min-w-0 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectCampaign?.(c)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-bold text-slate-800 hover:text-brand"
                  >
                    <span className="min-w-0 truncate">{c.title}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <button
          type="button"
          onClick={() => onNavigatePage?.('statement')}
          className="mt-4 inline-flex min-h-9 items-center text-sm font-bold text-brand underline-offset-4 hover:underline"
        >
          {tr('Đối chiếu với sao kê', 'Check against the statement', '对照流水')}
        </button>
      </div>
    </section>
  );
}
