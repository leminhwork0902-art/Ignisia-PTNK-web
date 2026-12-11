import React, { useEffect, useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  HeartHandshake,
  Image as ImageIcon,
  Layers,
  Lock,
  MapPin,
  QrCode,
  Quote,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { csvLabels, downloadCsv } from '../lib/csv';
import { useLanguage } from '../lib/i18n';
import { safeUrl } from '../lib/safeUrl';
import CampaignEngagement from './CampaignEngagement';
import {
  CampaignPhotoSubmit,
  CampaignSharePanel,
  CampaignVolunteerPanel,
  campaignShareLink,
} from './CampaignExtras';
import { copyToClipboard } from '../lib/socialShare';

/** Chữ đã cắt khoảng trắng; số, null hay giá trị lạ đều không gây lỗi. */
const tx = (v) => String(v ?? '').trim();

const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);

const DONUT_COLORS = ['rgb(var(--brand))', '#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'];

function isLikelyImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const clean = url.trim().toLowerCase();
  if (clean.includes('res.cloudinary.com/') && clean.includes('/image/')) return true;
  if (clean.startsWith('/images/') || clean.startsWith('data:image/')) return true;
  return /\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(clean);
}

function resolveGenerationBadge(campaign) {
  if (!campaign) return '';
  if (tx(campaign.generation)) return tx(campaign.generation);
  const id = tx(campaign.id).toLowerCase();
  if (id.includes('2026') && !id.includes('goi-gon-yeu-thuong')) return 'Gen 4.0 • 2026–Nay';
  if (id.includes('goi-gon-yeu-thuong') || id.includes('2025')) return 'Gen 3.0 • 2025–2026';
  if (id.includes('2024')) return 'Gen 2.0 • 2024–2025';
  if (id.includes('2023') || id.includes('2022')) return 'Gen 1.0 • Khởi nguồn';
  return '';
}

