/*
 * Bảng vinh danh người ủng hộ: tổng tiền theo người, che tên "Nguyễn V** A" (trừ người tự bật công khai ở hồ sơ).
 * Ưu tiên hàm `donor_board` trên Supabase (biết ai bật công khai). Chưa chạy SQL hoặc lỗi mạng thì tính ngay trên trình duyệt
 * từ danh sách giao dịch đã tải, LUÔN che tên (an toàn quyền riêng tư).
 */
import { foldText } from './searchText.js';
import { maskName } from './statementTools.js';

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Tính bảng từ giao dịch có sẵn. `match(tx)` (tùy chọn) lọc theo chiến dịch. */
export function buildDonorBoardLocal(txs, { match = null, limit = 20 } = {}) {
  const map = new Map();
  (txs || []).forEach((tx) => {
    if (!tx || tx.type !== 'IN') return;
    if (match && !match(tx)) return;
    const raw = String(tx.sender || '').trim();
    const key = foldText(raw) || '__an-danh__';
    const cur = map.get(key) || { name: raw, total: 0, gifts: 0, last: '', isPublic: false };
    cur.total += num(tx.amount);
    cur.gifts += 1;
    const d = String(tx.date || '').slice(0, 10);
    if (d > cur.last) cur.last = d;
    map.set(key, cur);
  });
  return [...map.values()]
    .sort((a, b) => b.total - a.total || b.gifts - a.gifts || b.last.localeCompare(a.last))
    .slice(0, Math.min(100, Math.max(1, Number(limit) || 20)))
    .map((r, i) => ({ rank: i + 1, name: maskName(r.name), total: r.total, gifts: r.gifts, last: r.last, isPublic: false }));
}

/** Chuẩn hóa dòng trả về từ RPC `donor_board`. */
export function normalizeBoardRows(data) {
  if (!Array.isArray(data)) return [];
  return data.map((r, i) => ({
    rank: i + 1,
    name: String(r.display_name || '').trim() || 'Ẩn danh',
    total: num(r.total),
    gifts: Math.max(0, Math.round(num(r.gifts))),
    last: String(r.last_at || '').slice(0, 10),
    isPublic: Boolean(r.is_public),
  }));
}

/**
 * @param {{ rpc?: (name:string,args:object)=>Promise<{data:any,error:any}>, txs?:object[], campaignTitle?:string, match?:Function, limit?:number }} o
 * @returns {Promise<{rows:object[], source:'server'|'local'}>}
 */
export async function loadDonorBoard({ rpc = null, txs = [], campaignTitle = '', match = null, limit = 20 } = {}) {
  if (rpc) {
    try {
      const { data, error } = await rpc('donor_board', { p_campaign: campaignTitle || null, p_limit: limit });
      if (!error) {
        const rows = normalizeBoardRows(data);
        if (rows.length) return { rows, source: 'server' };
      }
    } catch {
      // lùi về tính trên trình duyệt
    }
  }
  return { rows: buildDonorBoardLocal(txs, { match, limit }), source: 'local' };
}

/** Số người ủng hộ khác nhau (gộp theo tên không dấu, không phân biệt hoa thường) và ngày ghi nhận gần nhất. */
export function donorStats(txs) {
  const names = new Set();
  let last = '';
  (txs || []).forEach((tx) => {
    if (!tx) return;
    const d = String(tx.date || '').slice(0, 10);
    if (d > last) last = d;
    if (tx.type === 'IN') names.add(foldText(String(tx.sender || '').trim()) || '__an-danh__');
  });
  return { donors: names.size, last };
}
