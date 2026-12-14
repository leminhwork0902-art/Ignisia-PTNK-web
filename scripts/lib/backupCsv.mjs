/*
 * Phần lõi của scripts/backup-csv.mjs: danh sách bảng, tải từng trang qua PostgREST và đổi sang CSV.
 * Tách riêng để kiểm thử bằng fetch giả, không cần mạng và không cần khóa thật.
 */
import { buildCsv } from '../../src/lib/csv.js';

export const PAGE_SIZE = 1000;

/** Bảng không có dữ liệu cá nhân: sao lưu mặc định. `select` ghi rõ cột để không kéo cột riêng tư (ví dụ mã số học sinh). */
export const PUBLIC_TABLES = [
  { table: 'campaigns', order: 'id' },
  { table: 'transactions', order: 'transaction_id' },
  { table: 'club_settings', order: 'id' },
  { table: 'club_schedule', order: 'id' },
  { table: 'social_posts', order: 'id' },
  { table: 'faq', order: 'id' },
  { table: 'bot_notes', order: 'id' },
  { table: 'trusted_orgs', order: 'id' },
  { table: 'journey_entries', order: 'id' },
  {
    table: 'org_members',
    order: 'id',
    select: 'id,department,role,secondary_role',
  },
];

/** Bảng có dữ liệu cá nhân hoặc nội bộ: chỉ sao lưu khi có cờ --with-private. Thư mục đích phải chỉ Ban Điều hành xem được. */
export const PRIVATE_TABLES = [
  { table: 'org_members', order: 'id', file: 'org_members_day_du' },
  { table: 'club_access_config', order: 'id' },
  { table: 'newsletter_subscribers', order: 'created_at' },
  { table: 'sponsor_inquiries', order: 'created_at' },
  { table: 'club_questions', order: 'created_at' },
  { table: 'club_tasks', order: 'id' },
  { table: 'task_submissions', order: 'id' },
  { table: 'proposals', order: 'id' },
  { table: 'admin_audit', order: 'id' },
  { table: 'site_notices', order: 'id' },
];

export function tablesFor({ withPrivate = false, only = null } = {}) {
  const all = withPrivate ? [...PUBLIC_TABLES.filter((t) => t.table !== 'org_members'), ...PRIVATE_TABLES] : PUBLIC_TABLES;
  if (!only || !only.length) return all;
  const want = new Set(only);
  return all.filter((t) => want.has(t.table));
}

/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD, dùng đặt tên thư mục. */
export function dayVn(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Chỉ nhận địa chỉ https; bỏ dấu / cuối. Trả chuỗi rỗng nếu không hợp lệ. */
export function cleanBaseUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  return /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(s) ? s : '';
}

const cellOf = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

/** Danh sách đối tượng thành CSV (có BOM cho Excel). Cột lấy theo thứ tự xuất hiện đầu tiên của mọi dòng. */
export function rowsToCsv(rows) {
  const headers = [];
  const seen = new Set();
  for (const r of rows) {
    for (const k of Object.keys(r || {})) {
      if (!seen.has(k)) {
        seen.add(k);
        headers.push(k);
      }
    }
  }
  return buildCsv(headers, rows.map((r) => headers.map((h) => cellOf(r ? r[h] : ''))));
}

/** Thông báo lỗi ngắn, không bao giờ chứa khóa hay tiêu đề yêu cầu. */
function failure(table, res, bodyText) {
  let detail;
  try {
    const j = JSON.parse(bodyText);
    detail = [j.code, j.message].filter(Boolean).join(': ');
  } catch {
    detail = String(bodyText || '').slice(0, 120);
  }
  return `${table}: HTTP ${res.status}${detail ? ` (${detail.replace(/\s+/g, ' ').slice(0, 160)})` : ''}`;
}

/**
 * Tải toàn bộ một bảng, từng trang PAGE_SIZE dòng.
 * @returns {{ok:true, rows:object[]} | {ok:false, skipped:boolean, error:string}}
 */
export async function fetchAllRows({ fetchImpl = fetch, baseUrl, key, table, select = '*', order = 'id', pageSize = PAGE_SIZE, maxPages = 500 }) {
  const rows = [];
  for (let page = 0; page < maxPages; page += 1) {
    const from = page * pageSize;
    const url = `${baseUrl}/rest/v1/${encodeURIComponent(table)}?select=${encodeURIComponent(select)}&order=${encodeURIComponent(order)}.asc`;
    let res;
    try {
      res = await fetchImpl(url, {
        headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + pageSize - 1}`, 'Range-Unit': 'items', Accept: 'application/json' },
      });
    } catch (e) {
      return { ok: false, skipped: false, error: `${table}: không kết nối được (${String((e && e.code) || (e && e.name) || 'lỗi mạng')})` };
    }
    const text = await res.text();
    if (res.status === 404 || /PGRST20[0-9]|42P01/.test(text)) return { ok: false, skipped: true, error: `${table}: bảng chưa có, bỏ qua` };
    if (!res.ok && res.status !== 206) return { ok: false, skipped: false, error: failure(table, res, text) };
    let part;
    try {
      part = JSON.parse(text);
    } catch {
      return { ok: false, skipped: false, error: `${table}: phản hồi không phải JSON` };
    }
    if (!Array.isArray(part)) return { ok: false, skipped: false, error: `${table}: phản hồi không phải danh sách` };
    rows.push(...part);
    if (part.length < pageSize) return { ok: true, rows };
  }
  return { ok: false, skipped: false, error: `${table}: quá ${maxPages} trang, dừng lại để tránh vòng lặp` };
}
