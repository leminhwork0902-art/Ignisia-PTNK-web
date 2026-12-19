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
  Eye,
  EyeOff,
  FileCheck2,
  FileSpreadsheet,
  Handshake,
  HeartHandshake,
  Image as ImageIcon,
  Layers,
  Lock,
  MapPin,
  QrCode,
  Quote,
  Share2,
  ShieldCheck,
  Tag,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { csvLabels, downloadCsv } from '../lib/csv';
import { classifyDocUrl, docKindLabel } from '../lib/docEmbed';
import { useLanguage } from '../lib/i18n';
import { pickLang, useTr } from '../lib/tr';
import { formatDateIso, formatVnd as formatVND } from '../lib/format';
import { campaignFigures, transactionsOfCampaign } from '../lib/campaignFacts';
import CampaignTransparencyBar from './CampaignTransparencyBar';
import { inferCampaignType } from '../lib/campaignFilter';
import { safeUrl } from '../lib/safeUrl';
import CampaignEngagement from './CampaignEngagement';
import CampaignFaqPanel from './CampaignFaqPanel';
import CampaignCompanions from './CampaignCompanions';
import CampaignDonorList from './CampaignDonorList';
import RelatedCampaigns from './RelatedCampaigns';
import { summarizeExpenseGroups } from '../lib/expenseGroups';
import MyTransactionLookup from './MyTransactionLookup';
import SafeImg from './SafeImg';
import {
  CampaignPhotoSubmit,
  CampaignSharePanel,
  CampaignVolunteerPanel,
  campaignShareLink,
} from './CampaignExtras';
import { copyToClipboard } from '../lib/socialShare';
import CampaignPrintTools from './CampaignPrintTools';
import { getWorkshopMerchStatus } from '../lib/workshopStatus';
import { findOrgForSponsor } from '../lib/crossLinks';
import { sponsorSlug } from '../lib/sponsorPages';
import { buildCampaignJsonLd } from '../lib/jsonLd';
import { toCampaignSlug } from '../lib/site';
import { ALL_STATIC_TRUSTED_ORGS } from '../data/trustedOrgsSeed';
import { isMerchOrWorkshopItem } from '../lib/campaignState';

