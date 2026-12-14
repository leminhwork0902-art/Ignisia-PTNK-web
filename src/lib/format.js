/**
 * Định dạng số tiền, số và ngày dùng chung cho cả web, theo ngôn ngữ đang xem. Mọi hàm chịu được null, undefined,
 * chuỗi và NaN: kết quả luôn là chữ hợp lệ, không bao giờ hiện "NaN" hay "undefined" lên màn hình.
 *   vi: 1.500.000 ₫   ·   13/12/2026
 *   en: 1,500,000 VND ·   13 Dec 2026
 *   zh: 1,500,000 越南盾 · 2026年12月13日
 * Không truyền `lang` thì dùng tiếng Việt (giữ nguyên hành vi cũ).
 */
const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const INT_VI = new Intl.NumberFormat('vi-VN');
const INT_EN = new Intl.NumberFormat('en-US');

/** 1500000 → "1.500.000" (vi) hoặc "1,500,000" (en, zh) */
export function formatInt(v, lang = 'vi') {
  const n = Math.round(toNumber(v));
  return lang === 'en' || lang === 'zh' ? INT_EN.format(n) : INT_VI.format(n);
}

/** 1500000 → "1.500.000 ₫" (vi), "1,500,000 VND" (en), "1,500,000 越南盾" (zh) */
export function formatVnd(v, lang = 'vi') {
  const n = Math.round(toNumber(v));
  if (lang === 'en') return `${INT_EN.format(n)} VND`;
  if (lang === 'zh') return `${INT_EN.format(n)} 越南盾`;
  return VND.format(n);
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-13" → "13/12/2026" (vi), "13 Dec 2026" (en), "2026年12月13日" (zh). Ngày sai hoặc rỗng → "". */
export function formatDateIso(iso, lang = 'vi') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return '';
  if (lang === 'en') return `${d} ${MONTHS_EN[mo - 1]} ${y}`;
  if (lang === 'zh') return `${y}年${mo}月${d}日`;
  return `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}`;
}
