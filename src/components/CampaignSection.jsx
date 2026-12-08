import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  HandHeart,
  Heart,
  Lock,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { formatIsoDateVn } from '../lib/sortByTime';
import HeartButton from './HeartButton';
import FollowButton from './FollowButton';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';
import { hasMapPlace } from '../lib/mapPlaces';
import { searchCampaigns } from '../lib/campaignFilter';

const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

const MERCH_WORKSHOP_CATEGORIES = [
  'Ấn phẩm gây quỹ',
  'Workshop',
  'Merch & Workshop',
  'Ấn phẩm',
];

export function isMerchOrWorkshopItem(camp) {
  if (!camp) return false;
  if (camp.itemType === 'merch_workshop') return true;
  if (camp.itemType === 'project') return false;
  return MERCH_WORKSHOP_CATEGORIES.includes(camp.category);
}

export function isCampaignEnded(camp) {
  return (Number(camp?.daysLeft) || 0) <= 0;
}

export function hasAcceptanceReport(camp) {
  const pr = camp?.postReport;
  if (!pr || typeof pr !== 'object') return false;
  if (pr.enabled === false) return false;
  const tx = (v) => String(v ?? '').trim();
  const hasSummary = Boolean(tx(pr.summary));
  const hasThankYou = Boolean(tx(pr.thankYouLetterUrl) || tx(pr.thankYouNote));
  const hasPhotos =
    Array.isArray(pr.acceptancePhotos) &&
    pr.acceptancePhotos.some((p) => p && tx(p.url));
  const hasMetrics =
    Array.isArray(pr.impactMetrics) &&
    pr.impactMetrics.some((m) => m && (tx(m.label) || tx(m.value)));
  return Boolean(pr.enabled || hasSummary || hasThankYou || hasPhotos || hasMetrics);
}

