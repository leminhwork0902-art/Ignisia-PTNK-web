/*
 * Trạng thái chiến dịch dùng chung (đã kết thúc, workshop/merch, có hồ sơ nghiệm thu...). Tách khỏi CampaignSection để
 * trang chủ không phải nạp cả giao diện danh sách chiến dịch chỉ vì cần các hàm này.
 */
import { getTodayVn } from './time';
import { inferCampaignType } from './campaignFilter';

export const MERCH_WORKSHOP_CATEGORIES = [
  'Ấn phẩm gây quỹ',
  'Workshop',
  'Merch & Workshop',
  'Ấn phẩm & Merch',
  'Ấn phẩm',
];

export function isMerchOrWorkshopItem(camp) {
  if (!camp) return false;
  const kind = inferCampaignType(camp);
  if (kind === 'workshop' || kind === 'merch') return true;
  if (camp.itemType === 'merch_workshop') return true;
  if (camp.itemType === 'project') return false;
  return MERCH_WORKSHOP_CATEGORIES.includes(camp.category);
}

export function isCampaignEnded(camp) {
  if (!camp) return false;
  if (camp.soldOut === true) return true;
  if (camp.endDate && /^\d{4}-\d{2}-\d{2}$/.test(camp.endDate)) {
    return camp.endDate < getTodayVn();
  }
  return (Number(camp?.daysLeft) || 0) <= 0;
}

export function isMerchSoldOut(camp) {
  if (!camp || inferCampaignType(camp) !== 'merch') return false;
  if (camp.soldOut === true) return true;
  if (camp.soldOut === false) return false;
  return isCampaignEnded(camp);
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
