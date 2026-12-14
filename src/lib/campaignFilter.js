/*
 * Tìm kiếm mờ (không dấu, sai chính tả nhẹ), phân loại theo Loại hoạt động, Nhiệm kỳ (Gen 1.0–4.0) và sắp xếp chiến dịch.
 * Thuần JS để kiểm thử; CampaignSection và các trang khác cùng dùng hàm này.
 */
import { buildIndex, normalizeSearch, scoreAt } from './fuzzy.js';

export const CAMPAIGN_SORTS = ['default', 'ending', 'progress', 'raised'];

export const CAMPAIGN_TYPE_FILTERS = [
  { id: 'all', label: { vi: 'Tất cả', en: 'All', zh: '全部' } },
  { id: 'charity', label: { vi: 'Chiến dịch thiện nguyện', en: 'Charity campaigns', zh: '公益项目' } },
  { id: 'workshop', label: { vi: 'Workshop', en: 'Workshops', zh: '工作坊' } },
  { id: 'merch', label: { vi: 'Ấn phẩm & Merch', en: 'Publications & Merch', zh: '出版物与周边' } },
  { id: 'media_support', label: { vi: 'Hỗ trợ truyền thông', en: 'Media support', zh: '媒体支持' } },
];

export const CAMPAIGN_GENS = [
  {
    id: 'gen4',
    label: 'Gen 4.0',
    period: '10/2026 – nay',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    dotClass: 'bg-red-500',
    ringClass: 'ring-red-100',
    barClass: 'bg-red-500',
  },
  {
    id: 'gen3',
    label: 'Gen 3.0',
    period: '09/2025 – 09/2026',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
    dotClass: 'bg-orange-500',
    ringClass: 'ring-orange-100',
    barClass: 'bg-orange-500',
  },
  {
    id: 'gen2',
    label: 'Gen 2.0',
    period: '09/2024 – 09/2025',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    dotClass: 'bg-rose-500',
    ringClass: 'ring-rose-100',
    barClass: 'bg-rose-500',
  },
  {
    id: 'gen1',
    label: 'Gen 1.0',
    period: '08/2023 – 09/2024',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-amber-500',
    ringClass: 'ring-amber-100',
    barClass: 'bg-amber-500',
  },
];

const GEN_BY_ID = new Map(CAMPAIGN_GENS.map((g) => [g.id, g]));

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Xác định nhóm loại hoạt động chuẩn cho một chiến dịch / workshop / ấn phẩm. */
export function inferCampaignType(c) {
  if (!c) return 'charity';
  const cat = normalizeSearch(c.category || '');
  const title = normalizeSearch(c.title || '');
  const id = String(c.id || '').toLowerCase();

  if (c.itemType === 'media_support' || cat.includes('truyen thong') || cat.includes('httt')) {
    return 'media_support';
  }
  if (cat.includes('workshop') || id.startsWith('ws-') || title.includes('workshop')) {
    return 'workshop';
  }
  if (
    cat.includes('an pham') ||
    cat.includes('merch') ||
    cat.includes('photobooth') ||
    id.startsWith('merch-') ||
    title.includes('photobooth') ||
    title.includes('wrapped in wonder') ||
    title.includes('vong tay')
  ) {
    return 'merch';
  }
  if (c.itemType === 'merch_workshop') return 'merch';
  return 'charity';
}

/** Suy luận nhiệm kỳ Gen 1.0 – Gen 4.0 theo trường `gen` hoặc mốc ngày `eventDate` / `endDate` / `happenedOn`. */
export function inferCampaignGen(c) {
  if (!c) return 'gen4';
  const raw = String(c.gen || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (raw === 'gen1' || raw === '1' || raw === '10') return 'gen1';
  if (raw === 'gen2' || raw === '2' || raw === '20') return 'gen2';
  if (raw === 'gen3' || raw === '3' || raw === '30') return 'gen3';
  if (raw === 'gen4' || raw === '4' || raw === '40') return 'gen4';

  const iso = String(c.eventDate || c.happenedOn || c.endDate || c.date || '').slice(0, 10);
  if (/^\d{4}-\d{2}/.test(iso)) {
    // Mốc đổi nhiệm kỳ theo lịch tuyển thành viên: Gen 2 đóng đơn 15/09/2024, Gen 3 đóng đơn 15/09/2025, Gen 4 tuyển 17/09–10/10/2026.
    if (iso >= '2026-10-01') return 'gen4';
    if (iso >= '2025-09-16') return 'gen3';
    if (iso >= '2024-09-16') return 'gen2';
    return 'gen1';
  }

  const id = String(c.id || '').toLowerCase();
  if (id.includes('2023')) return 'gen1';
  if (id.includes('2024') || id.includes('reverie') || id.includes('kim-chi') || id.includes('8-3')) return 'gen2';
  if (id.includes('2025') || id.includes('goi-gon')) return 'gen3';
  return 'gen4';
}

export function getGenMeta(genOrCampaign) {
  const id = typeof genOrCampaign === 'string' ? genOrCampaign : inferCampaignGen(genOrCampaign);
  return GEN_BY_ID.get(id) || CAMPAIGN_GENS[0];
}

export function campaignText(c) {
  const gen = getGenMeta(c);
  return [
    c.title,
    c.category,
    c.code,
    gen?.label,
    c.location,
    c.eventAddress,
    c.recipientAddress,
    c.shortDescription,
    c.summary,
    c.description,
  ]
    .filter(Boolean)
    .join(' ');
}

export function campaignProgress(c) {
  const goal = num(c.goal);
  return goal > 0 ? Math.min(100, Math.round((num(c.raised) / goal) * 100)) : 0;
}

/**
 * @param {object[]} items
 * @param {{ q?:string, sort?:string, type?:string, gen?:string, threshold?:number }} o
 * @returns {{ item:object, percent:number|null }[]}
 */
export function searchCampaigns(
  items,
  { q = '', sort = 'default', type = 'all', gen = 'all', threshold = 0.6 } = {}
) {
  let list = Array.isArray(items) ? items : [];
  if (type && type !== 'all') {
    list = list.filter((c) => inferCampaignType(c) === type);
  }
  if (gen && gen !== 'all') {
    list = list.filter((c) => inferCampaignGen(c) === gen);
  }

  let rows = list.map((item, i) => ({ item, percent: null, i }));
  if (normalizeSearch(q)) {
    const idx = buildIndex(list.map(campaignText));
    rows = rows
      .map((r) => ({ ...r, score: scoreAt(idx, r.i, q) }))
      .filter((r) => r.score >= threshold)
      .map((r) => ({ ...r, percent: Math.round(r.score * 100) }));
  }

  const tie = (a, b) => a.i - b.i;
  const withQ = rows.some((r) => r.percent != null);
  const bySearch = (a, b) => (withQ ? b.percent - a.percent : 0);

  if (sort === 'progress') {
    rows.sort((a, b) => bySearch(a, b) || campaignProgress(b.item) - campaignProgress(a.item) || tie(a, b));
  } else if (sort === 'raised') {
    rows.sort((a, b) => bySearch(a, b) || num(b.item.raised) - num(a.item.raised) || tie(a, b));
  } else if (sort === 'ending') {
    const key = (c) => (num(c.daysLeft) > 0 ? num(c.daysLeft) : Number.POSITIVE_INFINITY);
    rows.sort((a, b) => bySearch(a, b) || key(a.item) - key(b.item) || tie(a, b));
  } else {
    rows.sort((a, b) => bySearch(a, b) || tie(a, b));
  }

  return rows.map(({ item, percent }) => ({ item, percent }));
}