/** Chữ đã cắt khoảng trắng; số, null hay giá trị lạ đều không gây lỗi. */
const tx = (v) => String(v ?? '').trim();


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
  campaigns = [],
  currentUser = null,
  tier = 'guest',
  onClose,
  onOpenDonate,
  onOpenMap,
  onOpenLogin,
  onSubmitPhoto,
  onSelectCampaign,
  onSeeAllCampaigns,
  onOpenCompanion,
}) {
  const { lang } = useLanguage();
  const tr = useTr();
  const [activeTab, setActiveTab] = useState('story'); // 'story' | 'updates' | 'statement' | 'faq'
  const [visibleExpenses, setVisibleExpenses] = useState(20);
  const [copiedShare, setCopiedShare] = useState(false);
  const [showBookletPreview, setShowBookletPreview] = useState(false);
  const [storyExpanded, setStoryExpanded] = useState(false);
  const [lightboxState, setLightboxState] = useState({
    open: false,
    photos: [],
    index: 0,
  });

  useEffect(() => {
    setActiveTab('story');
    setVisibleExpenses(20);
    setShowBookletPreview(false);
    setLightboxState({ open: false, photos: [], index: 0 });
  }, [campaign?.id]);

  // Dữ liệu có cấu trúc cho Google (Event nếu có ngày sự kiện, ngược lại WebPage). Gỡ khi đóng trang.
  useEffect(() => {
    if (!campaign || typeof document === 'undefined') return undefined;
    const data = buildCampaignJsonLd(
      {
        origin: window.location.origin,
        slug: toCampaignSlug(campaign),
        title: campaign.title,
        summary: campaign.summary,
        image: campaign.image,
        location: campaign.location,
        eventDate: campaign.eventDate,
        eventTime: campaign.eventTime,
        eventAddress: campaign.eventAddress,
        soldOut: campaign.soldOut === true || campaign.ticketPhase === 'sold_out',
        registrationUrl: campaign.registrationUrl,
      },
      { name: clubConfig?.name || 'IGNISIA PTNK', url: window.location.origin }
    );
    if (!data) return undefined;
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-campaign-jsonld', '1');
    el.text = JSON.stringify(data).replace(/</g, '\\u003c');
    document.head.appendChild(el);
    return () => el.remove();
  }, [campaign, clubConfig?.name]);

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

  const campaignTransactions = useMemo(() => transactionsOfCampaign(campaign, transactions), [campaign, transactions]);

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
  // "Đồng hành truyền thông" chỉ dành cho hoạt động truyền thông. Chiến dịch chưa có số liệu có nguồn vẫn là chiến dịch thường.
  const isCompanionOnly = inferCampaignType(campaign) === 'media_support';
  const figures = campaignFigures(campaign);
  const pct = figures.pct;
  const fig = (vi, en, zh) => pickLang(lang, vi, en, zh);
  const supportersCount = donorTransactions.length || figures.supporters;
  const generationBadge = resolveGenerationBadge(campaign);
  // Workshop / ấn phẩm có nhãn trạng thái riêng (Early Bird, Regular, Hết vé); chiến dịch gây quỹ thường thì không.
  const ws = isMerchOrWorkshopItem(campaign) ? getWorkshopMerchStatus(campaign) : null;
  const wsChip = ws && ws.code !== 'closed' ? ws : null;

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
          ? { url: tx(item), caption: `${campaign.title} – ảnh ${idx + 1}/${rawGallery.length}` }
          : null;
      }
      if (item && tx(item.url)) {
        return {
          url: tx(item.url),
          caption: tx(item.caption) || `${campaign.title} – ảnh ${idx + 1}/${rawGallery.length}`,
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

  // Chuyển sang tab Cập nhật và cuộn tới hồ sơ nghiệm thu (hai chỗ trước đây là hai tab riêng).
  const goReport = () => {
    setActiveTab('updates');
    setTimeout(() => {
      const el = document.getElementById('hoso-nghiem-thu');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const goStatement = () => {
    setActiveTab('statement');
    setTimeout(() => {
      const el = document.getElementById('campaign-tabs');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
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
  // Câu chuyện dài thì gập lại sau vài đoạn đầu, bấm "Xem thêm" để đọc hết (đỡ phải cuộn qua cả bài mới thấy phần dưới).
  const STORY_PREVIEW_PARAS = 3;
  const storyIsLong = storyParagraphs.length > STORY_PREVIEW_PARAS + 1 || storyParagraphs.join(' ').length > 1200;
  const visibleStoryParagraphs = storyIsLong && !storyExpanded ? storyParagraphs.slice(0, STORY_PREVIEW_PARAS) : storyParagraphs;
  const canCompanion = Boolean(onOpenCompanion) && !isEnded && !isCompanionOnly;
  const expenseGroups = summarizeExpenseGroups(expenseBreakdown);
  const receiptCount = expenseBreakdown.filter((item) => /^https:\/\//i.test(String(item?.receiptUrl || ''))).length;

  const bookletHref = tx(campaign.bookletUrl || campaign.catalogUrl);
  const socialPostHref = tx(campaign.socialUrl || campaign.postUrl);
  const bookletDoc = classifyDocUrl(bookletHref);
  const campaignSponsors = Array.isArray(campaign.sponsors)
    ? campaign.sponsors.filter((s) => s && (typeof s === 'string' ? tx(s) : tx(s.name)))
    : [];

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

      <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 lg:pb-20">
        <div className="text-center">
          <h1 className="mx-auto max-w-3xl text-2xl font-extrabold leading-snug text-slate-900 sm:text-4xl">
            {campaign.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            {wsChip && wsChip.code === 'sold_out' && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-extrabold shadow-2xs ${wsChip.badgeClass}`}
                data-testid="ws-status-detail"
                data-status={wsChip.code}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${wsChip.dotClass}`} aria-hidden="true" />
                {tr(wsChip.label.vi, wsChip.label.en, wsChip.label.zh)}
              </span>
            )}
            <span
              className={`${wsChip && wsChip.code === 'sold_out' ? 'hidden ' : ''}inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-extrabold shadow-2xs ${
                isEnded ? 'bg-slate-900 text-white' : 'bg-emerald-700 text-white'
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
            {wsChip && wsChip.code !== 'sold_out' && wsChip.code !== 'open' && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-extrabold shadow-2xs ${wsChip.badgeClass}`}
                data-testid="ws-status-detail"
                data-status={wsChip.code}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${wsChip.dotClass}`} aria-hidden="true" />
                {tr(wsChip.label.vi, wsChip.label.en, wsChip.label.zh)}
              </span>
            )}
            {generationBadge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 font-extrabold text-brand shadow-2xs">
                <Layers className="h-3.5 w-3.5" />
                <span>{generationBadge}</span>
              </span>
            )}
            {hasAcceptanceReport && (
              <button
                type="button"
                onClick={goReport}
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
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <SafeImg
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
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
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
            {hasAcceptanceReport && activeTab !== 'updates' && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-xs">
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
                  onClick={goReport}
                  className="shrink-0 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
                >
                  Xem hồ sơ nghiệm thu
                </button>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-7">
              <div id="campaign-tabs" role="tablist" aria-label={tr('Nội dung chiến dịch', 'Campaign content', '项目内容')} className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200/80 px-1 text-sm font-bold sm:gap-3">
                {[
                  { id: 'story', label: tr('Câu chuyện', 'Story', '故事'), badge: '' },
                  { id: 'updates', label: tr('Cập nhật', 'Updates', '动态'), badge: activities.length > 0 ? String(activities.length) : hasAcceptanceReport ? tr('Mới', 'New', '新') : '' },
                  { id: 'statement', label: tr('Sao kê', 'Statement', '流水'), badge: supportersCount > 0 ? String(supportersCount) : '' },
                  { id: 'faq', label: tr('Hỏi đáp', 'Q&A', '问答'), badge: '' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={activeTab === tab.id}
                    aria-controls={`panel-${tab.id}`}
                    data-testid={`tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap border-b-2 px-2 pb-3 pt-1 text-[13px] transition sm:gap-1.5 sm:px-2.5 sm:text-sm ${
                      activeTab === tab.id
                        ? 'border-brand text-brand'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${activeTab === tab.id ? 'bg-orange-100 text-brand' : 'bg-slate-100 text-slate-600'}`}>
                        {tab.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* TAB 1: CÂU CHUYỆN */}
              {activeTab === 'story' && (
                <div className="mt-5 space-y-5" role="tabpanel" id="panel-story" aria-labelledby="tab-story">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {campaign.storyTitle || `Câu chuyện về ${campaign.title}`}
                  </h2>
                  {storyParagraphs.length > 0 ? (
                    <div className="space-y-3.5 text-sm leading-relaxed text-slate-600" id="campaign-story-text">
                      {visibleStoryParagraphs.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                      {storyIsLong && (
                        <button
                          type="button"
                          onClick={() => setStoryExpanded((v) => !v)}
                          aria-expanded={storyExpanded}
                          aria-controls="campaign-story-text"
                          className="inline-flex min-h-[44px] items-center text-xs font-extrabold text-brand hover:underline"
                          data-testid="story-toggle"
                        >
                          {storyExpanded ? tr('Thu gọn', 'Show less', '收起') : tr('Xem thêm', 'Read more', '展开全文')}
                        </button>
                      )}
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
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap gap-2.5">
                        {bookletHref && bookletDoc.canEmbed && (
                          <button
                            type="button"
                            onClick={() => setShowBookletPreview((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-2xl bg-orange-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
                          >
                            {showBookletPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            <span>
                              {showBookletPreview
                                ? 'Thu gọn khung xem Booklet'
                                : `Xem trực tiếp Booklet (${docKindLabel(bookletDoc.kind, (vi) => vi)})`}
                            </span>
                          </button>
                        )}
                        {bookletHref && (
                          <a
                            href={safeUrl(bookletHref)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand transition hover:bg-orange-100"
                          >
                            <BookOpen className="h-4 w-4" />
                            <span>Mở Booklet ở tab mới</span>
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
                      {bookletHref && bookletDoc.canEmbed && showBookletPreview && (
                        <div className="overflow-hidden rounded-2xl border border-orange-200/80 bg-slate-50 shadow-xs">
                          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                              <BookOpen className="h-3.5 w-3.5 text-brand" />
                              <span>Booklet sự kiện — {campaign.title}</span>
                            </span>
                            <a
                              href={safeUrl(bookletHref)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                            >
                              <span>Toàn màn hình</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                          <iframe
                            src={bookletDoc.embedUrl}
                            title={`Booklet ${campaign.title}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            sandbox="allow-scripts allow-same-origin allow-popups"
                            className="h-[520px] w-full bg-white"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {campaignSponsors.length > 0 && (
                    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                      <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                        <Handshake className="h-4 w-4 text-emerald-700" />
                        <span>Nhà tài trợ &amp; Đơn vị đồng hành</span>
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {campaignSponsors.map((sp, idx) => {
                          const label = typeof sp === 'string' ? sp : sp.name;
                          const role = typeof sp === 'object' && sp.role ? sp.role : '';
                          const matchedOrg = findOrgForSponsor(label, ALL_STATIC_TRUSTED_ORGS);
                          const profileSlug = sponsorSlug(label);
                          const Chip = matchedOrg || profileSlug ? 'a' : 'span';
                          const chipProps = matchedOrg
                            ? { href: '/to-chuc-tin-tuong', 'data-testid': 'sponsor-org-link', title: tr('Xem tổ chức này', 'View this organisation', '查看该组织') }
                            : profileSlug
                              ? { href: `/nha-tai-tro/${profileSlug}`, 'data-testid': 'sponsor-profile-link', title: tr('Xem các hoạt động đơn vị này đã đồng hành', 'See the activities this partner supported', '查看该合作方参与的活动') }
                              : {};
                          return (
                            <Chip
                              {...chipProps}
                              key={`${label}-${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-slate-800 shadow-2xs"
                            >
                              <span>{label}</span>
                              {role && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                                  {role}
                                </span>
                              )}
                            </Chip>
                          );
                        })}
                      </div>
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

              {/* TAB 2: CẬP NHẬT (mốc hoạt động + hồ sơ nghiệm thu) */}
              {activeTab === 'updates' && (
                <div className="mt-5" role="tabpanel" id="panel-updates" aria-labelledby="tab-updates">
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

              {/* TAB 3: SAO KÊ (tra cứu giao dịch, danh sách ủng hộ, khoản chi) */}
              {activeTab === 'statement' && (
                <div className="mt-5 space-y-5" role="tabpanel" id="panel-statement" aria-labelledby="tab-statement">
                  {!isCompanionOnly && (
                    <MyTransactionLookup transactions={transactions} campaigns={campaigns} campaign={campaign} />
                  )}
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
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-bold text-white hover:bg-orange-800"
                        >
                          <HeartHandshake className="h-3.5 w-3.5" />
                          Ủng hộ ngay
                        </button>
                      )}
                    </div>
                  ) : (
                    <CampaignDonorList donations={donorTransactions} />
                  )}
                  {!isCompanionOnly && (
                    <CampaignCompanions
                      campaign={campaign}
                      onDonate={isEnded ? undefined : (item) => onOpenDonate(campaign, item)}
                    />
                  )}

                  {!isCompanionOnly && expenseTransactions.length > 0 && (
                    <div data-testid="expense-list">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {tr('Các khoản chi', 'Expenses', '支出明细')} ({expenseTransactions.length})
                      </h3>
                      <div className="mt-2 divide-y divide-slate-100">
                        {expenseTransactions.slice(0, visibleExpenses).map((item) => {
                          const receipt = tx(item.receiptUrl || item.receipt || item.proof);
                          return (
                            <div key={item.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900">{item.note || item.sender || tr('Khoản chi', 'Expense', '支出')}</p>
                                <p className="text-[10px] text-slate-500">{item.date}</p>
                                {receipt ? (
                                  <a
                                    href={safeUrl(receipt)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline"
                                  >
                                    <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                                    {tr('Xem chứng từ', 'View receipt', '查看凭证')}
                                  </a>
                                ) : (
                                  <span className="mt-1 inline-block text-[11px] text-slate-500">{tr('Chưa có chứng từ', 'No receipt yet', '暂无凭证')}</span>
                                )}
                              </div>
                              <span className="shrink-0 font-extrabold text-slate-700">-{formatVND(item.amount, lang)}</span>
                            </div>
                          );
                        })}
                      </div>
                      {expenseTransactions.length > visibleExpenses && (
                        <div className="mt-3 text-center">
                          <button
                            type="button"
                            onClick={() => setVisibleExpenses((v) => v + 20)}
                            className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-200 hover:text-brand"
                          >
                            {tr(`Xem thêm (${expenseTransactions.length - visibleExpenses} khoản nữa)`, `Show more (${expenseTransactions.length - visibleExpenses} more)`, `查看更多（还有 ${expenseTransactions.length - visibleExpenses} 笔）`)}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Hồ sơ nghiệm thu & thư cảm ơn nằm cuối tab Cập nhật */}
              {activeTab === 'updates' && (isEnded || hasAcceptanceReport) && (
                <div id="hoso-nghiem-thu" className="mt-8 space-y-6 border-t border-slate-100 pt-6" data-testid="report-section">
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
                      <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/60 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-extrabold text-white">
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
                          <strong className="text-brand">
                            {raisedAmount > 0 ? formatVND(raisedAmount, lang) : fig('Đang cập nhật', 'Updating', '更新中')}
                          </strong>
                        </div>
                      </div>

                      {/* Chỉ số tác động thực tế */}
                      {impactMetrics.length > 0 && (
                        <div>
                          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                            <Award className="h-4 w-4 text-brand" aria-hidden="true" />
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
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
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

              {activeTab === 'faq' && (
                <div role="tabpanel" id="panel-faq" aria-labelledby="tab-faq">
                  <CampaignFaqPanel
                    campaign={campaign}
                    clubConfig={clubConfig}
                    isEnded={isEnded}
                    isCompanion={isCompanionOnly}
                    hasReport={hasAcceptanceReport}
                    hasExpenseBreakdown={expenseBreakdown.length > 0}
                  />
                </div>
              )}
            </div>
            <CampaignEngagement campaign={campaign} />
          </div>

          {/* CỘT PHẢI */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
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
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-500">
                      {isCompanionOnly ? 'Hình thức' : 'Mục tiêu'}
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {isCompanionOnly
                        ? 'Đồng hành truyền thông'
                        : goalAmount > 0
                          ? formatVND(goalAmount, lang)
                          : fig('Đang cập nhật', 'Updating', '更新中')}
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
                  {figures.mode === 'pending' ? (
                    <p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600" data-testid="figure-pending">
                      {fig(
                        'Số liệu gây quỹ của hoạt động này đang được cập nhật từ sao kê ngân hàng.',
                        'The fundraising figures for this activity are being updated from the bank statement.',
                        '本活动的筹款数据正在根据银行流水更新。'
                      )}
                    </p>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-slate-500">
                          {fig('Đã đạt được', 'Raised', '已筹')}{' '}
                          <strong className="text-base font-extrabold text-brand">
                            {formatVND(figures.raised, lang)}
                          </strong>
                        </span>
                        {figures.mode === 'progress' ? (
                          <span className="font-extrabold text-slate-800">{pct}%</span>
                        ) : null}
                      </div>
                      {figures.mode === 'progress' ? (
                        <div
                          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={pct}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isEnded ? 'bg-emerald-500' : 'bg-brand'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      ) : null}
                    </>
                  )}
                  {supportersCount > 0 ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                      <Users className="h-3.5 w-3.5 text-brand" />
                      <span>
                        {fig('Lượt ủng hộ', 'Supporters', '支持人数')}:{' '}
                        <strong className="font-bold text-slate-800">{supportersCount}</strong>
                      </span>
                    </p>
                  ) : null}
                  <CampaignTransparencyBar campaign={campaign} transactions={transactions} className="mt-4" />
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

              <CampaignPrintTools campaign={campaign} transactions={transactions} clubConfig={clubConfig} tier={tier} ended={isEnded} hasReport={hasAcceptanceReport} />

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={canCompanion ? () => onOpenCompanion(campaign) : handleShareCampaign}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-700 px-4 py-3 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
                  data-testid="open-companion"
                >
                  {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  <span>
                    {copiedShare
                      ? tr('Đã chép link', 'Link copied', '已复制链接')
                      : canCompanion
                        ? tr('Đồng hành gây quỹ', 'Fundraise with us', '同行筹款')
                        : tr('Chia sẻ', 'Share', '分享')}
                  </span>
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
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-orange-700 hover:bg-orange-800 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    <span>Ủng hộ</span>
                  </button>
                )}
              </div>

              {wsChip && wsChip.code === 'sold_out' && (
                <p className="mt-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold leading-relaxed text-rose-700" data-testid="ws-soldout-note">
                  {tr(
                    'Đã hết vé nên đăng ký đang đóng. Bạn theo dõi Fanpage để biết thông báo mới.',
                    'Sold out, so registration is closed. Follow the Fanpage for any news.',
                    '已售罄，报名已关闭。请关注粉丝专页获取最新消息。'
                  )}
                </p>
              )}
              {!isEnded && campaign.registrationUrl && !(wsChip && wsChip.code === 'sold_out') && (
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
                    {totalOutFromSheet > 0 && <Tooltip formatter={(val) => formatVND(val, lang)} />}
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-semibold text-slate-500">Tổng số tiền chi</span>
                  <span className="mt-0.5 text-xs font-extrabold text-slate-900">
                    {formatVND(totalOutFromSheet, lang)}
                  </span>
                </div>
              </div>
              <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Số tiền đã kê khai có chứng từ ({withReceiptPct}%)
                  </span>
                  <span className="font-bold text-slate-800">{formatVND(withReceiptAmount, lang)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Số tiền đã kê khai chưa chứng từ ({withoutReceiptPct}%)
                  </span>
                  <span className="font-bold text-slate-800">
                    {formatVND(withoutReceiptAmount, lang)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Cơ cấu khoản chi dự kiến</h3>
                {totalBreakdownAmount > 0 && (
                  <span className="text-[11px] font-bold text-brand">
                    {formatVND(totalBreakdownAmount, lang)}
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
                  {receiptCount > 0 && (
                    <p className="rounded-xl bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-800" data-testid="expense-receipt-count">
                      {tr(
                        `${receiptCount}/${expenseBreakdown.length} khoản chi đã có hóa đơn công khai`,
                        `${receiptCount}/${expenseBreakdown.length} expense items have a published receipt`,
                        `${receiptCount}/${expenseBreakdown.length} 项支出已公开凭证`
                      )}
                    </p>
                  )}
                  {expenseGroups.length > 0 && (
                    <dl className="grid grid-cols-2 gap-2" data-testid="expense-groups">
                      {expenseGroups.map((g) => (
                        <div key={g.id || 'none'} className="min-w-0 rounded-xl bg-slate-50 px-3 py-2">
                          <dt className="text-[11px] leading-snug text-slate-600">{tr(g.label.vi, g.label.en, g.label.zh)}</dt>
                          <dd className="text-xs font-extrabold text-slate-900">
                            {formatVND(g.amount, lang)} <span className="font-bold text-slate-600">({g.pct}%)</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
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
                            {formatVND(itemAmt, lang)} ({itemPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${itemPct}%`, backgroundColor: color }}
                          />
                        </div>
                        {(item.date || item.receiptUrl) && (
                          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-4 text-[11px] text-slate-500" data-testid="expense-log-meta">
                            {item.date ? <span>{formatDateIso(item.date, lang)}</span> : null}
                            {/^https:\/\//i.test(String(item.receiptUrl || '')) ? (
                              <a href={item.receiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-brand hover:underline" data-testid="expense-log-receipt">
                                <FileCheck2 className="h-3 w-3" aria-hidden="true" />
                                {tr('Xem hóa đơn (đã che thông tin cá nhân)', 'View receipt (personal details covered)', '查看凭证（已遮盖个人信息）')}
                              </a>
                            ) : null}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <RelatedCampaigns campaign={campaign} campaigns={campaigns} onSelect={onSelectCampaign} onSeeAll={onSeeAllCampaigns} />
      </div>

      {/* THANH HÀNH ĐỘNG DÍNH ĐÁY (chỉ trên điện thoại / máy tính bảng dọc) */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
        data-testid="sticky-donate-bar"
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            {isCompanionOnly ? (
              <p className="truncate text-xs font-bold text-slate-700">{tr('Hoạt động đồng hành truyền thông', 'Communications partnership', '宣传协助活动')}</p>
            ) : figures.mode === 'pending' ? (
              <p className="truncate text-xs font-bold text-slate-700">{isEnded ? tr('Đã tổng kết', 'Wrapped up', '已总结') : tr('Số liệu đang cập nhật', 'Figures updating', '数据更新中')}</p>
            ) : (
              <>
                <p className="truncate text-xs text-slate-500">
                  {tr('Đã đạt được', 'Raised', '已筹')} <strong className="text-sm font-extrabold text-brand">{formatVND(figures.raised, lang)}</strong>
                  {figures.mode === 'progress' ? <span className="ml-1.5 font-bold text-slate-700">{pct}%</span> : null}
                </p>
                {figures.mode === 'progress' && (
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${isEnded ? 'bg-emerald-500' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </>
            )}
          </div>
          {isCompanionOnly ? (
            <button type="button" onClick={handleShareCampaign} className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white">
              {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              <span>{copiedShare ? tr('Đã chép link', 'Link copied', '已复制链接') : tr('Chia sẻ', 'Share', '分享')}</span>
            </button>
          ) : isEnded ? (
            <button type="button" onClick={goStatement} className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white" data-testid="sticky-statement">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>{tr('Xem sao kê', 'View statement', '查看流水')}</span>
            </button>
          ) : (
            <button type="button" onClick={() => onOpenDonate(campaign)} className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-orange-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-orange-800" data-testid="sticky-donate">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{tr('Ủng hộ', 'Give', '支持')}</span>
            </button>
          )}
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