export default function CampaignSection({
  clubConfig = CLUB_CONFIG,
  campaigns,
  onOpenDonate,
  onSelectCampaign,
  onOpenLogin,
  onOpenCreate,
  onEditCampaign,
  onDeleteCampaign,
  onOpenMap,
}) {
  const tr = useTr();
  const { mode } = useEditAccess();
  const addMode = mode('campaign');
  const deleteMode = mode('campaign_delete');
  const showAdd = addMode !== 'hidden';
  const showDelete = deleteMode !== 'hidden';
  const addLocked = addMode === 'locked';
  const addLabel = addMode === 'propose'
    ? tr('Đề xuất dự án / Workshop / Merch', 'Propose a project / workshop / merch', '提议项目 / 工作坊 / 周边')
    : tr('Tạo dự án / Workshop / Merch', 'Create a project / workshop / merch', '创建项目 / 工作坊 / 周边');
  const [sectionTab, setSectionTab] = useState('project');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [visibleCount, setVisibleCount] = useState(9);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setSelectedCat('Tất cả');
    setVisibleCount(9);
  }, [sectionTab]);

  useEffect(() => {
    setVisibleCount(9);
  }, [statusFilter, selectedCat, query, sortBy]);

  const tabItems = useMemo(() => {
    return campaigns.filter((c) =>
      sectionTab === 'merch_workshop' ? isMerchOrWorkshopItem(c) : !isMerchOrWorkshopItem(c)
    );
  }, [campaigns, sectionTab]);

  const projectCount = useMemo(
    () => campaigns.filter((c) => !isMerchOrWorkshopItem(c)).length,
    [campaigns]
  );

  const merchWorkshopCount = useMemo(
    () => campaigns.filter((c) => isMerchOrWorkshopItem(c)).length,
    [campaigns]
  );

  const statusCounts = useMemo(() => {
    const active = tabItems.filter((c) => !isCampaignEnded(c)).length;
    const completed = tabItems.filter((c) => isCampaignEnded(c)).length;
    const accepted = tabItems.filter((c) => hasAcceptanceReport(c)).length;
    return { all: tabItems.length, active, completed, accepted };
  }, [tabItems]);

  const categories = useMemo(
    () => ['Tất cả', ...new Set(tabItems.map((c) => c.category).filter(Boolean))],
    [tabItems]
  );

  const rankedRows = useMemo(() => {
    const byFilter = tabItems.filter((c) => {
      const ended = isCampaignEnded(c);
      if (statusFilter === 'active' && ended) return false;
      if (statusFilter === 'completed' && !ended) return false;
      if (statusFilter === 'accepted' && !hasAcceptanceReport(c)) return false;
      if (selectedCat !== 'Tất cả' && c.category !== selectedCat) return false;
      return true;
    });
    return searchCampaigns(byFilter, { q: query, sort: sortBy });
  }, [tabItems, statusFilter, selectedCat, query, sortBy]);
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

  return (
    <section id="chien-dich" className="bg-slate-50/60 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand">
              Hoạt động gây quỹ công khai
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {sectionTab === 'merch_workshop'
                ? 'Ấn phẩm & Workshop gây quỹ IGNISIA'
                : 'Các dự án thiện nguyện của IGNISIA PTNK'}
            </h2>
          </div>
          {showAdd && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenCreate}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs ${
                  addLocked
                    ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                    : 'bg-brand text-white hover:bg-brand-hover'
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
                  title="Sao chép mã nguồn để dán vào src/data/campaigns.js"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  ) : (
                    <Code2 className="h-3.5 w-3.5 text-brand" />
                  )}
                  <span>{copiedCode ? 'Đã chép campaigns.js' : 'Xuất code campaigns.js'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setSectionTab('project')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                sectionTab === 'project'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>Dự án gây quỹ ({projectCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('merch_workshop')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                sectionTab === 'merch_workshop'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Ấn phẩm &amp; Workshop ({merchWorkshopCount})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${statusCounts.all})` },
              {
                id: 'active',
                label: `${sectionTab === 'merch_workshop' ? 'Đang mở' : 'Đang gây quỹ'} (${statusCounts.active})`,
              },
              { id: 'completed', label: `Đã diễn ra (${statusCounts.completed})` },
              ...(statusCounts.accepted > 0
                ? [{ id: 'accepted', label: `Đã nghiệm thu (${statusCounts.accepted})` }]
                : []),
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === st.id
                    ? 'bg-brand text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="campaign-search-row">
          <label className="relative min-w-[12rem] flex-1 sm:max-w-sm">
            <span className="sr-only">{tr('Tìm chiến dịch', 'Search campaigns', '搜索项目')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Tìm theo tên, mã, địa điểm…', 'Search by name, code, place…', '按名称、编号、地点搜索…')}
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
              <option value="default">{tr('Mặc định', 'Default', '默认')}</option>
              <option value="ending">{tr('Sắp hết hạn', 'Ending soon', '即将截止')}</option>
              <option value="progress">{tr('Tiến độ cao nhất', 'Highest progress', '进度最高')}</option>
              <option value="raised">{tr('Đã quyên góp nhiều nhất', 'Most raised', '筹款最多')}</option>
            </select>
          </label>
          {query.trim() ? (
            <span className="text-xs text-slate-500" role="status">
              {tr(`${filtered.length} kết quả`, filtered.length === 1 ? '1 result' : `${filtered.length} results`, `${filtered.length} 个结果`)}
            </span>
          ) : null}
        </div>

        {categories.length > 2 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  selectedCat === cat
                    ? 'bg-orange-100 text-brand'
                    : 'bg-white text-slate-500 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand">
              {sectionTab === 'merch_workshop' ? (
                <ShoppingBag className="h-6 w-6" />
              ) : (
                <Heart className="h-6 w-6" />
              )}
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              {sectionTab === 'merch_workshop'
                ? 'Chưa có đợt Ấn phẩm hoặc Workshop nào trong mục này'
                : 'Chưa có dự án gây quỹ nào trong mục này'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              Toàn bộ hoạt động chính thức sẽ được Ban Điều Hành &amp; Ban Dev IGNISIA PTNK cập
              nhật tại đây. Bạn vẫn có thể ủng hộ trực tiếp vào Quỹ chung IGNISIA qua VietQR.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenDonate(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-hover"
              >
                <Heart className="h-4 w-4 fill-white" />
                <span>Ủng hộ Quỹ chung IGNISIA</span>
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
                const pct =
                  camp.goal > 0 ? Math.min(100, Math.round((camp.raised / camp.goal) * 100)) : 0;
                const ended = isCampaignEnded(camp);
                const accepted = hasAcceptanceReport(camp);
                return (
                  <article
                    key={camp.id}
                    onClick={() => onSelectCampaign && onSelectCampaign(camp)}
                    className="group flex cursor-pointer flex-col"
                  >
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-[28px] bg-slate-100 shadow-sm ring-1 ring-slate-200/80 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">
                      <img
                        src={optimizeCloudinaryUrl(camp.image, 'f_auto,q_auto,w_800')}
                        alt={camp.imageDescription || camp.title}
                        width="400"
                        height="420"
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                          ended ? 'grayscale-[25%]' : ''
                        }`}
                      />
                      <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5 pr-16">
                        <div className="relative h-11 w-11 shrink-0 rounded-full bg-white p-1 shadow-md">
                          <img
                            src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_200')}
                            alt={`Logo ${clubConfig.name}`}
                            width="44"
                            height="44"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full rounded-full object-cover"
                          />
                          <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 h-4 w-4 fill-emerald-500 text-white" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-sm ${
                            ended
                              ? 'bg-slate-900/85 text-slate-100'
                              : 'bg-emerald-500/95 text-white'
                          }`}
                        >
                          {ended ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Đã diễn ra</span>
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3" />
                              <span>
                                {sectionTab === 'merch_workshop' ? 'Đang mở' : 'Đang gây quỹ'}
                              </span>
                            </>
                          )}
                        </span>
                        {accepted && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800 shadow-sm"
                            title="Chiến dịch đã công bố Hồ sơ nghiệm thu & Thư cảm ơn"
                          >
                            <Award className="h-3 w-3 text-emerald-700" />
                            <span>Đã nghiệm thu</span>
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
                      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/80 px-4 py-3 text-white">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="truncate text-sm font-extrabold tracking-tight text-white">
                              {formatVND(camp.raised)}
                            </span>
                            <span className="shrink-0 font-extrabold text-white">{pct}%</span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                ended
                                  ? 'bg-emerald-400'
                                  : 'bg-gradient-to-r from-glow-300 via-brand to-rose-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        {ended ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-slate-200"
                            title="Hoạt động đã diễn ra, đã khóa chuyển khoản"
                          >
                            <Lock className="h-4 w-4" />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenDonate(camp);
                            }}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-md transition hover:scale-105 hover:bg-orange-50 active:scale-95"
                            title={`Ủng hộ ${camp.title}`}
                            aria-label={`Ủng hộ ${camp.title}`}
                          >
                            <HandHeart className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="px-1 pt-3.5">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-brand">
                        <span>{camp.category}</span>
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
                        {formatIsoDateVn(camp.eventDate) && (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px]">
                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                            {formatIsoDateVn(camp.eventDate)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-snug text-slate-900 transition group-hover:text-brand">
                        {camp.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="h-3.5 w-3.5 text-brand" />
                          {camp.supporters || 0} lượt ủng hộ •{' '}
                          {accepted
                            ? 'Đã nghiệm thu'
                            : ended
                              ? 'Đã tổng kết'
                              : `Còn ${camp.daysLeft} ngày`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                          <HeartButton type="campaign" id={camp.id} variant="chip" />
                          <FollowButton type="campaign" id={camp.id} compact showCount={false} />
                          {onOpenMap && hasMapPlace(camp, 'campaign') ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenMap({ campaignId: camp.id });
                              }}
                              title={tr('Xem trên bản đồ', 'View on the map', '在地图上查看')}
                              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 underline-offset-2 hover:bg-orange-50 hover:underline"
                            >
                              <MapPin className="h-3 w-3" />
                              {camp.location || camp.eventAddress || camp.recipientAddress}
                            </button>
                          ) : (
                            <>
                              <MapPin className="h-3 w-3" />
                              {camp.location}
                            </>
                          )}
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
                  Xem thêm ({filtered.length - visibleCount} mục nữa)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}