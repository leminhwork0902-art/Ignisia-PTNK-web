// Cửa vào của nội dung "Pháp lý & Quyền dữ liệu" (3 ngôn ngữ vi, en, zh).
// Mọi nơi trên web (chân trang, thanh bên, màn đăng ký) đều dùng chung, nên sửa ở src/data/legal/ là sửa cả ba chỗ.
//
// Căn cứ pháp lý (đã đối chiếu nguồn chính thức, chỉ nêu những điểm chắc chắn):
//  - Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, có hiệu lực từ 01/01/2026 (Điều 4: quyền của chủ thể dữ liệu;
//    Điều 24: dữ liệu của trẻ em).
//  - Nghị định 356/2025/NĐ-CP (ký 31/12/2025, có hiệu lực 01/01/2026): Điều 5 về thời hạn xử lý yêu cầu.
//  - Luật Trẻ em 2016 (trẻ em là người dưới 16 tuổi); Bộ luật Dân sự (chưa thành niên là dưới 18 tuổi).
// Nên nhờ thầy cô hoặc cố vấn của CLB đọc lại trước khi xem đây là văn bản chính thức.

import { MAX_POINTS_PER_DONATION, VND_PER_POINT } from '../lib/points';
import { LEGAL_SLA, LEGAL_TAB_IDS } from './legal/constants';
import vi from './legal/vi';
import en from './legal/en';
import zh from './legal/zh';

export { LEGAL_SLA, LEGAL_TAB_IDS, LEGAL_UPDATED, LEGAL_VERSION } from './legal/constants';

// Mã tab cũ ('deletion') vẫn dùng được để các nút cũ không bị hỏng.
const LEGACY_TABS = { deletion: 'rights' };

export function normalizeLegalTab(id) {
  const mapped = LEGACY_TABS[id] || id;
  return LEGAL_TAB_IDS.includes(mapped) ? mapped : 'summary';
}

function formatVnd(lang, n) {
  const s = new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US').format(n);
  if (lang === 'vi') return `${s}đ`;
  if (lang === 'zh') return `${s} 越南盾`;
  return `${s} VND`;
}

const PACKS = { vi, en, zh };

/**
 * Trả về nội dung của một ngôn ngữ.
 * @param {'vi'|'en'|'zh'} lang
 * @param {object} club  CLUB_CONFIG
 */
export function getLegalPack(lang, club) {
  const l = PACKS[lang] ? lang : 'vi';
  const ctx = {
    name: club?.name || '',
    account: club?.fundAccount?.accountNumber || '',
    owner: club?.fundAccount?.owner || '',
    syntax: club?.fundAccount?.defaultSyntax || '',
    sla: LEGAL_SLA,
    maxPts: MAX_POINTS_PER_DONATION,
    perPoint: formatVnd(l, VND_PER_POINT),
  };
  return PACKS[l](ctx);
}