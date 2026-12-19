import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  ExternalLink,
  FileCheck2,
  HandHeart,
  Heart,
  Lock,
  MapPin,
  Megaphone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { campaignTransparency } from '../lib/campaignTransparency';
import { MERCH_WORKSHOP_CATEGORIES, hasAcceptanceReport, isCampaignEnded, isMerchOrWorkshopItem, isMerchSoldOut } from '../lib/campaignState';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { formatDateIso } from '../lib/format';
import { getWorkshopMerchStatus } from '../lib/workshopStatus';
import HeartButton from './HeartButton';
import FollowButton from './FollowButton';
import CampaignFigureBar from './CampaignFigureBar';
import SafeImg from './SafeImg';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';
import { hasMapPlace } from '../lib/mapPlaces';
import {
  CAMPAIGN_GENS,
  CAMPAIGN_TYPE_FILTERS,
  getGenMeta,
  inferCampaignGen,
  inferCampaignType,
  searchCampaigns,
} from '../lib/campaignFilter';
import { CAMPAIGN_CAUSES, campaignCauses, countCauses } from '../lib/campaignCauses';

export { MERCH_WORKSHOP_CATEGORIES, hasAcceptanceReport, isCampaignEnded, isMerchOrWorkshopItem, isMerchSoldOut };

