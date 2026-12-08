/*
 * Hàm chữ dùng chung cho Bé Lửa (trình duyệt và máy chủ api/chat.js).
 * Không import gì khác, để Node (Vercel) và Vite đều đọc được.
 */

const CJK = /[㐀-鿿]/;

/** Chữ thường, bỏ dấu tiếng Việt, dấu câu thành khoảng trắng, có khoảng trắng hai đầu để khớp nguyên từ. */
export function normalizeText(value) {
  const t = String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9㐀-鿿]+/g, ' ')
    .trim();
  return ` ${t} `;
}

/**
 * Câu hỏi (đã normalizeText) có chứa cụm `term` không.
 * - Chữ Hán: khớp một đoạn bất kỳ.
 * - Chữ Latin: khớp nguyên từ hoặc cụm từ ("ung ho" không khớp "ung hoang").
 * - Kết thúc bằng * : khớp đầu từ ("transparen*" khớp "transparency").
 */
export function hasTerm(normalized, term) {
  const raw = String(term || '');
  if (!raw) return false;
  if (CJK.test(raw)) return normalized.includes(raw);
  const prefix = raw.endsWith('*');
  const t = normalizeText(raw.replace(/\*$/, '')).trim();
  if (!t) return false;
  return prefix ? normalized.includes(` ${t}`) : normalized.includes(` ${t} `);
}

/** Lấy bản đúng ngôn ngữ trong { vi, en, zh }, thiếu thì dùng tiếng Việt rồi tiếng Anh. */
export function pickLang(obj, lang) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return String(obj[lang] || obj.vi || obj.en || '');
}

/** 1234567 -> "1.234.567 VNĐ" (không phụ thuộc dữ liệu địa phương của Node). */
export function formatVnd(num) {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} VNĐ`;
}

/** Gọn một đoạn: gộp khoảng trắng, cắt theo ký tự, thêm "…" nếu bị cắt. */
export function squeeze(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!max || s.length <= max) return s;
  return `${s.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function vnToday(now = Date.now()) {
  return new Date(Number(now) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Số ngày còn lại tính cả ngày kết thúc (hôm nay là ngày kết thúc thì còn 1), không âm. Giống getDaysLeftFromEndDate của web. */
export function daysLeftFromEnd(endDate, today) {
  if (!isIsoDate(endDate) || !isIsoDate(today)) return 0;
  const diff = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000;
  return Math.max(0, Math.round(diff) + 1);
}

/**
 * Câu hỏi (đã normalizeText) có nhắc đến chiến dịch này không: có mã, có cả tên, hoặc có hai từ liền nhau của tên.
 * Dùng để không trả lời FAQ chung khi người hỏi đang hỏi về một chiến dịch cụ thể.
 */
export function mentionsCampaign(normalized, campaign) {
  if (!campaign) return false;
  const code = normalizeText(campaign.code).trim();
  if (code.length >= 3 && normalized.includes(` ${code} `)) return true;
  const title = normalizeText(campaign.title).trim();
  if (title.length < 4) return false;
  if (normalized.includes(` ${title} `)) return true;
  const words = title.split(' ').filter((w) => w.length >= 3);
  for (let i = 0; i + 1 < words.length; i += 1) {
    if (normalized.includes(` ${words[i]} ${words[i + 1]} `)) return true;
  }
  return false;
}
