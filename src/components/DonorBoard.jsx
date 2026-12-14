import React, { useEffect, useMemo, useState } from 'react';
import { Crown, Heart } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { loadDonorBoard } from '../lib/donorBoard';
import { txMatchesCampaign } from '../lib/engagement';
import { formatVnd, useTr } from '../lib/tr';

const medal = ['bg-amber-100 text-amber-700', 'bg-slate-100 text-slate-600', 'bg-orange-100 text-orange-700'];

/**
 * Bảng vinh danh người ủng hộ. Không truyền `campaign` thì tính cho cả quỹ.
 * Tên luôn được che (Nguyễn V** A) trừ người tự bật "Công khai điểm" trong hồ sơ.
 */
export default function DonorBoard({ transactions = [], campaign = null, limit = 10, className = '' }) {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], loading: true });
  const sig = `${transactions.length}:${transactions[0]?.id || ''}:${campaign?.id || ''}:${limit}`;
  const match = useMemo(() => (campaign ? (tx) => tx.campaign === campaign.title || txMatchesCampaign(tx, campaign) : null), [campaign]);

  useEffect(() => {
    let alive = true;
    loadDonorBoard({
      rpc: isSupabaseConfigured && supabase ? (n, a) => supabase.rpc(n, a) : null,
      txs: transactions,
      campaignTitle: campaign?.title || '',
      match,
      limit,
    }).then((r) => {
      if (alive) setState({ rows: r.rows, loading: false });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return (
    <section
      aria-label={tr('Bảng vinh danh người ủng hộ', 'Donor board', '捐赠者榜单')}
      className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 ${className}`}
      data-testid="donor-board"
    >
      <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
        <Crown className="h-4 w-4 text-brand" aria-hidden="true" />
        {tr('Vinh danh người ủng hộ', 'Our supporters', '感谢捐赠者')}
      </h3>
      <p className="mt-1 text-xs text-slate-500">
        {tr(
          'Tên được rút gọn để bảo vệ quyền riêng tư; chỉ hiện đầy đủ khi chính bạn bật công khai ở hồ sơ.',
          'Names are shortened to protect privacy; shown in full only if the donor opts in on their profile.',
          '姓名已缩写以保护隐私；仅当本人在个人资料中开启公开时才显示全名。'
        )}
      </p>
      {state.loading ? (
        <p className="mt-4 text-sm text-slate-400">{tr('Đang tải…', 'Loading…', '加载中…')}</p>
      ) : state.rows.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">
          {tr('Chưa có khoản ủng hộ nào để vinh danh.', 'No donations to show yet.', '暂无可展示的捐赠。')}
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {state.rows.map((r) => (
            <li key={`${r.rank}-${r.name}`} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${medal[r.rank - 1] || 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>{r.rank}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-slate-900">{r.name}</span>
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Heart className="h-3 w-3 text-brand" aria-hidden="true" />
                  {r.gifts} {tr('lượt', r.gifts === 1 ? 'gift' : 'gifts', '次')}
                  {r.last ? ` · ${r.last}` : ''}
                </span>
              </span>
              <span className="shrink-0 text-sm font-extrabold tabular-nums text-brand">{formatVnd(r.total, tr.lang)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
