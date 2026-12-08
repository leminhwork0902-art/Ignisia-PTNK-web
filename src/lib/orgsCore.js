/*
 * Phần thuần của "Tổ chức tin tưởng" (CLB cùng trường) và "Hành trình" theo tháng.
 * Bản gốc đóng gói sẵn trong mã; bảng trên Supabase (nếu có dòng) ghi đè.
 */
import { TRUSTED_ORGS_SEED } from '../data/trustedOrgsSeed.js';
import { JOURNEY_SEED } from '../data/journeySeed.js';

const HTTPS = /^https:\/\//i;
export const safeHttps = (u) => (typeof u === 'string' && HTTPS.test(u.trim()) && u.length <= 600 ? u.trim() : '');
const safeImg = (u) => (typeof u === 'string' && (HTTPS.test(u.trim()) || u.trim().startsWith('/images/')) && u.length <= 600 ? u.trim() : '');

/** Chuẩn hóa một CLB (từ bản gốc hoặc từ bảng) về cùng một dạng. */
export function normOrg(o, fromDb = false) {
  const name = String((o && o.name) || '').trim();
  if (!name) return null;
  return {
    id: fromDb ? String(o.id) : `seed-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    field: String((o && o.field) || '').trim(),
    logo: safeImg(fromDb ? o.logo_url : o.logo),
    href: safeHttps(o.href),
    desc: String((fromDb ? o.description : o.desc) || '').trim(),
    recruiting: Boolean(o.recruiting),
    permissionOk: Boolean(fromDb ? o.permission_ok : o.permissionOk),
    sort: Number(o.sort) || 0,
    fromDb,
  };
}

/** Có dòng trong bảng (kể cả đã ẩn hết) thì bảng là nguồn chính: Ban Điều hành đã quản lý danh sách. Chưa có dòng nào thì dùng bản gốc. */
export function mergeTrustedOrgs(rows, seed = TRUSTED_ORGS_SEED) {
  const dbRows = Array.isArray(rows) ? rows : [];
  if (dbRows.length > 0) {
    return dbRows
      .filter((r) => r && r.visible !== false)
      .map((r) => normOrg(r, true))
      .filter(Boolean)
      .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  }
  return seed.map((o) => normOrg(o, false)).filter(Boolean).sort((a, b) => a.sort - b.sort);
}

/** Dòng để nhập bản gốc vào bảng (lần đầu Ban Điều hành chỉnh danh sách). */
export function seedRowsForDb(seed = TRUSTED_ORGS_SEED) {
  return seed
    .map((o) => normOrg(o, false))
    .filter(Boolean)
    .map((o) => ({
      name: o.name.slice(0, 160),
      field: o.field,
      logo_url: o.logo || null,
      href: o.href || null,
      description: o.desc,
      recruiting: o.recruiting,
      visible: true,
      permission_ok: false,
      source: 'ScholarBridge ClubList',
      sort: o.sort,
    }));
}

/* ------------------------------------------------------------------ Hành trình */

export function normJourney(e, fromDb = false) {
  if (!e || !e.id) return null;
  const date = String((fromDb ? e.happened_on : e.happenedOn) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return {
    id: String(e.id),
    happenedOn: date,
    approx: Boolean(e.approx),
    kind: String(e.kind || 'other'),
    amount: Math.max(0, Number(e.amount) || 0),
    meals: Math.max(0, Number(e.meals) || 0),
    title: e.title || { vi: '', en: '', zh: '' },
    note: e.note || null,
    gifts: e.gifts || null,
    campaignId: fromDb ? e.campaign_id || '' : e.campaignId || '',
    visible: e.visible !== false,
  };
}

/** Bảng ghi đè bản gốc theo `id`; dòng ẩn (visible=false) thì bỏ khỏi biểu đồ. */
export function mergeJourney(rows, seed = JOURNEY_SEED) {
  const map = new Map();
  seed.forEach((e) => {
    const n = normJourney(e, false);
    if (n) map.set(n.id, n);
  });
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    const n = normJourney(r, true);
    if (n) map.set(n.id, n);
  });
  return [...map.values()].filter((e) => e.visible).sort((a, b) => a.happenedOn.localeCompare(b.happenedOn));
}

const monthKey = (iso) => iso.slice(0, 7);

/** Danh sách tháng liên tiếp từ tháng đầu đến tháng cuối (kể cả tháng trống) để cột không bị "nhảy cóc". */
export function monthRange(from, to) {
  const out = [];
  let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  let guard = 0;
  while ((y < ty || (y === ty && m <= tm)) && guard < 240) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return out;
}

/**
 * Gom theo tháng cho biểu đồ cột.
 * Mỗi cột: { month, amount, meals, count, approx, items }.  `approx` = true nếu CÓ mục ước lượng trong tháng (cột nét đứt, nhãn "khoảng").
 * @param {'amount'|'meals'|'count'} metric dùng để chọn "cột cao nhất" (chỉ để tiện chọn thang đo ở giao diện)
 */
export function journeyByMonth(entries, { today = '' } = {}) {
  if (!entries.length) return { months: [], max: { amount: 0, meals: 0, count: 0 } };
  const first = monthKey(entries[0].happenedOn);
  const lastEntry = monthKey(entries[entries.length - 1].happenedOn);
  const last = today && monthKey(today) > lastEntry ? monthKey(today) : lastEntry;
  const map = new Map(monthRange(first, last).map((m) => [m, { month: m, amount: 0, meals: 0, count: 0, approx: false, items: [] }]));
  entries.forEach((e) => {
    const b = map.get(monthKey(e.happenedOn));
    if (!b) return;
    b.amount += e.amount;
    b.meals += e.meals;
    b.count += 1;
    if (e.approx) b.approx = true;
    b.items.push(e);
  });
  const months = [...map.values()];
  return {
    months,
    max: {
      amount: Math.max(0, ...months.map((m) => m.amount)),
      meals: Math.max(0, ...months.map((m) => m.meals)),
      count: Math.max(0, ...months.map((m) => m.count)),
    },
  };
}

/* ------------------------------------------------------------------ Biểu đồ cột Hành trình */

export const JOURNEY_METRICS = ['amount', 'meals', 'count'];

/** "2024-12" -> "12/24". */
export function monthLabel(month) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
  return m ? `${m[2]}/${m[1].slice(2)}` : String(month || '');
}

/**
 * Chuẩn bị cột cho biểu đồ: chiều cao theo % của giá trị lớn nhất (cột > 0 luôn cao tối thiểu 6% để nhìn thấy).
 * @returns {{month:string,label:string,value:number,pct:number,approx:boolean,count:number,items:object[]}[]}
 */
export function chartBars(months, metric = 'amount') {
  const key = JOURNEY_METRICS.includes(metric) ? metric : 'amount';
  const list = Array.isArray(months) ? months : [];
  const max = Math.max(0, ...list.map((m) => Number(m[key]) || 0));
  return list.map((m) => {
    const value = Number(m[key]) || 0;
    return {
      month: m.month,
      label: monthLabel(m.month),
      value,
      pct: max > 0 && value > 0 ? Math.max(6, Math.round((value / max) * 100)) : 0,
      approx: Boolean(m.approx),
      count: m.count || 0,
      items: m.items || [],
    };
  });
}
