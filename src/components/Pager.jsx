import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageButtons } from '../lib/pager';
import { useTr } from '../lib/tr';

/** Phân trang đánh số. `info` là kết quả của paginate(). Chỉ có một trang thì không vẽ gì. */
export default function Pager({ info, onPage, label, testId = 'pager' }) {
  const tr = useTr();
  if (!info || info.pages <= 1) return null;
  const box = 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-bold transition';
  const idle =
    'border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700';
  return (
    <nav aria-label={label} className="mt-4 flex flex-wrap items-center justify-between gap-3" data-testid={testId}>
      <p className="text-xs text-slate-600" role="status">
        {tr(
          `Hiển thị ${info.from}–${info.to} trong ${info.total}`,
          `Showing ${info.from}–${info.to} of ${info.total}`,
          `显示第 ${info.from}–${info.to} 条，共 ${info.total} 条`
        )}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          className={`${box} ${idle}`}
          disabled={info.page === 1}
          onClick={() => onPage(info.page - 1)}
          aria-label={tr('Trang trước', 'Previous page', '上一页')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        {pageButtons(info.page, info.pages).map((n, i) =>
          n === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-slate-500" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === info.page ? 'page' : undefined}
              aria-label={tr(`Trang ${n}`, `Page ${n}`, `第 ${n} 页`)}
              className={`${box} ${n === info.page ? 'border-orange-700 bg-orange-700 text-white' : idle}`}
            >
              {n}
            </button>
          )
        )}
        <button
          type="button"
          className={`${box} ${idle}`}
          disabled={info.page === info.pages}
          onClick={() => onPage(info.page + 1)}
          aria-label={tr('Trang sau', 'Next page', '下一页')}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
