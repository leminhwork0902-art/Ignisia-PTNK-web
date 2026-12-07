/*
 * Ô nhập tiền: người dùng gõ kiểu Việt Nam ("1.500.000", "1,500,000", "1500000đ", "1 500 000 VND", "2tr", "1.5tr", "500k").
 * Hàm thuần, có kiểm thử riêng. Kết quả luôn là số nguyên không âm (đồng), hoặc null nếu để trống / không hiểu.
 */

export const MAX_MONEY = 999_999_999_999; // 999 tỷ: đủ cho mọi chiến dịch, chặn gõ nhầm quá nhiều số 0

/**
 * @param {unknown} value chuỗi người dùng gõ (hoặc số)
 * @returns {number|null} số đồng, null nếu rỗng / không hợp lệ
 */
export function parseMoneyInput(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.min(Math.round(value), MAX_MONEY);
  }
  let s = String(value).trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/vn[đd]|đ|d\b|₫|vnd/g, '').replace(/\s+/g, '');
  if (!s) return null;

  // Hậu tố rút gọn: k = nghìn, tr / m = triệu, tỷ / ty / b = tỷ
  let mult = 1;
  const suffix = /(tỷ|ty|tr|triệu|trieu|m|k|b)$/.exec(s);
  if (suffix) {
    const w = suffix[1];
    if (w === 'k') mult = 1_000;
    else if (w === 'm' || w === 'tr' || w === 'triệu' || w === 'trieu') mult = 1_000_000;
    else mult = 1_000_000_000;
    s = s.slice(0, suffix.index);
  }
  if (!s || !/^[0-9.,]+$/.test(s)) return null;

  // Phân biệt dấu chấm/phẩy ngăn cách hàng nghìn với dấu thập phân.
  let normalized;
  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasDot && hasComma) {
    // dấu xuất hiện sau cùng là dấu thập phân
    const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
    const thousands = dec === '.' ? ',' : '.';
    normalized = s.split(thousands).join('').replace(dec, '.');
  } else if (hasDot || hasComma) {
    const sep = hasDot ? '.' : ',';
    const parts = s.split(sep);
    const last = parts[parts.length - 1];
    if (parts.length > 2) {
      // 1.500.000 → các nhóm đều là hàng nghìn
      normalized = parts.join('');
    } else if (mult > 1 && last.length <= 2) {
      // 1.5tr, 2,5tr → thập phân
      normalized = `${parts[0]}.${last}`;
    } else if (last.length === 3) {
      // 1.500 hoặc 12.500 → dấu ngăn hàng nghìn
      normalized = parts.join('');
    } else {
      // 12,50 → thập phân (sẽ làm tròn)
      normalized = `${parts[0]}.${last}`;
    }
  } else {
    normalized = s;
  }
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(Math.round(n * mult), MAX_MONEY);
}

/** 1500000 → "1.500.000" (kiểu Việt Nam, không phụ thuộc ngôn ngữ trình duyệt). Rỗng nếu không phải số. */
export function formatMoneyInput(n) {
  if (n === null || n === undefined || n === '' || !Number.isFinite(Number(n))) return '';
  const v = Math.max(0, Math.round(Number(n)));
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Gợi ý nhỏ dưới ô nhập: "= 1.500.000 đ" khi hiểu được, rỗng khi để trống. */
export function moneyHint(value) {
  const n = parseMoneyInput(value);
  return n === null ? '' : `${formatMoneyInput(n)} đ`;
}
