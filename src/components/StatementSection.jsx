import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Download, ExternalLink, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

// Chỉ cho phép liên kết http(s) từ bảng tính, chặn javascript: và các giao thức lạ
const safeExternalUrl = (raw) => {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
};

const formatShortVND = (num) => {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}tr`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return num;
};

export default function StatementSection({
  transactions = [],
  isLive,
  loading,
  lastUpdated,
  externalSearch,
  onRefresh,
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [campaignFilter, setCampaignFilter] = useState('Tất cả');
  const [visibleCount, setVisibleCount] = useState(10);
  const [previewTx, setPreviewTx] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (typeof externalSearch === 'string' && externalSearch !== '') {
      setQuery(externalSearch);
    }
  }, [externalSearch]);

  useEffect(() => {
    setVisibleCount(10);
  }, [query, typeFilter, campaignFilter]);

  useEffect(() => {
    if (!previewTx) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewTx(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewTx]);

  const campaigns = useMemo(
    () => ['Tất cả', ...new Set(transactions.map((item) => item.campaign).filter(Boolean))],
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (campaignFilter !== 'Tất cả' && tx.campaign !== campaignFilter) return false;
      if (!q) return true;
      return (
        String(tx.sender || '').toLowerCase().includes(q) ||
        String(tx.note || '').toLowerCase().includes(q) ||
        String(tx.id || '').toLowerCase().includes(q) ||
        String(tx.campaign || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, query, typeFilter, campaignFilter]);

  const filteredStats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let inCount = 0;
    let outCount = 0;
    filtered.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'IN') {
        totalIn += amt;
        inCount += 1;
      } else {
        totalOut += amt;
        outCount += 1;
      }
    });
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
      inCount,
      outCount,
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    const map = {};
    transactions.forEach((tx) => {
      const dayKey = String(tx.date || '').slice(0, 10) || 'Khác';
      if (!map[dayKey]) {
        const parts = dayKey.split('-');
        const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dayKey;
        map[dayKey] = { key: dayKey, date: label, thu: 0, chi: 0 };
      }
      if (tx.type === 'IN') map[dayKey].thu += Number(tx.amount) || 0;
      else map[dayKey].chi += Number(tx.amount) || 0;
    });
    return Object.values(map)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-10);
  }, [transactions]);

  const hasActiveFilter =
    query.trim() !== '' || typeFilter !== 'ALL' || campaignFilter !== 'Tất cả';

  const handleResetFilters = () => {
    setQuery('');
    setTypeFilter('ALL');
    setCampaignFilter('Tất cả');
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Mã GD',
      'Thời gian',
      'Loại GD',
      'Người gửi / Đơn vị',
      'Nội dung giao dịch',
      'Chiến dịch',
      'Số tiền (VNĐ)',
      'Link chứng từ',
    ];
    const rows = filtered.map((tx) => [
      tx.id || '',
      tx.date || '',
      tx.type === 'IN' ? 'Thu vào' : 'Chi ra',
      tx.sender || '',
      tx.note || '',
      tx.campaign || '',
      Number(tx.amount) || 0,
      tx.receiptUrl || tx.receipt || tx.proof || '',
    ]);
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
        '\n'
      );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `Sao-ke-IGNISIA-PTNK-${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const openReceiptPreview = (tx, receipt) => {
    setImgFailed(false);
    setPreviewTx({ ...tx, receipt });
  };

  return (
    <section id="sao-ke" className="border-b border-line bg-paper py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t('stmt.title')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t('stmt.subtitle')}</p>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
              <span
                className={`inline-block h-2 w-2 rounded-full ${isLive ? 'bg-moss' : 'bg-slate-400'}`}
                aria-hidden="true"
              />
              <span className="font-semibold text-ink">
                {isLive ? t('stmt.liveBadge') : t('stmt.emptyBadge')}
              </span>
              {lastUpdated && (
                <span>
                  {t('stmt.updatedAt')} {lastUpdated}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ember hover:text-ember disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('stmt.exportCsv')}</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ember hover:text-ember disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t('stmt.refresh')}</span>
            </button>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="mt-8 border-t-2 border-ink pt-4">
            <h3 className="eyebrow">{t('stmt.chartTitle')}</h3>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="#E6E1D6" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#78716C' }} />
                  <YAxis
                    tickFormatter={formatShortVND}
                    tick={{ fontSize: 12, fill: '#78716C' }}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value) => formatVND(value)}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #E6E1D6',
                      fontSize: '13px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '13px' }} />
                  <Bar dataKey="thu" name={t('stmt.chartIn')} fill="#2F6B3B" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="chi" name={t('stmt.chartOut')} fill="#9B2C45" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('stmt.searchPlaceholder')}
              className="w-full rounded-md border border-line bg-white py-2.5 pl-9 pr-9 text-sm text-ink outline-none transition-colors duration-150 focus:border-ember"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-ink"
                aria-label="Xóa từ khóa"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: t('stmt.all') },
              { id: 'IN', label: t('stmt.in') },
              { id: 'OUT', label: t('stmt.out') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                  typeFilter === tab.id
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-ink-soft hover:border-slate-300 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {campaigns.length > 1 && (
              <select
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-ember"
              >
                {campaigns.map((c) => (
                  <option key={c} value={c}>
                    {t('stmt.campaignPrefix')} {c === 'Tất cả' ? t('stmt.all') : c}
                  </option>
                ))}
              </select>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-ember underline underline-offset-4 hover:text-ember-hover"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('stmt.reset')}</span>
              </button>
            )}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3">
          <div className="flex items-baseline justify-between bg-white px-4 py-3">
            <dt className="text-xs font-semibold text-ink-soft">
              {t('stmt.summaryIn')} ({filteredStats.inCount})
            </dt>
            <dd className="text-sm font-bold tabular-nums text-moss">
              +{formatVND(filteredStats.totalIn)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between bg-white px-4 py-3">
            <dt className="text-xs font-semibold text-ink-soft">
              {t('stmt.summaryOut')} ({filteredStats.outCount})
            </dt>
            <dd className="text-sm font-bold tabular-nums text-wine-600">
              −{formatVND(filteredStats.totalOut)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between bg-white px-4 py-3">
            <dt className="text-xs font-semibold text-ink-soft">
              {t('stmt.summaryDiff')} ({filtered.length})
            </dt>
            <dd className="text-sm font-bold tabular-nums text-ink">
              {formatVND(filteredStats.balance)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 overflow-hidden rounded-md border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-line bg-paper-deep text-xs font-semibold text-ink-soft">
                <tr>
                  <th className="px-4 py-3">{t('stmt.colTime')}</th>
                  <th className="px-4 py-3">{t('stmt.colSender')}</th>
                  <th className="px-4 py-3">{t('stmt.colNote')}</th>
                  <th className="px-4 py-3">{t('stmt.colCampaign')}</th>
                  <th className="px-4 py-3">{t('stmt.colReceipt')}</th>
                  <th className="px-4 py-3 text-right">{t('stmt.colAmount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-ink-soft">
                      {hasActiveFilter ? t('stmt.emptyFiltered') : t('stmt.emptyDefault')}
                    </td>
                  </tr>
                ) : (
                  filtered.slice(0, visibleCount).map((tx) => {
                    const isIn = tx.type === 'IN';
                    const receipt = safeExternalUrl(tx.receiptUrl || tx.receipt || tx.proof || '');
                    return (
                      <tr key={tx.id} className="transition-colors duration-150 hover:bg-paper">
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="font-medium tabular-nums text-ink">{tx.date}</div>
                          <div className="font-mono text-[11px] text-slate-400">{tx.id}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">{tx.sender}</td>
                        <td className="max-w-xs px-4 py-3 text-ink-soft">{tx.note}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-ink-soft">
                          {tx.campaign}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {receipt ? (
                            <button
                              type="button"
                              onClick={() => openReceiptPreview(tx, receipt)}
                              className="text-xs font-semibold text-moss underline underline-offset-4 hover:text-moss-700"
                            >
                              {t('stmt.viewReceipt')}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400" aria-label="Chưa có chứng từ">
                              –
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <span
                            className={`font-bold tabular-nums ${
                              isIn ? 'text-moss' : 'text-wine-600'
                            }`}
                          >
                            {isIn ? '+' : '−'}
                            {formatVND(tx.amount)}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > visibleCount && (
            <div className="border-t border-line bg-paper-deep p-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 10)}
                className="rounded-md border border-line bg-white px-5 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ember hover:text-ember"
              >
                {t('stmt.loadMore')} ({filtered.length - visibleCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {previewTx && (
        <div
          onClick={() => setPreviewTx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('stmt.receiptModalTitle')}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-lg border border-line bg-white shadow-pop"
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-ink">
                  {t('stmt.receiptModalTitle')}, mã {previewTx.id}
                </h4>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {previewTx.sender}: {formatVND(previewTx.amount)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={previewTx.receipt}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ember underline underline-offset-4 hover:text-ember-hover"
                >
                  <span>{t('stmt.openNewTab')}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewTx(null)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink"
                  aria-label="Đóng"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-paper p-5 text-center">
              {!imgFailed ? (
                <img
                  src={previewTx.receipt}
                  alt={`Chứng từ ${previewTx.id}`}
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-[58vh] rounded-md border border-line bg-white object-contain"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="mx-auto flex max-w-sm flex-col items-center rounded-md border border-line bg-white p-6">
                  <p className="text-sm font-bold text-ink">{t('stmt.receiptPdfTitle')}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {t('stmt.receiptPdfDesc')}
                  </p>
                  <a
                    href={previewTx.receipt}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-ember px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-ember-hover"
                  >
                    <span>{t('stmt.openDrive')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