export default function CampaignSection({
  clubConfig = CLUB_CONFIG,
  campaigns = [],
  transactions = [],
  onOpenDonate,
  onSelectCampaign,
  onOpenLogin,
  onOpenCreate,
  onEditCampaign,
  onDeleteCampaign,
  onOpenMap,
  initialCause = 'all',
}) {
  const tr = useTr();
  const { mode } = useEditAccess();
  const addMode = mode('campaign');
  const deleteMode = mode('campaign_delete');
  const showAdd = addMode !== 'hidden';
  const showDelete = deleteMode !== 'hidden';
  const addLocked = addMode === 'locked';
  const addLabel =
    addMode === 'propose'
      ? tr('Đề xuất hoạt động mới', 'Propose a new activity', '提议新活动')
      : tr('Tạo chiến dịch / Workshop / Ấn phẩm', 'Create campaign / workshop / merch', '创建项目 / 工作坊 / 周边');

  const [typeFilter, setTypeFilter] = useState('all');
  const [genFilter, setGenFilter] = useState('all');
  const [causeFilter, setCauseFilter] = useState(initialCause);
  const [statusFilter, setStatusFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(9);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setVisibleCount(9);
  }, [typeFilter, genFilter, causeFilter, statusFilter, query, sortBy]);

  const causeCounts = useMemo(() => countCauses(campaigns), [campaigns]);
  const causeOptions = CAMPAIGN_CAUSES.filter((c) => causeCounts[c.id] > 0);

  const typeCounts = useMemo(() => {
    const counts = { all: campaigns.length, charity: 0, workshop: 0, merch: 0, media_support: 0 };
    campaigns.forEach((c) => {
      const k = inferCampaignType(c);
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [campaigns]);

  const genCounts = useMemo(() => {
    const counts = { all: campaigns.length, gen4: 0, gen3: 0, gen2: 0, gen1: 0 };
    campaigns.forEach((c) => {
      const g = inferCampaignGen(c);
      counts[g] = (counts[g] || 0) + 1;
    });
    return counts;
  }, [campaigns]);

  const baseForStatus = useMemo(() => {
    return campaigns.filter((c) => {
      if (typeFilter !== 'all' && inferCampaignType(c) !== typeFilter) return false;
      if (genFilter !== 'all' && inferCampaignGen(c) !== genFilter) return false;
      if (causeFilter !== 'all' && !campaignCauses(c).includes(causeFilter)) return false;
      return true;
    });
  }, [campaigns, typeFilter, genFilter, causeFilter]);

  const statusCounts = useMemo(() => {
    const active = baseForStatus.filter((c) => !isCampaignEnded(c)).length;
    const completed = baseForStatus.filter((c) => isCampaignEnded(c)).length;
    const accepted = baseForStatus.filter((c) => hasAcceptanceReport(c)).length;
    return { all: baseForStatus.length, active, completed, accepted };
  }, [baseForStatus]);

  const rankedRows = useMemo(() => {
    const byStatus = baseForStatus.filter((c) => {
      const ended = isCampaignEnded(c);
      if (statusFilter === 'active' && ended) return false;
      if (statusFilter === 'completed' && !ended) return false;
      if (statusFilter === 'accepted' && !hasAcceptanceReport(c)) return false;
      return true;
    });
    return searchCampaigns(byStatus, { q: query, sort: sortBy });
  }, [baseForStatus, statusFilter, query, sortBy]);

  const filtered = useMemo(() => rankedRows.map((r) => r.item), [rankedRows]);
  const percentById = useMemo(() => {
    const m = new Map();
    rankedRows.forEach((r) => {
      if (r.percent != null) m.set(r.item.id, r.percent);
    });
    return m;
  }, [rankedRows]);

  const handleExportCode = () => {
    const codeStr = `export const INITIAL_CAMPAIGNS = ${JSON.stringify(campaigns, null, 2)};\n`;
    navigator.clipboard.writeText(codeStr);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const typeLabelOf = (kind) => {
    const found = CAMPAIGN_TYPE_FILTERS.find((t) => t.id === kind);
    return found ? tr(found.label.vi, found.label.en, found.label.zh) : kind;
  };

  return (
    <section id="chien-dich" className="bg-slate-50/60 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand">
              {tr('Hoạt động gây quỹ công khai · 4 nhiệm kỳ', 'Public fundraising activities · 4 generations', '公开公益筹款活动 · 四届历程')}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {tr('Chiến dịch, Workshop & Ấn phẩm IGNISIA PTNK', 'IGNISIA PTNK Campaigns, Workshops & Merch', 'IGNISIA PTNK 公益项目、工作坊与文创')}
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {tr(
                'Sắp xếp mới nhất lên đầu · Bấm vào từng thẻ để xem câu chuyện, bộ sưu tập ảnh, Booklet và bảng sao kê.',
                'Sorted newest first · Click any card for the story, photo gallery, Booklet, and financial breakdown.',
                '按最新时间排序 · 点击卡片查看故事、活动相册、手册与收支明细。'
              )}
            </p>
          </div>

          {showAdd && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenCreate}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs ${
                  addLocked
                    ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                    : 'bg-orange-700 text-white hover:bg-orange-800'
                }`}
              >
                {addLocked ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{addLabel}</span>
              </button>
              {addMode === 'direct' && campaigns.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCode}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title={tr('Sao chép mã nguồn để dán vào src/data/campaigns.js', 'Copy code to paste into src/data/campaigns.js', '复制代码以粘贴至 src/data/campaigns.js')}
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Code2 className="h-3.5 w-3.5 text-brand" />
                  )}
                  <span>
                    {copiedCode
                      ? tr('Đã chép campaigns.js', 'Copied campaigns.js', '已复制 campaigns.js')
                      : tr('Xuất code campaigns.js', 'Export campaigns.js', '导出 campaigns.js')}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bộ lọc 1: Loại hoạt động */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-4" role="tablist" aria-label={tr('Lọc theo loại hoạt động', 'Filter by activity type', '按活动类型筛选')}>
          {CAMPAIGN_TYPE_FILTERS.filter((t) => t.id === 'all' || (typeCounts[t.id] || 0) > 0).map((t) => {
            const active = typeFilter === t.id;
            const Icon =
              t.id === 'workshop'
                ? Sparkles
                : t.id === 'merch'
                  ? ShoppingBag
                  : t.id === 'media_support'
                    ? Megaphone
                    : Heart;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr(t.label.vi, t.label.en, t.label.zh)}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {typeCounts[t.id] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Lĩnh vực hỗ trợ: chỉ hiện lĩnh vực đang có chiến dịch */}
        {causeOptions.length > 0 && (
          <div
            role="group"
            aria-label={tr('Lọc theo lĩnh vực hỗ trợ', 'Filter by cause', '按支持领域筛选')}
            className="mt-3 flex flex-wrap items-center gap-1.5"
            data-testid="cause-filter"
          >
            {[{ id: 'all', label: { vi: 'Mọi lĩnh vực', en: 'All causes', zh: '全部领域' } }, ...causeOptions].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={causeFilter === c.id}
                onClick={() => setCauseFilter(c.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  causeFilter === c.id
                    ? 'bg-orange-100 text-brand'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'
                }`}
              >
                {tr(c.label.vi, c.label.en, c.label.zh)}
                {c.id === 'all' ? '' : ` (${causeCounts[c.id]})`}
              </button>
            ))}
          </div>
        )}

        {/* Bộ lọc 2: Nhiệm kỳ Gen 1.0 – Gen 4.0 & Trạng thái */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" aria-label={tr('Lọc theo nhiệm kỳ', 'Filter by generation', '按届别筛选')}>
            <button
              type="button"
              onClick={() => setGenFilter('all')}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                genFilter === 'all'
                  ? 'bg-orange-700 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'
              }`}
            >
              {tr('Tất cả Gen', 'All Gens', '全部届别')} ({genCounts.all})
            </button>
            {CAMPAIGN_GENS.map((g) => {
              const active = genFilter === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenFilter(g.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? `${g.badgeClass} ring-2 ${g.ringClass}`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${g.dotClass}`} aria-hidden="true" />
                  <span>{g.label}</span>
                  <span className="text-[10px] opacity-75">({genCounts[g.id] || 0})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `${tr('Tất cả', 'All', '全部')} (${statusCounts.all})` },
              { id: 'active', label: `${tr('Đang mở', 'Open', '进行中')} (${statusCounts.active})` },
              { id: 'completed', label: `${tr('Đã diễn ra', 'Completed', '已结束')} (${statusCounts.completed})` },
              ...(statusCounts.accepted > 0
                ? [{ id: 'accepted', label: `${tr('Đã nghiệm thu', 'Audited', '已验收')} (${statusCounts.accepted})` }]
                : []),
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === st.id
                    ? 'bg-orange-100 text-brand'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Thanh tìm kiếm & Sắp xếp */}
        <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="campaign-search-row">
          <label className="relative min-w-[12rem] flex-1 sm:max-w-sm">
            <span className="sr-only">{tr('Tìm chiến dịch', 'Search campaigns', '搜索项目')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Tìm theo tên, mã, địa điểm, Gen…', 'Search by name, code, place, Gen…', '按名称、编号、地点、届别搜索…')}
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
              data-testid="campaign-search"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
            {tr('Sắp xếp', 'Sort', '排序')}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              data-testid="campaign-sort"
            >
              <option value="default">{tr('Mới nhất trước', 'Newest first', '最新优先')}</option>
              <option value="ending">{tr('Sắp hết hạn', 'Ending soon', '即将截止')}</option>
              <option value="progress">{tr('Tiến độ cao nhất', 'Highest progress', '进度最高')}</option>
              <option value="raised">{tr('Đã quyên góp nhiều nhất', 'Most raised', '筹款最多')}</option>
            </select>
          </label>
          <span className="text-xs font-semibold text-slate-500" role="status">
            {tr(`${filtered.length} hoạt động`, filtered.length === 1 ? '1 activity' : `${filtered.length} activities`, `${filtered.length} 项活动`)}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand">
              <Heart className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              {tr('Không có hoạt động nào khớp bộ lọc hiện tại', 'No activities match the current filter', '没有符合当前筛选条件的活动')}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              {tr(
                'Thử chọn lại Tất cả Gen hoặc xóa từ khóa tìm kiếm. Bạn vẫn có thể ủng hộ trực tiếp vào Quỹ chung IGNISIA qua VietQR.',
                'Try switching back to All Gens or clearing the search box. You can still support the IGNISIA General Fund via VietQR.',
                '请尝试切换回全部届别或清除关键词。您仍可通过 VietQR 支持 IGNISIA 公共公益基金。'
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setGenFilter('all');
                  setStatusFilter('all');
                  setQuery('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {tr('Đặt lại bộ lọc', 'Reset filters', '重置筛选')}
              </button>
              <button
                type="button"
                onClick={() => onOpenDonate?.(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-800"
              >
                <Heart className="h-4 w-4 fill-white" />
                <span>{tr('Ủng hộ Quỹ chung IGNISIA', 'Support IGNISIA General Fund', '支持 IGNISIA 公共基金')}</span>
              </button>
              {showAdd && (
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className={`inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold ${
                    addLocked
                      ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                      : 'border-brand bg-orange-50 text-brand hover:bg-orange-100'
                  }`}
                >
                  {addLocked ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>
                    {addMode === 'propose'
                      ? tr('Đề xuất hoạt động mới', 'Propose a new activity', '提议新活动')
                      : tr('Thêm hoạt động mới', 'Add a new activity', '添加新活动')}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filtered.slice(0, visibleCount).map((camp) => {
                const kind = inferCampaignType(camp);
                const gen = getGenMeta(camp);
                const ended = isCampaignEnded(camp);
                const soldOut = isMerchSoldOut(camp);
                const accepted = hasAcceptanceReport(camp);
                // Huy hiệu "Đã có chứng từ" chỉ hiện khi có hóa đơn thật mà chưa có hồ sơ nghiệm thu (đã nghiệm thu thì có huy hiệu riêng).
                const hasProof = !accepted && campaignTransparency(camp, transactions).hasProof;
                const isMedia = kind === 'media_support';
                const isOpenReg = !ended && (kind === 'workshop' || kind === 'merch');
                // Nhãn trạng thái tự động của workshop / ấn phẩm: Early Bird, Regular, Hết vé, Pre-order.
                const ws = kind === 'workshop' || kind === 'merch' ? getWorkshopMerchStatus(camp) : null;
                const showWs = Boolean(ws) && (ws.code === 'sold_out' || (!ended && ws.code !== 'closed'));

                return (
                  <article
                    key={camp.id}
                    onClick={() => onSelectCampaign && onSelectCampaign(camp)}
                    className="group flex min-w-0 cursor-pointer flex-col"
                  >
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-[28px] bg-slate-100 shadow-sm ring-1 ring-slate-200/80 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">
                      <SafeImg
                        src={optimizeCloudinaryUrl(camp.image, 'f_auto,q_auto,w_800')}
                        alt={camp.imageDescription || camp.title}
                        width="400"
                        height="420"
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.02] motion-reduce:transform-none ${
                          ended ? 'grayscale-[20%]' : ''
                        }`}
                      />

                      <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5 pr-16">
                        <div className="relative h-10 w-10 shrink-0 rounded-full bg-white p-1 shadow-md">
                          <img
                            src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_160')}
                            alt={`Logo ${clubConfig.name}`}
                            width="40"
                            height="40"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full rounded-full object-cover"
                          />
                          <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 fill-emerald-500 text-white" />
                        </div>

                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold shadow-sm ${gen.badgeClass}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${gen.dotClass}`} aria-hidden="true" />
                          {gen.label}
                        </span>

                        {showWs ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold shadow-sm ${ws.badgeClass}`}
                            data-testid="ws-status"
                            data-status={ws.code}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${ws.dotClass}`} aria-hidden="true" />
                            {tr(ws.label.vi, ws.label.en, ws.label.zh)}
                          </span>
                        ) : kind === 'merch' ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold shadow-sm ${
                              soldOut ? 'bg-slate-900/85 text-slate-100' : 'bg-emerald-500/95 text-white'
                            }`}
                          >
                            {soldOut
                              ? tr('Hết hàng (Sold Out)', 'Sold Out', '已售罄')
                              : tr('Còn hàng · Đang mở đặt', 'In stock · Open', '现货 · 开放预订')}
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold shadow-sm ${
                              ended ? 'bg-slate-900/85 text-slate-100' : 'bg-emerald-500/95 text-white'
                            }`}
                          >
                            {ended ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                <span>{tr('Đã diễn ra', 'Completed', '已结束')}</span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-3 w-3" />
                                <span>
                                  {kind === 'workshop'
                                    ? tr('Đang mở đăng ký', 'Registration open', '开放报名')
                                    : tr('Đang gây quỹ', 'Fundraising', '筹款中')}
                                </span>
                              </>
                            )}
                          </span>
                        )}

                        {accepted && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-xs font-extrabold text-emerald-800 shadow-sm"
                            title={tr('Đã công bố hồ sơ nghiệm thu & sao kê', 'Published acceptance report & statement', '已公布验收报告与收支明细')}
                          >
                            <Award className="h-3 w-3 text-emerald-700" />
                            <span>{tr('Đã nghiệm thu', 'Audited', '已验收')}</span>
                          </span>
                        )}

                        {hasProof && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-xs font-extrabold text-emerald-800 shadow-sm"
                            title={tr('Đã công khai chứng từ chi tiêu của chiến dịch', 'Spending receipts have been published', '已公开该项目的支出凭证')}
                            data-testid="proof-badge"
                          >
                            <FileCheck2 className="h-3 w-3 text-emerald-700" />
                            <span>{tr('Đã có chứng từ', 'Receipts published', '已有凭证')}</span>
                          </span>
                        )}
                      </div>

                      {showAdd && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-3.5 top-3.5 flex items-center gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => onEditCampaign(camp)}
                            className={`rounded-full bg-white/95 p-2 shadow-md transition ${
                              addLocked ? 'text-slate-500' : 'text-slate-700 hover:bg-orange-50 hover:text-brand'
                            }`}
                            title={
                              addLocked
                                ? tr('Chỉ Ban điều hành được sửa', 'Only the Executive Board can edit', '仅执行委员会可编辑')
                                : addMode === 'propose'
                                  ? tr('Đề xuất chỉnh sửa', 'Propose an edit', '提议修改')
                                  : tr('Chỉnh sửa', 'Edit', '编辑')
                            }
                          >
                            {addLocked ? <Lock className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                          </button>
                          {showDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteCampaign(camp.id)}
                              className={`rounded-full bg-white/95 p-2 shadow-md transition ${
                                deleteMode === 'locked' ? 'text-slate-500' : 'text-slate-700 hover:bg-red-50 hover:text-red-600'
                              }`}
                              title={
                                deleteMode === 'locked'
                                  ? tr('Chỉ Ban điều hành được xóa', 'Only the Executive Board can delete', '仅执行委员会可删除')
                                  : tr('Xóa', 'Delete', '删除')
                              }
                            >
                              {deleteMode === 'locked' ? <Lock className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Thanh tiến độ & Nút CTA thông minh */}
                      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/82 px-4 py-3 text-white backdrop-blur-xs">
                        {isMedia ? (
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-amber-300">
                              {tr('Hỗ trợ truyền thông & Đối tác', 'Media Support & Partners', '媒体传播与合作支持')}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-200">
                              {tr('Hoạt động đồng hành truyền thông (không tính vào quỹ thiện nguyện)', 'Partner media campaign (separate from charity fund)', '合作媒体传播活动（不计入公益基金）')}
                            </p>
                          </div>
                        ) : (
                          <CampaignFigureBar camp={camp} ended={ended} />
                        )}

                        {isOpenReg ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (camp.registrationUrl) {
                                window.open(camp.registrationUrl, '_blank', 'noopener,noreferrer');
                              } else {
                                onSelectCampaign?.(camp);
                              }
                            }}
                            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-xs font-extrabold text-brand shadow-md transition hover:bg-orange-50"
                            title={kind === 'workshop' ? tr('Đăng ký tham gia', 'Register now', '立即报名') : tr('Đặt mua ngay', 'Order now', '立即预订')}
                          >
                            <span>{kind === 'workshop' ? tr('Đăng ký', 'Register', '报名') : tr('Đặt mua', 'Order', '预订')}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : ended || isMedia ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCampaign?.(camp);
                            }}
                            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25"
                            title={tr('Xem tổng kết & sao kê', 'View summary & statement', '查看总结与明细')}
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{tr('Tổng kết', 'Recap', '总结')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenDonate?.(camp);
                            }}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-md transition hover:scale-[1.02] motion-reduce:transform-none hover:bg-orange-50 active:scale-95"
                            title={tr(`Ủng hộ ${camp.title}`, `Donate to ${camp.title}`, `支持 ${camp.title}`)}
                            aria-label={tr(`Ủng hộ ${camp.title}`, `Donate to ${camp.title}`, `支持 ${camp.title}`)}
                          >
                            <HandHeart className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="px-1 pt-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-brand">
                        <span>{camp.category || typeLabelOf(kind)}</span>
                        {percentById.has(camp.id) && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700" data-testid="campaign-match">
                            {tr('Khớp', 'Match', '匹配')} {percentById.get(camp.id)}%
                          </span>
                        )}
                        {camp.code && (
                          <span className="rounded bg-orange-50 px-1.5 py-0.5 font-mono text-[10px]">
                            #{camp.code}
                          </span>
                        )}
                        {formatDateIso(camp.eventDate, tr.lang) && (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px]">
                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                            {formatDateIso(camp.eventDate, tr.lang)}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-snug text-slate-900 transition group-hover:text-brand">
                        {camp.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="h-3.5 w-3.5 text-brand" />
                          {Number(camp.supporters) > 0 ? (
                            <>
                              {camp.supporters} {tr('lượt ủng hộ', 'supporters', '位支持者')} •{' '}
                            </>
                          ) : null}
                          {accepted
                            ? tr('Đã nghiệm thu', 'Audited', '已验收')
                            : ended
                              ? tr('Đã tổng kết', 'Wrapped up', '已结项')
                              : tr(`Còn ${camp.daysLeft} ngày`, `${camp.daysLeft} days left`, `剩余 ${camp.daysLeft} 天`)}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                          <HeartButton type="campaign" id={camp.id} variant="chip" />
                          <FollowButton type="campaign" id={camp.id} compact showCount={false} />
                          {onOpenMap && hasMapPlace(camp, 'campaign') ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenMap({
                                  campaignId: camp.id,
                                  placeSlug: camp.placeSlug || '',
                                  address: camp.eventAddress || camp.location || camp.recipientAddress,
                                });
                              }}
                              title={tr('Xem vị trí trên Bản đồ thiện nguyện', 'View on Charity Map', '在公益地图上查看')}
                              className="inline-flex min-h-6 max-w-[11rem] items-center gap-1 truncate rounded-full px-1.5 py-0.5 underline-offset-2 hover:bg-orange-50 hover:underline"
                            >
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{camp.location || camp.eventAddress || camp.recipientAddress}</span>
                            </button>
                          ) : camp.location ? (
                            <span className="inline-flex max-w-[11rem] items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{camp.location}</span>
                            </span>
                          ) : null}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filtered.length > visibleCount && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 9)}
                  className="rounded-full border border-orange-200 bg-white px-6 py-2.5 text-xs font-bold text-brand shadow-2xs transition hover:bg-orange-50"
                >
                  {tr(
                    `Xem thêm (${filtered.length - visibleCount} mục nữa)`,
                    `Show more (${filtered.length - visibleCount} more)`,
                    `查看更多（还有 ${filtered.length - visibleCount} 项）`
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}