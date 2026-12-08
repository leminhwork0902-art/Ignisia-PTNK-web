/*
 * Công cụ cho trang Sao kê: tìm kiếm nâng cao (từ khóa, loại, chiến dịch, khoảng ngày, khoảng tiền, sắp xếp),
 * tóm tắt, gom theo chiến dịch / tháng, che tên người ủng hộ. Thuần JS để kiểm thử được.
 */
import { foldText } from './searchText.js';

/** Che tên theo cùng quy tắc với hàm `_mask_name` trong SQL: "Nguyễn Văn An" -> "Nguyễn V** A". */
export function maskName(name) {
  const parts = String(name == null ? '' : name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Ẩn danh';
  if (parts.length === 1) return `${Array.from(parts[0])[0]}**`;
  return parts
    .map((p, i) => {
      const first = Array.from(p)[0];
      if (i === 0) return p;
      if (i === parts.length - 1) return first;
      return `${first}**`;
    })
    .join(' ');
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const isoDay = (v) => String(v || '').slice(0, 10);

/**
 * Đọc ô nhập tiền kiểu người dùng: "500000", "500.000", "500k", "1,5tr", "2tr". Trả null nếu trống / không hiểu.
 */
export function parseMoney(input) {
  const s = String(input == null ? '' : input).trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return null;
  const m = s.match(/^(\d+(?:[.,]\d+)?)(k|nghin|nghìn|tr|trieu|triệu|m)?$/);
  if (!m) {
    const digits = s.replace(/[.,]/g, '');
    return /^\d+$/.test(digits) ? Number(digits) : null;
  }
  const unit = m[2];
  if (!unit) {
    // "500.000" hoặc "1,500,000": dấu chấm / phẩy phân cách hàng nghìn khi phần sau có đúng 3 chữ số
    const plain = m[1];
    if (/^\d{1,3}([.,]\d{3})+$/.test(plain)) return Number(plain.replace(/[.,]/g, ''));
    return Math.round(Number(plain.replace(',', '.')));
  }
  const base = Number(m[1].replace(',', '.'));
  const mult = unit === 'k' || unit.startsWith('ngh') ? 1_000 : 1_000_000;
  return Math.round(base * mult);
}

export const SORTS = ['newest', 'oldest', 'largest', 'smallest'];

/**
 * @param {object[]} txs  giao dịch: { id, date, type:'IN'|'OUT', sender, note, campaign, amount }
 * @param {{q?:string,type?:string,campaign?:string,from?:string,to?:string,min?:number|null,max?:number|null,sort?:string}} f
 */
export function filterTransactions(txs, f = {}) {
  const q = foldText(f.q || '');
  const tokens = q.split(' ').filter(Boolean);
  const from = isoDay(f.from);
  const to = isoDay(f.to);
  const min = f.min == null || f.min === '' ? null : num(f.min);
  const max = f.max == null || f.max === '' ? null : num(f.max);
  let out = (txs || []).filter((tx) => {
    if (!tx) return false;
    if (f.type && f.type !== 'ALL' && tx.type !== f.type) return false;
    if (f.campaign && f.campaign !== 'Tất cả' && tx.campaign !== f.campaign) return false;
    const d = isoDay(tx.date);
    if (from && (!d || d < from)) return false;
    if (to && (!d || d > to)) return false;
    const amt = num(tx.amount);
    if (min != null && amt < min) return false;
    if (max != null && amt > max) return false;
    if (tokens.length) {
      const hay = foldText(`${tx.sender || ''} ${tx.note || ''} ${tx.id || ''} ${tx.campaign || ''} ${amt} ${d}`);
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  const sort = f.sort || 'newest';
  const byDate = (a, b) => isoDay(b.date).localeCompare(isoDay(a.date));
  if (sort === 'oldest') out = out.slice().sort((a, b) => -byDate(a, b));
  else if (sort === 'largest') out = out.slice().sort((a, b) => num(b.amount) - num(a.amount) || byDate(a, b));
  else if (sort === 'smallest') out = out.slice().sort((a, b) => num(a.amount) - num(b.amount) || byDate(a, b));
  else if (sort === 'newest') out = out.slice().sort(byDate);
  return out;
}

export function summarize(txs) {
  let totalIn = 0;
  let totalOut = 0;
  let inCount = 0;
  let outCount = 0;
  (txs || []).forEach((tx) => {
    const a = num(tx.amount);
    if (tx.type === 'IN') {
      totalIn += a;
      inCount += 1;
    } else {
      totalOut += a;
      outCount += 1;
    }
  });
  return { totalIn, totalOut, balance: totalIn - totalOut, inCount, outCount, count: inCount + outCount };
}

export function groupByCampaign(txs, emptyLabel = 'Quỹ chung') {
  const map = new Map();
  (txs || []).forEach((tx) => {
    const key = String(tx.campaign || '').trim() || emptyLabel;
    if (!map.has(key)) map.set(key, { campaign: key, totalIn: 0, totalOut: 0, inCount: 0, outCount: 0 });
    const g = map.get(key);
    const a = num(tx.amount);
    if (tx.type === 'IN') {
      g.totalIn += a;
      g.inCount += 1;
    } else {
      g.totalOut += a;
      g.outCount += 1;
    }
  });
  return [...map.values()].map((g) => ({ ...g, balance: g.totalIn - g.totalOut })).sort((a, b) => b.totalIn - a.totalIn);
}

export function groupByMonth(txs) {
  const map = new Map();
  (txs || []).forEach((tx) => {
    const m = isoDay(tx.date).slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(m)) return;
    if (!map.has(m)) map.set(m, { month: m, totalIn: 0, totalOut: 0 });
    const g = map.get(m);
    if (tx.type === 'IN') g.totalIn += num(tx.amount);
    else g.totalOut += num(tx.amount);
  });
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

/** Dữ liệu cho báo cáo minh bạch (in ra PDF): tên người ủng hộ luôn được che. */
export function buildReport(txs, { title = '', range = {} } = {}) {
  const list = (txs || []).slice().sort((a, b) => isoDay(a.date).localeCompare(isoDay(b.date)));
  const dates = list.map((t) => isoDay(t.date)).filter(Boolean);
  return {
    title,
    from: range.from || dates[0] || '',
    to: range.to || dates[dates.length - 1] || '',
    summary: summarize(list),
    byCampaign: groupByCampaign(list),
    byMonth: groupByMonth(list),
    rows: list.map((t) => ({
      id: t.id || '',
      date: isoDay(t.date),
      type: t.type === 'IN' ? 'IN' : 'OUT',
      who: t.type === 'IN' ? maskName(t.sender) : String(t.sender || '').trim() || '—',
      note: String(t.note || '').slice(0, 160),
      campaign: String(t.campaign || '').trim(),
      amount: num(t.amount),
    })),
  };
}

export function formatVnd(n) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num(n)))} ₫`;
}