export default function CampaignDetailModal({
  campaign,
  clubConfig = CLUB_CONFIG,
  transactions = [],
  currentUser = null,
  tier = 'guest',
  onClose,
  onOpenDonate,
  onOpenMap,
  onOpenLogin,
  onSubmitPhoto,
}) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState('story'); // 'story' | 'activities' | 'donors' | 'report'
  const [visibleDonors, setVisibleDonors] = useState(20);
  const [copiedShare, setCopiedShare] = useState(false);
  const [lightboxState, setLightboxState] = useState({
    open: false,
    photos: [],
    index: 0,
  });

  useEffect(() => {
    setActiveTab('story');
    setVisibleDonors(20);
    setLightboxState({ open: false, photos: [], index: 0 });
  }, [campaign?.id]);

  useEffect(() => {
    if (!lightboxState.open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxState({ open: false, photos: [], index: 0 });
      } else if (e.key === 'ArrowRight' && lightboxState.photos.length > 1) {
        setLightboxState((prev) => ({
          ...prev,
          index: (prev.index + 1) % prev.photos.length,
        }));
      } else if (e.key === 'ArrowLeft' && lightboxState.photos.length > 1) {
        setLightboxState((prev) => ({
          ...prev,
          index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState.open, lightboxState.photos.length]);

  const campaignTransactions = useMemo(() => {
    if (!campaign) return [];
    const campId = String(campaign.id || '').trim().toLowerCase();
    const code = String(campaign.code || '').trim().toLowerCase();
    const title = String(campaign.title || '').trim().toLowerCase();
    return transactions.filter((item) => {
      const txCampId = String(item.campaignId || item.campaign_id || '').trim().toLowerCase();
      const txCamp = String(item.campaign || '').toLowerCase();
      const txNote = String(item.note || '').toLowerCase();
      if (campId && txCampId && txCampId === campId) return true;
      if (code && (txCamp.includes(code) || txNote.includes(code))) return true;
      if (title && txCamp.includes(title)) return true;
      return false;
    });
  }, [campaign, transactions]);

  const donorTransactions = useMemo(
    () => campaignTransactions.filter((t) => t.type === 'IN'),
    [campaignTransactions]
  );

  const expenseTransactions = useMemo(
    () => campaignTransactions.filter((t) => t.type === 'OUT'),
    [campaignTransactions]
  );

  if (!campaign) return null;

  const isEnded = (Number(campaign.daysLeft) || 0) <= 0;
  const goalAmount = Number(campaign.goal) || 0;
  const raisedAmount = Number(campaign.raised) || 0;
  const isCompanionOnly = goalAmount <= 0 && raisedAmount <= 0;
  const pct = goalAmount > 0 ? Math.min(100, Math.round((raisedAmount / goalAmount) * 100)) : 0;
  const generationBadge = resolveGenerationBadge(campaign);

  const recipientOrg = campaign.recipientOrg || `Quỹ Thiện nguyện ${clubConfig.name}`;
  const contentBlocks = Array.isArray(campaign.contentBlocks) ? campaign.contentBlocks : [];
  const activities = Array.isArray(campaign.activities) ? campaign.activities : [];
  const expenseBreakdown = Array.isArray(campaign.expenseBreakdown)
    ? campaign.expenseBreakdown
    : [];

  // Thư viện ảnh hoạt động / ấn phẩm đính kèm trên chiến dịch
  const rawGallery = Array.isArray(campaign.gallery)
    ? campaign.gallery
    : Array.isArray(campaign.photos)
      ? campaign.photos
      : [];
  const galleryPhotos = rawGallery
    .map((item, idx) => {
      if (typeof item === 'string') {
        return tx(item)
          ? { url: tx(item), caption: `${campaign.title} • Ảnh #${idx + 1}` }
          : null;
      }
      if (item && tx(item.url)) {
        return {
          url: tx(item.url),
          caption: tx(item.caption) || `${campaign.title} • Ảnh #${idx + 1}`,
        };
      }
      return null;
    })
    .filter(Boolean);

  // Dữ liệu Báo cáo Tổng kết & Nghiệm thu (Chặng 3)
  const postReport =
    campaign.postReport && typeof campaign.postReport === 'object' ? campaign.postReport : null;
  const acceptancePhotos = Array.isArray(postReport?.acceptancePhotos)
    ? postReport.acceptancePhotos.filter((p) => p && tx(p.url))
    : [];
  const impactMetrics = Array.isArray(postReport?.impactMetrics)
    ? postReport.impactMetrics.filter((m) => m && (tx(m.label) || tx(m.value)))
    : [];
  const hasThankYouLetter = Boolean(
    (postReport && tx(postReport.thankYouLetterUrl)) || (postReport && tx(postReport.thankYouNote))
  );
  const hasAcceptanceReport = Boolean(
    postReport &&
      postReport.enabled !== false &&
      (postReport.enabled ||
        tx(postReport.summary) ||
        hasThankYouLetter ||
        acceptancePhotos.length > 0 ||
        impactMetrics.length > 0)
  );

  // Danh sách toàn bộ ảnh nghiệm thu + thư cảm ơn để mở Lightbox
  const allReportLightboxPhotos = [
    ...(postReport?.thankYouLetterUrl && isLikelyImageUrl(postReport.thankYouLetterUrl)
      ? [
          {
            url: tx(postReport.thankYouLetterUrl),
            caption: `Thư cảm ơn từ ${recipientOrg}`,
          },
        ]
      : []),
    ...acceptancePhotos.map((p, idx) => ({
      url: tx(p.url),
      caption: tx(p.caption) || `Hình ảnh nghiệm thu #${idx + 1}: ${campaign.title}`,
    })),
  ];

  const openReportLightbox = (targetUrl) => {
    if (allReportLightboxPhotos.length === 0) return;
    const foundIdx = allReportLightboxPhotos.findIndex((item) => item.url === tx(targetUrl));
    setLightboxState({
      open: true,
      photos: allReportLightboxPhotos,
      index: foundIdx >= 0 ? foundIdx : 0,
    });
  };

  const openGalleryLightbox = (startIndex = 0) => {
    if (galleryPhotos.length === 0) return;
    setLightboxState({
      open: true,
      photos: galleryPhotos,
      index: Math.max(0, Math.min(startIndex, galleryPhotos.length - 1)),
    });
  };

  const totalOutFromSheet = expenseTransactions.reduce(
    (sum, t) => sum + (Number(t.amount) || 0),
    0
  );
  const withReceiptAmount = expenseTransactions
    .filter((t) => Boolean(t.receiptUrl || t.receipt || t.proof))
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const withoutReceiptAmount = Math.max(0, totalOutFromSheet - withReceiptAmount);
  const disclosureChartData =
    totalOutFromSheet > 0
      ? [
          { name: 'Đã kê khai có chứng từ', value: withReceiptAmount, color: '#10B981' },
          { name: 'Đã kê khai chưa chứng từ', value: withoutReceiptAmount, color: '#F59E0B' },
        ]
      : [{ name: 'Chưa phát sinh khoản chi', value: 1, color: '#E2E8F0' }];
  const withReceiptPct =
    totalOutFromSheet > 0 ? Math.round((withReceiptAmount / totalOutFromSheet) * 100) : 0;
  const withoutReceiptPct = totalOutFromSheet > 0 ? 100 - withReceiptPct : 0;
  const totalBreakdownAmount = expenseBreakdown.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  // Chép liên kết thẳng tới trang chiến dịch này.
  const handleShareCampaign = async () => {
    const ok = await copyToClipboard(
      `${campaign.title}. Cùng IGNISIA PTNK (mã: ${campaign.code}): ${campaignShareLink(campaign)}`
    );
    if (!ok) return;
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleExportCampaignCSV = () => {
    const rowsToExport = campaignTransactions;
    if (!rowsToExport || rowsToExport.length === 0) return;
    const L = csvLabels(lang);
    const headers = [L.id, L.date, L.type, L.sender, L.note, L.amount];
    const rows = rowsToExport.map((item) => [
      item.id || '',
      item.date || '',
      item.type === 'IN' ? L.income : L.expense,
      item.sender || '',
      item.note || '',
      Number(item.amount) || 0,
    ]);
    downloadCsv(`${L.file}-${campaign.code || 'IGNISIA'}.csv`, headers, rows);
  };

  const storyParagraphs = String(campaign.storyContent || campaign.summary || '')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const bookletHref = tx(campaign.bookletUrl || campaign.catalogUrl);
  const socialPostHref = tx(campaign.socialUrl || campaign.postUrl);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
      <div className="sticky top-0 z-20 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại danh sách</span>
          </button>
          <div className="flex items-center gap-2">
            {generationBadge && (
              <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 md:inline-block">
                {generationBadge}
              </span>
            )}
            <span className="hidden rounded-full bg-orange-50 px-3 py-1 font-mono text-xs font-bold text-brand sm:inline-block">
              Mã CK: {campaign.code}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Đóng chi tiết"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="text-center">
          <h1 className="mx-auto max-w-3xl text-2xl font-extrabold leading-snug text-slate-900 sm:text-4xl">
            {campaign.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-extrabold shadow-2xs ${
                isEnded ? 'bg-slate-900 text-white' : 'bg-emerald-500 text-white'
              }`}
            >
              {isEnded ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isCompanionOnly ? 'Đã đồng hành' : 'Đã diễn ra'}</span>
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  <span>Đang mở</span>
                </>
              )}
            </span>
            {generationBadge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 font-extrabold text-brand shadow-2xs">
                <Layers className="h-3.5 w-3.5" />
                <span>{generationBadge}</span>
              </span>
            )}
            {hasAcceptanceReport && (
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 font-extrabold text-emerald-700 shadow-2xs transition hover:bg-emerald-100"
                title="Xem Hồ sơ nghiệm thu & Thư cảm ơn"
              >
                <Award className="h-3.5 w-3.5 text-emerald-700" />
                <span>Đã nghiệm thu</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-600 shadow-2xs">
              <Tag className="h-3.5 w-3.5 text-brand" />
              {campaign.category}
            </span>
            {(campaign.eventDate || campaign.dateLabel) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-600 shadow-2xs">
                <Calendar className="h-3.5 w-3.5 text-brand" />
                {campaign.dateLabel || campaign.eventDate}
              </span>
            )}
            {onOpenMap && (campaign.eventAddress || campaign.recipientAddress || campaign.location) ? (
              <button
                type="button"
                onClick={() => onOpenMap({ campaignId: campaign.id })}
                title="Xem trên bản đồ"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-600 shadow-2xs transition hover:border-orange-200 hover:text-brand"
              >
                <MapPin className="h-3.5 w-3.5 text-brand" />
                {campaign.location || campaign.eventAddress || campaign.recipientAddress}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-600 shadow-2xs">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                {campaign.location}
              </span>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-7 lg:grid-cols-12">
          {/* CỘT TRÁI */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <img
                src={optimizeCloudinaryUrl(campaign.image, 'f_auto,q_auto,w_1200')}
                alt={campaign.imageDescription || campaign.title}
                decoding="async"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            {/* Thư viện ảnh sự kiện / ấn phẩm nếu có */}
            {galleryPhotos.length > 0 && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    <ImageIcon className="h-4 w-4 text-brand" />
                    <span>Khoảnh khắc &amp; Ấn phẩm ({galleryPhotos.length})</span>
                  </span>
                  <span className="text-[11px] text-slate-500">Bấm vào ảnh để phóng to</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {galleryPhotos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => openGalleryLightbox(idx)}
                      className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus:outline-none"
                    >
                      <img
                        src={optimizeCloudinaryUrl(photo.url, 'f_auto,q_auto,w_500')}
                        alt={photo.caption}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-1.5 bottom-1.5 rounded-full bg-slate-900/75 p-1 text-white opacity-0 transition group-hover:opacity-100">
                        <ZoomIn className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Banner mời xem Hồ sơ nghiệm thu nếu đã có */}
            {hasAcceptanceReport && activeTab !== 'report' && (
              <div className="flex flex-col justify-between gap-3 rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                      Hồ sơ Tổng kết &amp; Nghiệm thu đã công bố
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Xem hình ảnh bàn giao thực địa, số liệu tác động và Thư cảm ơn từ{' '}
                      <strong>{recipientOrg}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="shrink-0 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  Xem hồ sơ nghiệm thu
                </button>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex flex-wrap gap-5 border-b border-slate-200/80 text-sm font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('story')}
                  className={`border-b-2 pb-3 transition ${
                    activeTab === 'story'
                      ? 'border-brand text-brand'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Câu chuyện
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('activities')}
                  className={`border-b-2 pb-3 transition ${
                    activeTab === 'activities'
                      ? 'border-brand text-brand'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Hoạt động ({activities.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('donors')}
                  className={`border-b-2 pb-3 transition ${
                    activeTab === 'donors'
                      ? 'border-brand text-brand'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Danh sách ủng hộ ({donorTransactions.length || campaign.supporters || 0})
                </button>
                {(hasAcceptanceReport || isEnded) && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('report')}
                    className={`inline-flex items-center gap-1.5 border-b-2 pb-3 transition ${
                      activeTab === 'report'
                        ? 'border-emerald-600 text-emerald-700'
                        : 'border-transparent text-slate-500 hover:text-emerald-700'
                    }`}
                  >
                    <Award className="h-4 w-4" />
                    <span>Hồ sơ nghiệm thu</span>
                    {hasAcceptanceReport && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        Mới
                      </span>
                    )}
                  </button>
                )}
              </div>

              {/* TAB 1: CÂU CHUYỆN */}
              {activeTab === 'story' && (
                <div className="mt-5 space-y-5">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {campaign.storyTitle || `Câu chuyện về ${campaign.title}`}
                  </h2>
                  {storyParagraphs.length > 0 ? (
                    <div className="space-y-3.5 text-sm leading-relaxed text-slate-600">
                      {storyParagraphs.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  ) : (
                    contentBlocks.length === 0 && (
                      <p className="text-sm leading-relaxed text-slate-500">
                        Hoạt động được khởi xướng bởi {clubConfig.fullName} nhằm kết nối sự chung tay
                        của thầy cô, học sinh và các nhà hảo tâm. Toàn bộ đóng góp được sao kê công
                        khai theo mã cú pháp{' '}
                        <strong className="font-mono text-brand">{campaign.code}</strong>.
                      </p>
                    )
                  )}

                  {(bookletHref || socialPostHref) && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {bookletHref && (
                        <a
                          href={safeUrl(bookletHref)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand transition hover:bg-orange-100"
                        >
                          <BookOpen className="h-4 w-4" />
                          <span>Xem Booklet &amp; Danh mục ấn phẩm</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {socialPostHref && (
                        <a
                          href={safeUrl(socialPostHref)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-700 transition hover:border-brand hover:text-brand"
                        >
                          <span>Bài đăng chính thức của CLB</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {contentBlocks.length > 0 && (
                    <div className="space-y-5 pt-1">
                      {contentBlocks.map((block) => {
                        if (block.type === 'heading' && block.text) {
                          return (
                            <h3
                              key={block.id}
                              className="border-l-4 border-brand pl-3 text-base font-extrabold text-slate-900"
                            >
                              {block.text}
                            </h3>
                          );
                        }
                        if (block.type === 'paragraph' && (block.title || block.text)) {
                          return (
                            <div key={block.id} className="space-y-1.5">
                              {block.title && (
                                <h4 className="text-sm font-extrabold text-slate-800">
                                  {block.title}
                                </h4>
                              )}
                              {block.text && (
                                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                                  {block.text}
                                </p>
                              )}
                            </div>
                          );
                        }
                        if (block.type === 'image' && block.url) {
                          return (
                            <figure
                              key={block.id}
                              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50"
                            >
                              <img
                                src={optimizeCloudinaryUrl(block.url, 'f_auto,q_auto,w_1000')}
                                alt={block.caption || campaign.title}
                                loading="lazy"
                                decoding="async"
                                className="max-h-96 w-full object-cover"
                              />
                              {block.caption && (
                                <figcaption className="px-4 py-2.5 text-center text-xs text-slate-500">
                                  {block.caption}
                                </figcaption>
                              )}
                            </figure>
                          );
                        }
                        if (block.type === 'checklist' && Array.isArray(block.items)) {
                          const cleanItems = block.items.filter((i) => tx(i));
                          if (cleanItems.length === 0) return null;
                          return (
                            <div
                              key={block.id}
                              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5"
                            >
                              {block.title && (
                                <h4 className="mb-3 text-sm font-extrabold text-slate-900">
                                  {block.title}
                                </h4>
                              )}
                              <ul className="space-y-2 text-xs text-slate-700 sm:text-sm">
                                {cleanItems.map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-2.5">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        }
                        if (block.type === 'timeline' && Array.isArray(block.rows)) {
                          const cleanRows = block.rows.filter((r) => r.time || r.activity);
                          if (cleanRows.length === 0) return null;
                          return (
                            <div
                              key={block.id}
                              className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
                            >
                              {block.title && (
                                <h4 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                                  <Calendar className="h-4 w-4 text-brand" />
                                  <span>{block.title}</span>
                                </h4>
                              )}
                              <div className="space-y-2.5">
                                {cleanRows.map((row, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-start gap-3 border-l-2 border-orange-200 pl-3 text-xs"
                                  >
                                    <span className="shrink-0 rounded bg-orange-50 px-2 py-0.5 font-bold text-brand">
                                      {row.time}
                                    </span>
                                    <span className="text-slate-700">{row.activity}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        if (block.type === 'budget' && Array.isArray(block.rows)) {
                          const cleanRows = block.rows.filter((r) => r.item || r.amount);
                          if (cleanRows.length === 0) return null;
                          return (
                            <div
                              key={block.id}
                              className="overflow-hidden rounded-2xl border border-slate-200/80"
                            >
                              {block.title && (
                                <div className="bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-800">
                                  {block.title}
                                </div>
                              )}
                              <div className="divide-y divide-slate-100 text-xs">
                                {cleanRows.map((row, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                                  >
                                    <span className="text-slate-700">{row.item}</span>
                                    <span className="font-extrabold text-brand">{row.amount}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: HOẠT ĐỘNG */}
              {activeTab === 'activities' && (
                <div className="mt-5">
                  {activities.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 p-8 text-center text-xs text-slate-500">
                      Các mốc hoạt động thực địa và cập nhật triển khai sẽ được Ban Điều Hành cập
                      nhật liên tục tại đây.
                    </div>
                  ) : (
                    <div className="relative space-y-5 border-l-2 border-orange-200 pl-5">
                      {activities.map((act, idx) => (
                        <div key={idx} className="relative">
                          <span className="absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-brand shadow-xs" />
                          <div className="flex flex-wrap items-center gap-2">
                            {act.date && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                                <Calendar className="h-3 w-3" />
                                {act.date}
                              </span>
                            )}
                            <span className="text-xs font-extrabold text-slate-900">
                              {act.title}
                            </span>
                          </div>
                          {act.desc && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                              {act.desc}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: DANH SÁCH ỦNG HỘ */}
              {activeTab === 'donors' && (
                <div className="mt-5">
                  {donorTransactions.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 p-8 text-center">
                      <p className="text-xs text-slate-500">
                        {isCompanionOnly
                          ? 'Đây là hoạt động đồng hành truyền thông / kết nối cộng đồng của IGNISIA PTNK, không mở cổng quyên góp tiền mặt.'
                          : isEnded
                            ? `Hoạt động đã tổng kết. Không ghi nhận giao dịch mới chứa mã ${campaign.code} trên bảng sao kê tự động.`
                            : `Chưa ghi nhận giao dịch chuyển khoản chứa mã ${campaign.code} trên bảng sao kê tự động. Hãy là người đầu tiên đồng hành cùng hoạt động!`}
                      </p>
                      {!isEnded && !isCompanionOnly && (
                        <button
                          type="button"
                          onClick={() => onOpenDonate(campaign)}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-hover"
                        >
                          <HeartHandshake className="h-3.5 w-3.5" />
                          Ủng hộ ngay
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-slate-100">
                        {donorTransactions.slice(0, visibleDonors).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 py-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-slate-900">{item.sender}</p>
                              <p className="truncate text-[11px] text-slate-500">{item.note}</p>
                              <p className="text-[10px] text-slate-500">{item.date}</p>
                            </div>
                            <span className="shrink-0 font-extrabold text-emerald-700">
                              +{formatVND(item.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                      {donorTransactions.length > visibleDonors && (
                        <div className="mt-4 text-center">
                          <button
                            type="button"
                            onClick={() => setVisibleDonors((v) => v + 20)}
                            className="rounded-full border border-orange-200 bg-orange-50/70 px-4 py-1.5 text-xs font-bold text-brand hover:bg-orange-100"
                          >
                            Xem thêm ({donorTransactions.length - visibleDonors} lượt ủng hộ nữa)
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: HỒ SƠ NGHIỆM THU & THƯ CẢM ƠN (CHẶNG 3) */}
              {activeTab === 'report' && (
                <div className="mt-5 space-y-6">
                  {!hasAcceptanceReport ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                      <Award className="mx-auto h-9 w-9 text-slate-300" />
                      <h3 className="mt-2.5 text-sm font-extrabold text-slate-800">
                        Hồ sơ nghiệm thu đang được hoàn thiện
                      </h3>
                      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                        Ban Điều Hành &amp; Ban Đối Ngoại {clubConfig.name} đang tổng hợp hình ảnh
                        bàn giao thực địa, chứng từ giải ngân và Thư cảm ơn từ đơn vị tiếp nhận.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Thẻ xác nhận nghiệm thu tổng thể */}
                      <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-white to-orange-50/40 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Chứng nhận Nghiệm thu &amp; Bàn giao</span>
                          </span>
                          {postReport?.completedDate && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Ngày nghiệm thu: {postReport.completedDate}</span>
                            </span>
                          )}
                        </div>
                        <h2 className="mt-3 text-base font-extrabold text-slate-900 sm:text-lg">
                          Báo cáo tổng kết hoạt động: {campaign.title}
                        </h2>
                        {postReport?.summary && (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                            {postReport.summary}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-3 text-xs text-slate-600">
                          <span>Đơn vị tiếp nhận:</span>
                          <strong className="text-slate-900">{recipientOrg}</strong>
                          <span>•</span>
                          <span>Tổng quỹ tiếp nhận:</span>
                          <strong className="text-brand">{formatVND(raisedAmount)}</strong>
                        </div>
                      </div>

                      {/* Chỉ số tác động thực tế */}
                      {impactMetrics.length > 0 && (
                        <div>
                          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                            <Sparkles className="h-4 w-4 text-brand" />
                            <span>Kết quả &amp; Tác động thực tế</span>
                          </h3>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {impactMetrics.map((metric, idx) => (
                              <div
                                key={idx}
                                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-center"
                              >
                                <p className="text-lg font-extrabold text-brand sm:text-xl">
                                  {metric.value}
                                </p>
                                <p className="mt-1 text-xs font-semibold text-slate-600">
                                  {metric.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Thư cảm ơn từ đơn vị tiếp nhận */}
                      {hasThankYouLetter && (
                        <div className="rounded-2xl border border-orange-200/80 bg-orange-50/40 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                              <FileCheck2 className="h-4 w-4 text-brand" />
                              <span>Thư cảm ơn &amp; Xác nhận của Đơn vị tiếp nhận</span>
                            </h3>
                            {postReport?.thankYouLetterUrl && (
                              <a
                                href={safeUrl(postReport.thankYouLetterUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-brand shadow-2xs ring-1 ring-orange-200 hover:bg-orange-50"
                              >
                                <span>Mở bản gốc</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          {postReport?.thankYouNote && (
                            <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-white p-3.5 text-xs leading-relaxed text-slate-700 shadow-2xs">
                              <Quote className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                              <p className="whitespace-pre-line">{postReport.thankYouNote}</p>
                            </div>
                          )}
                          {postReport?.thankYouLetterUrl && (
                            <div className="mt-3">
                              {isLikelyImageUrl(postReport.thankYouLetterUrl) ? (
                                <div
                                  onClick={() => openReportLightbox(postReport.thankYouLetterUrl)}
                                  className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-orange-200/80 bg-white"
                                >
                                  <img
                                    src={optimizeCloudinaryUrl(
                                      postReport.thankYouLetterUrl,
                                      'f_auto,q_auto,w_1200'
                                    )}
                                    alt={`Thư cảm ơn từ ${recipientOrg}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="max-h-96 w-full bg-slate-50 object-contain transition duration-300 group-hover:scale-[1.01]"
                                  />
                                  <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-[11px] font-bold text-white">
                                    <ZoomIn className="h-3.5 w-3.5" />
                                    <span>Bấm phóng to thư cảm ơn</span>
                                  </div>
                                </div>
                              ) : (
                                <a
                                  href={safeUrl(postReport.thankYouLetterUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-white p-3.5 text-xs font-bold text-slate-800 transition hover:border-brand hover:text-brand"
                                >
                                  <span className="flex items-center gap-2">
                                    <FileCheck2 className="h-4 w-4 text-brand" />
                                    <span>Xem file Thư cảm ơn / Giấy xác nhận đính kèm</span>
                                  </span>
                                  <ExternalLink className="h-4 w-4 shrink-0" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Thư viện hình ảnh nghiệm thu thực tế */}
                      {acceptancePhotos.length > 0 && (
                        <div>
                          <div className="mb-3 flex items-center justify-between">
                            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                              <ImageIcon className="h-4 w-4 text-emerald-700" />
                              <span>
                                Hình ảnh trao quà &amp; Nghiệm thu thực địa ({acceptancePhotos.length})
                              </span>
                            </h3>
                            <span className="text-[11px] text-slate-500">Bấm vào ảnh để phóng to</span>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {acceptancePhotos.map((photo, idx) => (
                              <figure
                                key={photo.id || idx}
                                onClick={() => openReportLightbox(photo.url)}
                                className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50"
                              >
                                <div className="relative aspect-[4/3] w-full overflow-hidden">
                                  <img
                                    src={optimizeCloudinaryUrl(photo.url, 'f_auto,q_auto,w_800')}
                                    alt={photo.caption || `Ảnh nghiệm thu #${idx + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                  <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/70 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                                    <ZoomIn className="h-3.5 w-3.5" />
                                  </span>
                                </div>
                                {photo.caption && (
                                  <figcaption className="px-3 py-2 text-xs text-slate-600">
                                    {photo.caption}
                                  </figcaption>
                                )}
                              </figure>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Liên kết biên bản bàn giao / hồ sơ đối soát */}
                      {postReport?.handoverDocUrl && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                          <div>
                            <p className="font-extrabold text-slate-900">
                              Biên bản bàn giao &amp; Chứng từ tổng hợp
                            </p>
                            <p className="text-slate-500">
                              Tài liệu đối soát chi tiết lưu trữ công khai bởi Ban Điều Hành.
                            </p>
                          </div>
                          <a
                            href={safeUrl(postReport.handoverDocUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
                          >
                            <span>Mở biên bản</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            <CampaignEngagement campaign={campaign} />
          </div>

          {/* CỘT PHẢI */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                    alt={clubConfig.name}
                    width="44"
                    height="44"
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 rounded-full border border-orange-200 object-cover"
                  />
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Người vận động</p>
                    <p className="flex items-center gap-1 text-xs font-extrabold uppercase text-slate-900">
                      <span>{clubConfig.name}</span>
                      <CheckCircle2 className="h-4 w-4 fill-brand text-white" />
                    </p>
                  </div>
                </div>
                {isEnded || isCompanionOnly ? (
                  <div
                    className="rounded-2xl border border-slate-200 bg-slate-100 p-2.5 text-slate-500"
                    title={
                      isCompanionOnly
                        ? 'Hoạt động đồng hành truyền thông, không mở mã QR quyên góp'
                        : 'Hoạt động đã diễn ra, đã khóa mã QR chuyển khoản'
                    }
                  >
                    <Lock className="h-5 w-5" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenDonate(campaign)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-2.5 text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
                    title="Mở mã VietQR"
                  >
                    <QrCode className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-500">
                      {isCompanionOnly ? 'Hình thức' : 'Mục tiêu'}
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {isCompanionOnly ? 'Đồng hành truyền thông' : formatVND(goalAmount)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="rounded-xl bg-sky-50 p-2 text-sky-600">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-500">Trạng thái / Thời hạn</p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {hasAcceptanceReport
                        ? 'Đã nghiệm thu'
                        : isCompanionOnly
                          ? 'Đã hoàn thành'
                          : isEnded
                            ? 'Đã tổng kết'
                            : `Còn ${campaign.daysLeft} ngày`}
                    </p>
                  </div>
                </div>
              </div>

              {isCompanionOnly ? (
                <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
                  Hoạt động kết nối &amp; lan tỏa tinh thần cộng đồng do{' '}
                  <strong className="text-slate-900">{clubConfig.name}</strong> phối hợp thực
                  hiện.
                </div>
              ) : (
                <div className="mt-5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-500">
                      Đã đạt được{' '}
                      <strong className="text-base font-extrabold text-brand">
                        {formatVND(raisedAmount)}
                      </strong>
                    </span>
                    <span className="font-extrabold text-slate-800">{pct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isEnded
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-glow-400 via-brand to-rose-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <Users className="h-3.5 w-3.5 text-brand" />
                    <span>
                      Lượt ủng hộ:{' '}
                      <strong className="font-bold text-slate-800">
                        {donorTransactions.length || campaign.supporters || 0}
                      </strong>
                    </span>
                  </p>
                </div>
              )}

              {!isCompanionOnly && (
                <button
                  type="button"
                  onClick={handleExportCampaignCSV}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Xuất sao kê hoạt động</span>
                </button>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleShareCampaign}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-600"
                >
                  {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  <span>{copiedShare ? 'Đã chép link' : 'Đồng hành gây quỹ'}</span>
                </button>
                {isEnded || isCompanionOnly ? (
                  <div
                    className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 px-3 py-3 text-xs font-extrabold text-slate-500"
                    title={
                      isCompanionOnly
                        ? 'Hoạt động không nhận chuyển khoản'
                        : 'Hoạt động đã diễn ra, đã khóa chuyển khoản'
                    }
                  >
                    <Lock className="h-4 w-4" />
                    <span>{isCompanionOnly ? 'Không nhận CK' : 'Đã đóng CK'}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenDonate(campaign)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-brand-light to-brand-deep px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-orange-200 transition hover:brightness-95"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    <span>Ủng hộ</span>
                  </button>
                )}
              </div>

              {!isEnded && campaign.registrationUrl && (
                <a
                  href={safeUrl(campaign.registrationUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-orange-200 bg-orange-50/80 py-2.5 text-xs font-extrabold text-brand transition hover:bg-orange-100"
                >
                  <span>Điền Form đăng ký Workshop / Đặt ấn phẩm</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

              {bookletHref && (
                <a
                  href={safeUrl(bookletHref)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
                >
                  <BookOpen className="h-3.5 w-3.5 text-brand" />
                  <span>Mở Booklet / Catalogue chi tiết</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

              <CampaignSharePanel campaign={campaign} onOpenMap={onOpenMap} />
              <CampaignVolunteerPanel
                campaign={campaign}
                currentUser={currentUser}
                tier={tier}
                isEnded={isEnded}
                onOpenLogin={onOpenLogin}
              />
              <CampaignPhotoSubmit campaign={campaign} onSubmitPhoto={onSubmitPhoto} />
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900">Tổ chức tiếp nhận</h3>
              <div className="mt-3.5 flex items-center gap-3">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                  alt={recipientOrg}
                  width="48"
                  height="48"
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-xs font-extrabold text-slate-900">
                    <span className="truncate">{recipientOrg}</span>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    @{clubConfig.name.toLowerCase().replace(/\s+/g, '')}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Kê khai khoản chi</h3>
                <span className="text-[11px] font-semibold text-slate-500">Công khai</span>
              </div>
              <div className="relative mx-auto mt-2 h-44 w-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={disclosureChartData}
                      dataKey="value"
                      innerRadius={54}
                      outerRadius={74}
                      paddingAngle={totalOutFromSheet > 0 ? 3 : 0}
                      stroke="none"
                    >
                      {disclosureChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    {totalOutFromSheet > 0 && <Tooltip formatter={(val) => formatVND(val)} />}
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-semibold text-slate-500">Tổng số tiền chi</span>
                  <span className="mt-0.5 text-xs font-extrabold text-slate-900">
                    {formatVND(totalOutFromSheet)}
                  </span>
                </div>
              </div>
              <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Số tiền đã kê khai có chứng từ ({withReceiptPct}%)
                  </span>
                  <span className="font-bold text-slate-800">{formatVND(withReceiptAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Số tiền đã kê khai chưa chứng từ ({withoutReceiptPct}%)
                  </span>
                  <span className="font-bold text-slate-800">
                    {formatVND(withoutReceiptAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Cơ cấu khoản chi dự kiến</h3>
                {totalBreakdownAmount > 0 && (
                  <span className="text-[11px] font-bold text-brand">
                    {formatVND(totalBreakdownAmount)}
                  </span>
                )}
              </div>
              {expenseBreakdown.length === 0 ? (
                <div className="py-7 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand">
                    <FileSpreadsheet className="h-6 w-6" />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500">
                    Chiến dịch hiện chưa ghi nhận chi tiết cơ cấu khoản chi
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {expenseBreakdown.map((item, idx) => {
                    const itemAmt = Number(item.amount) || 0;
                    const itemPct =
                      totalBreakdownAmount > 0
                        ? Math.round((itemAmt / totalBreakdownAmount) * 100)
                        : 0;
                    const color = DONUT_COLORS[idx % DONUT_COLORS.length];
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-semibold text-slate-700">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            {item.label}
                          </span>
                          <span className="font-bold text-slate-900">
                            {formatVND(itemAmt)} ({itemPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${itemPct}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* LIGHTBOX PHÓNG TO ẢNH SỰ KIỆN, NGHIỆM THU & THƯ CẢM ƠN */}
      {lightboxState.open && lightboxState.photos.length > 0 && (
        <div
          onClick={() => setLightboxState({ open: false, photos: [], index: 0 })}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxState({ open: false, photos: [], index: 0 })}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            aria-label="Đóng phóng to ảnh"
          >
            <X className="h-5 w-5" />
          </button>
          {lightboxState.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxState((prev) => ({
                    ...prev,
                    index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                  }));
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 sm:left-6"
                aria-label="Ảnh trước"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxState((prev) => ({
                    ...prev,
                    index: (prev.index + 1) % prev.photos.length,
                  }));
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 sm:right-6"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] max-w-4xl flex-col items-center"
          >
            <img
              src={optimizeCloudinaryUrl(
                lightboxState.photos[lightboxState.index].url,
                'f_auto,q_auto,w_1600'
              )}
              alt={lightboxState.photos[lightboxState.index].caption}
              className="max-h-[78vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            <div className="mt-3 text-center text-xs text-slate-200">
              <p className="font-semibold">
                {lightboxState.photos[lightboxState.index].caption}
              </p>
              {lightboxState.photos.length > 1 && (
                <p className="mt-1 text-[11px] text-slate-400">
                  Ảnh {lightboxState.index + 1} / {lightboxState.photos.length} • Dùng phím ← / → để
                  chuyển ảnh
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}