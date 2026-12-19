import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Pager from './Pager';
import { filterDonations, sortDonations } from '../lib/donations';
import { formatVnd } from '../lib/format';
import { paginate } from '../lib/pager';
import { useTr } from '../lib/tr';

const PAGE_SIZE = 10;

/** Danh sách ủng hộ của một chiến dịch: tìm theo tên, nội dung, ngày hoặc số tiền, chia trang đánh số. */
export default function CampaignDonorList({ donations = [] }) {
  const tr = useTr();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('new');
  const found = useMemo(() => sortDonations(filterDonations(donations, query), sort), [donations, query, sort]);
  const info = paginate(found, page, PAGE_SIZE);

  return (
    <section aria-label={tr('Danh sách ủng hộ', 'Donations', '捐赠名单')} data-testid="donor-list">
      <h3 className="text-sm font-extrabold text-slate-900">
        {tr('Danh sách ủng hộ', 'Donations', '捐赠名单')} ({donations.length})
      </h3>
      {donations.length > 1 && (
        <div role="group" aria-label={tr('Sắp xếp', 'Sort', '排序')} className="mt-3 flex gap-2">
          {[
            ['new', tr('Mới nhất', 'Newest', '最新')],
            ['big', tr('Nhiều nhất', 'Largest', '金额最高')],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={sort === id}
              data-testid={`donor-sort-${id}`}
              onClick={() => {
                setSort(id);
                setPage(1);
              }}
              className={`min-h-9 rounded-full px-3.5 text-xs font-bold transition ${
                sort === id
                  ? 'bg-orange-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {donations.length > PAGE_SIZE && (
        <label className="relative mt-3 block">
          <span className="sr-only">{tr('Tìm trong danh sách ủng hộ', 'Search donations', '搜索捐赠名单')}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={tr('Tên, nội dung, ngày hoặc số tiền', 'Name, note, date or amount', '姓名、备注、日期或金额')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand"
            data-testid="donor-search"
          />
        </label>
      )}
      {found.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 p-6 text-center text-xs text-slate-600" data-testid="donor-empty">
          {tr(
            'Không có khoản ủng hộ nào khớp. Thử gõ ít chữ hơn.',
            'No donations match. Try fewer words.',
            '没有匹配的捐赠，请减少关键词再试。'
          )}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {info.rows.map((item, i) => (
            <li key={item.id || `row-${info.from + i}`} className="flex items-center justify-between gap-3 py-3 text-xs">
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{item.sender}</p>
                <p className="truncate text-[11px] text-slate-500">{item.note}</p>
                <p className="text-[10px] text-slate-500">{item.date}</p>
              </div>
              <span className="shrink-0 font-extrabold tabular-nums text-emerald-700">
                +{formatVnd(item.amount, tr.lang)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Pager
        info={info}
        onPage={setPage}
        label={tr('Trang danh sách ủng hộ', 'Donation pages', '捐赠名单分页')}
        testId="donor-pager"
      />
    </section>
  );
}
