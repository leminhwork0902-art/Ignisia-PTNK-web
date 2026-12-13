/*
 * "Giao dịch của tôi": người ủng hộ gõ mã nội dung chuyển khoản hoặc số tham chiếu, trang tìm khoản đã ghi nhận
 * trong sao kê công khai và cho tải thiệp cảm ơn. Không cần đăng nhập, không gọi máy chủ, chỉ lọc dữ liệu đã tải sẵn.
 * Thuần JS để kiểm thử được.
 */
import { foldText } from './searchText.js';
import { maskName } from './statementTools.js';

export const MIN_QUERY_LEN = 6;
export const MAX_RESULTS = 5;

/** Chữ thường, bỏ dấu, chỉ giữ chữ và số: "FT 2633-4A" và "ft26334a" là một. */
export function normalizeRef(value) {
  return foldText(value).replace(/[^a-z0-9]/g, '');
}

/**
 * @param {object[]} transactions  { id, date, type, sender, note, campaign, amount }
 * @param {string} query  người dùng gõ
 * @param {{ genericCodes?: string[] }} [opts]  mã dùng chung của các chiến dịch (ai cũng ghi), không đủ để nhận ra một người
 * @returns {{ status: 'short'|'generic'|'none'|'many'|'ok', rows: object[], total: number }}
 *   status 'ok' khi có 1 tới MAX_RESULTS khoản khớp.
 */
export function findMyTransactions(transactions, query, { genericCodes = [] } = {}) {
  const q = normalizeRef(query);
  if (q.length < MIN_QUERY_LEN) return { status: 'short', rows: [], total: 0 };
  const generic = genericCodes.map(normalizeRef).filter((c) => c.length >= 3);
  if (generic.some((c) => c === q || c.includes(q))) return { status: 'generic', rows: [], total: 0 };

  const incoming = (Array.isArray(transactions) ? transactions : []).filter((t) => t && t.type === 'IN');
  const byId = incoming.filter((t) => normalizeRef(t.id).includes(q));
  const hits = byId.length ? byId : incoming.filter((t) => normalizeRef(t.note).includes(q));
  const sorted = [...hits].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  if (sorted.length === 0) return { status: 'none', rows: [], total: 0 };
  if (sorted.length > MAX_RESULTS) return { status: 'many', rows: [], total: sorted.length };
  return { status: 'ok', rows: sorted, total: sorted.length };
}

/** Tên người chuyển hiển thị trong kết quả: che bớt, trừ khi sao kê đã che sẵn. */
export function displaySender(sender) {
  const s = String(sender == null ? '' : sender).trim();
  return s.includes('*') ? s : maskName(s);
}

/** Tên file ảnh thiệp, chỉ gồm chữ thường, số và dấu gạch. */
export function cardFileName(date) {
  const d = String(date || '').replace(/[^0-9-]/g, '');
  return `cam-on-ignisia-${d || 'ung-ho'}.png`;
}
