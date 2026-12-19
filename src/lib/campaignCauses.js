/*
 * Lĩnh vực hỗ trợ của chiến dịch (dùng để lọc danh sách và bản đồ). Ban Điều hành chọn tay trong cửa sổ sửa chiến dịch (`causes`);
 * chưa chọn thì suy ra từ tên và tóm tắt bằng vài cụm từ rõ nghĩa. Không khớp cụm nào thì để trống, không đoán.
 */
import { normalizeSearch } from './fuzzy.js';

export const CAMPAIGN_CAUSES = [
  { id: 'children', label: { vi: 'Trẻ em & mái ấm', en: 'Children & shelters', zh: '儿童与收容所' }, words: ['mai am', 'tre em', 'em nho', 'hoc bong'] },
  { id: 'hardship', label: { vi: 'Người khó khăn', en: 'People in hardship', zh: '困难群众' }, words: ['vo gia cu', 'hoan canh kho khan', 'nguoi ngheo', 'neo don'] },
  { id: 'relief', label: { vi: 'Cứu trợ thiên tai', en: 'Disaster relief', zh: '救灾援助' }, words: ['bao lu', 'thien tai', 'cuu tro', 'lu lut'] },
  { id: 'gratitude', label: { vi: 'Tri ân', en: 'Gratitude', zh: '感恩' }, words: ['tri an', 'thuong benh binh', 'nguoi co cong'] },
  { id: 'environment', label: { vi: 'Môi trường', en: 'Environment', zh: '环境' }, words: ['moi truong', 'trong cay', 'tai che'] },
];

const IDS = new Set(CAMPAIGN_CAUSES.map((c) => c.id));

/** Chỉ giữ mã hợp lệ, bỏ trùng. */
export function cleanCauses(value) {
  return [...new Set(Array.isArray(value) ? value.map(String) : [])].filter((id) => IDS.has(id));
}

export function campaignCauses(campaign) {
  if (!campaign) return [];
  const chosen = cleanCauses(campaign.causes);
  if (chosen.length) return chosen;
  const text = ` ${normalizeSearch(`${campaign.title ?? ''} ${campaign.category ?? ''} ${campaign.summary ?? ''}`)} `;
  return CAMPAIGN_CAUSES.filter((c) => c.words.some((w) => text.includes(` ${w} `))).map((c) => c.id);
}

/** { children: 3, ... } */
export function countCauses(campaigns) {
  const out = Object.fromEntries(CAMPAIGN_CAUSES.map((c) => [c.id, 0]));
  (Array.isArray(campaigns) ? campaigns : []).forEach((c) => campaignCauses(c).forEach((id) => { out[id] += 1; }));
  return out;
}

/** Gợi ý chiến dịch khác: đang mở trước, rồi cùng lĩnh vực, rồi giữ thứ tự có sẵn (mới nhất trước). */
export function relatedCampaigns(current, campaigns, { limit = 3, isEnded = () => false } = {}) {
  const mine = new Set(campaignCauses(current));
  return (Array.isArray(campaigns) ? campaigns : [])
    .filter((c) => c && c.id && c.id !== current?.id)
    .map((c, i) => ({ c, i, open: isEnded(c) ? 0 : 1, shared: campaignCauses(c).filter((id) => mine.has(id)).length }))
    .sort((a, b) => b.open - a.open || b.shared - a.shared || a.i - b.i)
    .slice(0, limit)
    .map((r) => r.c);
}
