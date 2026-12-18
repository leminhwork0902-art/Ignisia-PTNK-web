import React, { useMemo, useState } from 'react';
import { ArrowUpRight, MapPin, Route } from 'lucide-react';
import { useJourney } from '../lib/orgsApp';
import { JOURNEY_METRICS, chartBars, journeyByMonth, monthLabel } from '../lib/orgsCore';
import { pickText } from '../lib/contentCore';
import { getGenMeta, inferCampaignGen } from '../lib/campaignFilter';
import { matchCanonicalPlace } from '../lib/mapPlaces';
import { getTodayVn } from '../lib/time';
import { formatVnd, useTr } from '../lib/tr';

const fmtNum = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0));

/**
 * "Hành trình" của câu lạc bộ: biểu đồ cột theo tháng. Cột có số ước lượng vẽ nét đứt và ghi "khoảng".
 * Dữ liệu lấy từ bảng journey_entries (có bản gốc trong mã), Ban Điều hành sửa được ở trang Quản lý nội dung.
 * Hỗ trợ nhảy thẳng sang Chiến dịch và Bản đồ từ từng mốc trong tháng.
 */
export default function JourneyChart({ campaigns = [], onSelectCampaign, onOpenMap } = {}) {
  const tr = useTr();
  const entries = useJourney();
  const [metric, setMetric] = useState('amount');
  const [picked, setPicked] = useState('');
  const data = useMemo(() => journeyByMonth(entries, { today: getTodayVn() }), [entries]);
  const bars = useMemo(() => chartBars(data.months, metric), [data, metric]);

  const campaignById = useMemo(() => {
    const map = new Map();
    (campaigns || []).forEach((c) => {
      if (c && c.id) map.set(String(c.id), c);
    });
    return map;
  }, [campaigns]);

  if (!bars.length) return null;

  const hasAny = bars.some((b) => b.value > 0);
  const active = bars.find((b) => b.month === picked) || [...bars].reverse().find((b) => b.count > 0) || bars[bars.length - 1];
  const metricLabel = {
    amount: tr('Số tiền', 'Amount', '金额'),
    meals: tr('Suất ăn', 'Meals', '餐数'),
    count: tr('Hoạt động', 'Activities', '活动数'),
  };
  const fmt = (b) => {
    const v = metric === 'amount' ? formatVnd(b.value, tr.lang) : fmtNum(b.value);
    return b.approx ? `${tr('khoảng', 'about', '约')} ${v}` : v;
  };

  const openCampaign = (it) => {
    if (!it.campaignId) return;
    const matched = campaignById.get(String(it.campaignId));
    if (matched && onSelectCampaign) {
      onSelectCampaign(matched);
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/chien-dich/${encodeURIComponent(it.campaignId)}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const openPlace = (slug) => {
    if (!slug) return;
    if (onOpenMap) {
      onOpenMap({ placeSlug: slug });
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/ban-do?place=${encodeURIComponent(slug)}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <section id="hanh-trinh" aria-labelledby="journey-title" className="scroll-mt-24" data-testid="journey-chart">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand">{tr('Hành trình', 'Our journey', '我们的历程')}</span>
          <h2 id="journey-title" className="mt-1 flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            <Route className="h-6 w-6 text-brand" aria-hidden="true" />
            {tr('Những gì IGNISIA đã làm theo từng tháng', 'What IGNISIA has done, month by month', 'IGNISIA 每个月做了什么')}
          </h2>
        </div>
        <div role="tablist" aria-label={tr('Chọn số liệu', 'Choose a metric', '选择指标')} className="inline-flex gap-1 rounded-full border border-slate-200 bg-white p-1">
          {JOURNEY_METRICS.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={metric === m}
              onClick={() => setMetric(m)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${metric === m ? 'bg-orange-700 text-white' : 'text-slate-600 hover:bg-orange-50'}`}
              data-testid={`journey-metric-${m}`}
            >
              {metricLabel[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-6">
        {!hasAny ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">
            {tr('Chưa có số liệu cho mục này. Các mốc hoạt động vẫn hiện ở danh sách bên dưới.', 'No figures for this metric yet. Milestones are still listed below.', '该指标暂无数据，下方仍列出各个里程碑。')}
          </p>
        ) : null}
        <div className="overflow-x-auto pb-2" tabIndex={0} aria-label={tr('Biểu đồ cột theo tháng, cuộn ngang để xem', 'Monthly bar chart, scroll sideways', '按月柱状图，可横向滚动')}>
          <div className="flex h-48 min-w-max items-end gap-1.5 border-b border-slate-200 px-1">
            {bars.map((b) => {
              const on = b.month === active.month;
              return (
                <button
                  key={b.month}
                  type="button"
                  onClick={() => setPicked(b.month)}
                  aria-pressed={on}
                  aria-label={`${b.label}: ${fmt(b)}`}
                  title={`${b.label}: ${fmt(b)}`}
                  className="group flex h-full w-7 flex-col items-center justify-end"
                  data-testid="journey-bar"
                  data-approx={b.approx ? 'true' : 'false'}
                >
                  {b.value > 0 && on ? <span className="mb-1 whitespace-nowrap text-[10px] font-extrabold text-brand">{b.approx ? tr('khoảng', 'about', '约') : ''}</span> : null}
                  <span
                    className={`w-full rounded-t-md transition ${
                      b.pct === 0
                        ? 'h-px bg-slate-200'
                        : b.approx
                          ? `border-2 border-dashed border-brand ${on ? 'bg-orange-200' : 'bg-orange-100 group-hover:bg-orange-200'}`
                          : on
                            ? 'bg-brand'
                            : 'bg-orange-300 group-hover:bg-brand'
                    }`}
                    style={b.pct ? { height: `${b.pct}%` } : undefined}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex min-w-max gap-1.5 px-1 pt-1.5" aria-hidden="true">
            {bars.map((b) => (
              <span key={b.month} className={`w-7 text-center text-[9px] font-semibold ${b.month === active.month ? 'text-brand' : 'text-slate-400'}`}>
                {b.label.split('/')[0]}
                {b.label.startsWith('01/') || b.month === bars[0].month ? <span className="block text-[8px] text-slate-400">’{b.label.split('/')[1]}</span> : null}
              </span>
            ))}
          </div>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-3 w-3 rounded-sm bg-brand" aria-hidden="true" />
            {tr('Số liệu đã xác nhận', 'Confirmed figure', '已确认数据')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-3 w-3 rounded-sm border-2 border-dashed border-brand bg-orange-100" aria-hidden="true" />
            {tr('Ước lượng (ghi “khoảng”)', 'Estimate (marked “about”)', '估算值（标注“约”）')}
          </span>
        </p>

        <div className="mt-4 rounded-2xl bg-orange-50/60 p-4" aria-live="polite" data-testid="journey-detail">
          <p className="text-sm font-extrabold text-slate-900">
            {tr('Tháng', 'Month', '月份')} {monthLabel(active.month)}
            {active.value > 0 ? <span className="ml-2 text-brand">{fmt(active)}</span> : null}
          </p>
          {active.items.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500">{tr('Tháng này chưa ghi nhận hoạt động.', 'No activity recorded this month.', '本月暂无记录。')}</p>
          ) : (
            <ul className="mt-2 space-y-2.5">
              {active.items.map((it) => {
                const gen = getGenMeta(inferCampaignGen(it));
                const canonical = matchCanonicalPlace(`${pickText(it.title, 'vi') || ''} ${pickText(it.note, 'vi') || ''}`, it.placeSlug || '');
                return (
                  <li key={it.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                    <div className="min-w-0 flex-1">
                      <span className={`mr-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${gen.badgeClass}`}>
                        {gen.label}
                      </span>
                      <b className="text-slate-900">{pickText(it.title, tr.lang)}</b>
                      <span className="text-slate-400"> · {it.happenedOn}{it.approx ? ` · ${tr('ước lượng', 'estimate', '估算')}` : ''}</span>
                      {it.note ? <span className="mt-0.5 block text-slate-600">{pickText(it.note, tr.lang)}</span> : null}
                      {it.amount > 0 || it.meals > 0 ? (
                        <span className="mt-0.5 block font-semibold text-brand">
                          {it.amount > 0 ? `${it.approx ? `${tr('khoảng', 'about', '约')} ` : ''}${formatVnd(it.amount, tr.lang)}` : ''}
                          {it.amount > 0 && it.meals > 0 ? ' · ' : ''}
                          {it.meals > 0 ? `${it.approx ? `${tr('khoảng', 'about', '约')} ` : ''}${fmtNum(it.meals)} ${tr('suất ăn', 'meals', '份餐')}` : ''}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {canonical ? (
                        <button
                          type="button"
                          onClick={() => openPlace(canonical.slug)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:border-brand hover:text-brand"
                        >
                          <MapPin className="h-3 w-3 text-brand" aria-hidden="true" />
                          {tr('Bản đồ', 'Map', '地图')}
                        </button>
                      ) : null}
                      {it.campaignId ? (
                        <button
                          type="button"
                          onClick={() => openCampaign(it)}
                          className="inline-flex items-center gap-1 rounded-full bg-orange-100/80 px-2.5 py-1 text-[11px] font-extrabold text-brand transition hover:bg-orange-200/80"
                        >
                          {tr('Xem chiến dịch', 'View campaign', '查看项目')}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}