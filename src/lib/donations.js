/*
 * Tìm trong danh sách ủng hộ của một chiến dịch và dựng khối "Ủng hộ gần đây" ở trang chủ.
 * Chỉ dùng giao dịch đã có trong sao kê công khai; khối ở trang chủ luôn che tên.
 */
import { foldText } from './searchText.js';
import { maskName } from './statementTools.js';

const amountOf = (t) => {
  const n = Number(t && t.amount);
  return Number.isFinite(n) ? n : 0;
};
const digits = (v) => String(v ?? '').replace(/\D/g, '');

/** Tìm theo tên, nội dung chuyển khoản, ngày hoặc số tiền; bỏ dấu tiếng Việt, gõ 50000 hay 50.000 đều được. */
export function filterDonations(rows, query) {
  const list = Array.isArray(rows) ? rows : [];
  const raw = String(query ?? '').trim();
  const q = foldText(raw);
  if (!q) return list;
  const money = /^[\d.,\s]+$/.test(raw) ? digits(raw) : '';
  return list.filter((t) => {
    if (!t) return false;
    if (money && digits(Math.round(amountOf(t))) === money) return true;
    return foldText(`${t.sender ?? ''} ${t.note ?? ''} ${t.date ?? ''}`).includes(q);
  });
}

/** Các khoản ủng hộ mới nhất: chỉ khoản thu, có số tiền và có ngày đúng dạng; mới nhất lên đầu. */
export function recentDonations(transactions, limit = 6) {
  return (Array.isArray(transactions) ? transactions : [])
    .filter((t) => t && t.type === 'IN' && amountOf(t) > 0 && /^\d{4}-\d{2}-\d{2}/.test(String(t.date || '')))
    .map((t, i) => ({ t, i }))
    .sort((a, b) => String(b.t.date).localeCompare(String(a.t.date)) || a.i - b.i)
    .slice(0, Math.max(0, Number(limit) || 0))
    .map(({ t, i }) => ({
      key: String(t.id ?? '') || `row-${i}`,
      name: maskName(t.sender),
      amount: amountOf(t),
      day: String(t.date).slice(0, 10),
      campaign: String(t.campaign ?? '').trim(),
    }));
}

/** Số ngày từ `day` tới hôm nay (cả hai dạng YYYY-MM-DD). Ngày sai hoặc ở tương lai trả null. */
export function daysAgo(day, todayIso) {
  const a = Date.parse(`${day}T00:00:00Z`);
  const b = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a > b) return null;
  return Math.round((b - a) / 86400000);
}

/** sort: 'new' giữ thứ tự sao kê (mới nhất trước), 'big' lớn nhất trước. Không sửa mảng gốc. */
export function sortDonations(rows, sort) {
  const list = Array.isArray(rows) ? rows : [];
  return sort === 'big' ? [...list].sort((a, b) => amountOf(b) - amountOf(a)) : list;
}
