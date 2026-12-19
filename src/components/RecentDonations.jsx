import React, { useMemo } from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { daysAgo, recentDonations } from '../lib/donations';
import { formatDateIso, formatVnd } from '../lib/format';
import { useTr } from '../lib/tr';

/** Khối "Ủng hộ gần đây" ở trang chủ: lấy từ sao kê, luôn che tên. Chưa có khoản nào thì không hiện. */
export default function RecentDonations({ transactions = [], todayIso, onNavigatePage }) {
  const tr = useTr();
  const rows = useMemo(() => recentDonations(transactions, 6), [transactions]);
  if (rows.length === 0) return null;

  const when = (day) => {
    const n = daysAgo(day, todayIso);
    if (n === 0) return tr('Hôm nay', 'Today', '今天');
    if (n === 1) return tr('Hôm qua', 'Yesterday', '昨天');
    if (n !== null && n <= 30) return tr(`${n} ngày trước`, `${n} days ago`, `${n} 天前`);
    return formatDateIso(day, tr.lang);
  };

  return (
    <section
      aria-labelledby="recent-donations-title"
      className="border-b border-slate-100 bg-slate-50/60 py-10"
      data-testid="recent-donations"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="recent-donations-title" className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {tr('Ủng hộ gần đây', 'Recent donations', '最近的捐赠')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Lấy từ sao kê, tên người gửi được rút gọn.',
                'From the bank statement, with sender names shortened.',
                '数据来自银行流水，姓名已缩写。'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigatePage?.('statement')}
            className="inline-flex min-h-9 items-center gap-1 text-sm font-bold text-brand underline-offset-4 hover:underline"
          >
            {tr('Xem toàn bộ sao kê', 'View the full statement', '查看全部流水')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li
              key={r.key}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <b className="truncate text-slate-900">{r.name}</b>
                  <b className="shrink-0 tabular-nums text-emerald-700">+{formatVnd(r.amount, tr.lang)}</b>
                </span>
                <span className="mt-0.5 block truncate text-xs text-slate-600">
                  {when(r.day)}
                  {r.campaign ? ` · ${r.campaign}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
