import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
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
import {
  ArrowDownLeft,
  ArrowUpRight,
  Database,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { csvLabels, downloadCsv } from '../lib/csv';
import { foldText } from '../lib/searchText';
import { getTodayVn } from '../lib/time';

import { safeUrl } from '../lib/safeUrl';
const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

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
  const { t, lang } = useLanguage();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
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

  const campaigns = useMemo(
    () => ['Tất cả', ...new Set(transactions.map((item) => item.campaign).filter(Boolean))],
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = foldText(deferredQuery);
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (campaignFilter !== 'Tất cả' && tx.campaign !== campaignFilter) return false;
      if (!q) return true;
      return (
        foldText(tx.sender).includes(q) ||
        foldText(tx.note).includes(q) ||
        foldText(tx.id).includes(q) ||
        foldText(tx.campaign).includes(q)
      );
    });
  }, [transactions, deferredQuery, typeFilter, campaignFilter]);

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
    const L = csvLabels(lang);
    const headers = [L.id, L.time, L.typeFull, L.sender, L.noteFull, L.campaign, L.amount, L.receipt];
    const rows = filtered.map((tx) => [
      tx.id || '',
      tx.date || '',
      tx.type === 'IN' ? L.income : L.expense,
      tx.sender || '',
      tx.note || '',
      tx.campaign || '',
      Number(tx.amount) || 0,
      tx.receiptUrl || tx.receipt || tx.proof || '',
    ]);
    downloadCsv(`${L.file}-IGNISIA-PTNK-${getTodayVn()}.csv`, headers, rows);
  };

  const openReceiptPreview = (tx, receipt) => {
    setImgFailed(false);
    setPreviewTx({ ...tx, receipt });
  };

  return (
    <section id="sao-ke" className="border-y border-slate-200/80 bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              <span>{t('stmt.badge')}</span>
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {t('stmt.title')}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{t('stmt.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                isLive
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              <span>{isLive ? t('stmt.liveBadge') : t('stmt.emptyBadge')}</span>
            </span>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t('stmt.exportCsv')}</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{t('stmt.refresh')}</span>
            </button>
          </div>
        </div>

        {/* Biểu đồ */}
        {chartData.length > 0 && (
          <div className="mt-8 rounded-3xl border border-slate-200/80 bg-slate-50/50 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-800">{t('stmt.chartTitle')}</h3>
              {lastUpdated && (
                <span className="text-xs text-slate-500">
                  {t('stmt.updatedAt')} {lastUpdated}
                </span>
              )}
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis
                    tickFormatter={formatShortVND}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value) => formatVND(value)}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      fontSize: '13px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '13px' }} />
                  <Bar
                    dataKey="thu"
                    name={t('stmt.chartIn')}
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="chi"
                    name={t('stmt.chartOut')}
                    fill="#F43F5E"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Tìm kiếm & Lọc */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('stmt.searchPlaceholder')}
              placeholder={t('stmt.searchPlaceholder')}
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-800 outline-none transition focus:border-brand focus:bg-white"
            />
            {query && (
              <button
                aria-label="Đóng"
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-700"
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
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  typeFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {campaigns.length > 1 && (
              <select
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 outline-none focus:border-brand"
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
                className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3.5 py-2 text-xs font-bold text-brand transition hover:bg-orange-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t('stmt.reset')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Thanh tổng hợp nhanh theo bộ lọc */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">
              {t('stmt.summaryIn')} ({filteredStats.inCount})
            </span>
            <span className="text-sm font-extrabold tabular-nums text-emerald-700">
              +{formatVND(filteredStats.totalIn)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">
              {t('stmt.summaryOut')} ({filteredStats.outCount})
            </span>
            <span className="text-sm font-extrabold tabular-nums text-rose-600">
              -{formatVND(filteredStats.totalOut)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">
              {t('stmt.summaryDiff')} ({filtered.length})
            </span>
            <span className="text-sm font-extrabold tabular-nums text-brand">
              {formatVND(filteredStats.balance)}
            </span>
          </div>
        </div>

        {/* Bảng sao kê */}
        <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">{t('stmt.colTime')}</th>
                  <th className="px-4 py-3.5">{t('stmt.colSender')}</th>
                  <th className="px-4 py-3.5">{t('stmt.colNote')}</th>
                  <th className="px-4 py-3.5">{t('stmt.colCampaign')}</th>
                  <th className="px-4 py-3.5">{t('stmt.colReceipt')}</th>
                  <th className="px-4 py-3.5 text-right">{t('stmt.colAmount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                      {hasActiveFilter ? t('stmt.emptyFiltered') : t('stmt.emptyDefault')}
                    </td>
                  </tr>
                ) : (
                  filtered.slice(0, visibleCount).map((tx) => {
                    const isIn = tx.type === 'IN';
                    const receipt = tx.receiptUrl || tx.receipt || tx.proof || '';
                    return (
                      <tr key={tx.id} className="transition hover:bg-orange-50/30">
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-semibold text-slate-800">{tx.date}</div>
                          <div className="font-mono text-[11px] text-slate-500">{tx.id}</div>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-800">{tx.sender}</td>
                        <td className="max-w-xs px-4 py-3.5 text-slate-600">{tx.note}</td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-brand">
                            {tx.campaign}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          {receipt ? (
                            <button
                              type="button"
                              onClick={() => openReceiptPreview(tx, receipt)}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <FileCheck2 className="h-3.5 w-3.5" />
                              <span>{t('stmt.viewReceipt')}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-extrabold tabular-nums ${
                              isIn ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {isIn ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                            {isIn ? '+' : '-'}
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
            <div className="border-t border-slate-100 bg-slate-50/60 p-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 10)}
                className="rounded-full border border-orange-200 bg-white px-5 py-2 text-xs font-bold text-brand transition hover:bg-orange-50"
              >
                {t('stmt.loadMore')} ({filtered.length - visibleCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal xem chứng từ */}
      {previewTx && (
        <div
          onClick={() => setPreviewTx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  {t('stmt.receiptModalTitle')} • {previewTx.id}
                </h4>
                <p className="text-xs text-slate-500">
                  {previewTx.sender}: {formatVND(previewTx.amount)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={safeUrl(previewTx.receipt)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-brand hover:bg-orange-100"
                >
                  <span>{t('stmt.openNewTab')}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  aria-label="Đóng"
                  type="button"
                  onClick={() => setPreviewTx(null)}
                  className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-slate-50 p-5 text-center">
              {!imgFailed ? (
                <img
                  src={previewTx.receipt}
                  alt={`Chứng từ ${previewTx.id}`}
                  className="mx-auto max-h-[58vh] rounded-2xl border border-slate-200 bg-white object-contain"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="mx-auto flex max-w-sm flex-col items-center rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="rounded-2xl bg-orange-50 p-3 text-brand">
                    <FileText className="h-7 w-7" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    {t('stmt.receiptPdfTitle')}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {t('stmt.receiptPdfDesc')}
                  </p>
                  <a
                    href={safeUrl(previewTx.receipt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-hover"
                  >
                    <span>{t('stmt.openDrive')}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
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