import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  HandHeart,
  Heart,
  Lock,
  LogIn,
  MapPin,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';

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
  const hasSummary = Boolean(pr.summary && pr.summary.trim());
  const hasThankYou = Boolean(
    (pr.thankYouLetterUrl && pr.thankYouLetterUrl.trim()) ||
      (pr.thankYouNote && pr.thankYouNote.trim())
  );
  const hasPhotos =
    Array.isArray(pr.acceptancePhotos) &&
    pr.acceptancePhotos.some((p) => p && p.url && p.url.trim());
  const hasMetrics =
    Array.isArray(pr.impactMetrics) &&
    pr.impactMetrics.some((m) => m && (m.label?.trim() || m.value?.trim()));
  return Boolean(pr.enabled || hasSummary || hasThankYou || hasPhotos || hasMetrics);
}

export default function CampaignSection({
  clubConfig = CLUB_CONFIG,
  campaigns,
  isAdmin,
  onOpenDonate,
  onSelectCampaign,
  onOpenLogin,
  onOpenCreate,
  onEditCampaign,
  onDeleteCampaign,
}) {
  const [sectionTab, setSectionTab] = useState('project');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [visibleCount, setVisibleCount] = useState(9);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setSelectedCat('Tất cả');
    setVisibleCount(9);
  }, [sectionTab]);

  useEffect(() => {
    setVisibleCount(9);
  }, [statusFilter, selectedCat]);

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

  const filtered = useMemo(() => {
    return tabItems.filter((c) => {
      const ended = isCampaignEnded(c);
      if (statusFilter === 'active' && ended) return false;
      if (statusFilter === 'completed' && !ended) return false;
      if (statusFilter === 'accepted' && !hasAcceptanceReport(c)) return false;
      if (selectedCat !== 'Tất cả' && c.category !== selectedCat) return false;
      return true;
    });
  }, [tabItems, statusFilter, selectedCat]);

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
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {sectionTab === 'merch_workshop'
                ? 'Ấn phẩm và workshop gây quỹ'
                : 'Các dự án thiện nguyện của IGNISIA PTNK'}
            </h2>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex items-center gap-1.5 rounded-md bg-ember px-4 py-2 text-xs font-bold text-white hover:bg-ember-hover"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo dự án / Workshop / Merch</span>
              </button>
              {campaigns.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCode}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="Sao chép mã nguồn để dán vào src/data/campaigns.js"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-moss-600" />
                  ) : (
                    <Code2 className="h-3.5 w-3.5 text-ember" />
                  )}
                  <span>{copiedCode ? 'Đã chép campaigns.js' : 'Xuất code campaigns.js'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div className="inline-flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setSectionTab('project')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-bold transition ${
                sectionTab === 'project'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-ember'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>Dự án gây quỹ ({projectCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('merch_workshop')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-bold transition ${
                sectionTab === 'merch_workshop'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-ember'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Ấn phẩm và workshop ({merchWorkshopCount})</span>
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
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === st.id
                    ? 'bg-ember text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-ember hover:text-ember'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {categories.length > 2 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`rounded-md px-3 py-1 text-[11px] font-bold transition ${
                  selectedCat === cat
                    ? 'bg-ember-100 text-ember'
                    : 'bg-white text-slate-500 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h3 className="text-base font-bold text-ink">
              {sectionTab === 'merch_workshop'
                ? 'Chưa có đợt ấn phẩm hoặc workshop nào trong mục này'
                : 'Chưa có dự án gây quỹ nào trong mục này'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-soft">
              Các hoạt động chính thức sẽ được Ban Điều Hành cập nhật tại đây. Trong lúc chờ, bạn
              vẫn có thể ủng hộ Quỹ chung IGNISIA qua VietQR.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenDonate(null)}
                className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-sm font-bold text-white hover:bg-ember-hover"
              >
                <Heart className="h-4 w-4" />
                <span>Ủng hộ Quỹ chung IGNISIA</span>
              </button>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="inline-flex items-center gap-2 rounded-md border border-ember bg-ember-50 px-5 py-2.5 text-sm font-bold text-ember hover:bg-ember-100"
                >
                  <Plus className="h-4 w-4" />
                  <span>Thêm hoạt động mới</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenLogin(true)}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:border-ember hover:text-ember"
                >
                  <LogIn className="h-4 w-4 text-wine-600" />
                  <span>Đăng nhập Ban Dev để thêm</span>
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
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200/80 transition duration-300">
                      <img
                        src={optimizeCloudinaryUrl(camp.image, 'f_auto,q_auto,w_800')}
                        alt={camp.title}
                        width="400"
                        height="420"
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover transition duration-500 ${
                          ended ? 'grayscale-[25%]' : ''
                        }`}
                      />
                      <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5 pr-16">
                        <div className="relative h-11 w-11 shrink-0 rounded-full bg-white p-1">
                          <img
                            src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_200')}
                            alt={`Logo ${clubConfig.name}`}
                            width="44"
                            height="44"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full rounded-full object-cover"
                          />
                          <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 h-4 w-4 fill-moss-500 text-white" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-[11px] font-bold ${
                            ended
                              ? 'bg-slate-900/85 text-slate-100'
                              : 'bg-moss-500/95 text-white'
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
                            className="inline-flex items-center gap-1 rounded-md border border-moss-200 bg-moss-50/95 px-2.5 py-1 text-[11px] font-bold text-moss-800"
                            title="Chiến dịch đã công bố Hồ sơ nghiệm thu & Thư cảm ơn"
                          >
                            <Award className="h-3 w-3 text-moss-600" />
                            <span>Đã nghiệm thu</span>
                          </span>
                        )}
                      </div>
                      {isAdmin && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-3.5 top-3.5 flex items-center gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => onEditCampaign(camp)}
                            className="rounded-full bg-white/95 p-2 text-slate-700 transition hover:bg-ember-50 hover:text-ember"
                            title="Chỉnh sửa"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCampaign(camp.id)}
                            className="rounded-full bg-white/95 p-2 text-slate-700 transition hover:bg-wine-50 hover:text-wine-600"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-lg bg-slate-900/80 px-4 py-3 text-white">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="truncate text-sm font-bold tracking-tight text-white">
                              {formatVND(camp.raised)}
                            </span>
                            <span className="shrink-0 font-bold text-white">{pct}%</span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                ended
                                  ? 'bg-moss-400'
                                  : 'bg-amber-300'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        {ended ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-slate-200"
                            title="Hoạt động đã diễn ra — Đã khóa chuyển khoản"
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
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ember transition hover:bg-ember-50"
                            title={`Ủng hộ ${camp.title}`}
                            aria-label={`Ủng hộ ${camp.title}`}
                          >
                            <HandHeart className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="px-1 pt-3.5">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-ember">
                        <span>{camp.category}</span>
                        {camp.code && (
                          <span className="rounded bg-ember-50 px-1.5 py-0.5 font-mono text-[10px]">
                            #{camp.code}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-slate-900 transition group-hover:text-ember">
                        {camp.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="h-3.5 w-3.5 text-ember" />
                          {camp.supporters || 0} lượt ủng hộ •{' '}
                          {accepted
                            ? 'Đã nghiệm thu'
                            : ended
                              ? 'Đã tổng kết'
                              : `Còn ${camp.daysLeft} ngày`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ember">
                          <MapPin className="h-3 w-3" />
                          {camp.location}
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
                  className="rounded-md border border-ember-200 bg-white px-6 py-2.5 text-xs font-bold text-ember transition hover:bg-ember-50"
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