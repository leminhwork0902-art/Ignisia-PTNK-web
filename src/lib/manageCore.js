/*
 * Phần thuần của trang "Quản lý nội dung" (/quan-ly): kiểm tra dữ liệu trước khi ghi, ghi / xóa / khôi phục qua `client`
 * Supabase (truyền từ ngoài để kiểm thử bằng bản giả), gom thống kê, diễn giải nhật ký.
 * Quyền thật nằm ở RLS (supabase/dot-10.sql, dot-10b.sql); ở đây chỉ kiểm tra dữ liệu và diễn giải kết quả.
 */
import { pickText } from './contentCore.js';

export const MANAGE_TABS = [
  { id: 'sections', label: ['Nội dung các trang', 'Page content', '页面内容'] },
  { id: 'faq', label: ['Câu hỏi thường gặp', 'FAQ', '常见问题'] },
  { id: 'notes', label: ['Ghi chú cho Bé Lửa', 'Notes for Bé Lửa', '小火苗笔记'] },
  { id: 'orgs', label: ['Tổ chức tin tưởng', 'Trusted organisations', '信任的组织'] },
  { id: 'journey', label: ['Hành trình', 'Journey', '历程'] },
  { id: 'notices', label: ['Thông báo', 'Notices', '通知'] },
  { id: 'newsletter', label: ['Bản tin', 'Newsletter', '简报'] },
  { id: 'sponsors', label: ['Nhà tài trợ', 'Sponsors', '赞助商'] },
  { id: 'qna', label: ['Hộp hỏi đáp', 'Q&A inbox', '问答收件箱'] },
  { id: 'companions', label: ['Trang đồng hành', 'Fundraising pages', '同行页面'] },
  { id: 'audit', label: ['Nhật ký thay đổi', 'Audit log', '变更日志'] },
  { id: 'trash', label: ['Thùng rác', 'Trash', '回收站'] },
  { id: 'stats', label: ['Thống kê', 'Statistics', '统计'] },
  { id: 'monitor', label: ['Giám sát', 'Monitoring', '监控'] },
  { id: 'errors', label: ['Lỗi kỹ thuật', 'Technical errors', '技术错误'], devOnly: true },
];

export function visibleTabs({ dev = false } = {}) {
  return MANAGE_TABS.filter((t) => !t.devOnly || dev);
}

const clip = (v, n) => String(v == null ? '' : v).replace(/\s+$/g, '').slice(0, n);
const trimClip = (v, n) => clip(String(v == null ? '' : v).trim(), n);

/** "Ủng hộ bằng cách nào?" -> "ung-ho-bang-cach-nao" (không trùng các mã đã có). */
export function slugId(text, taken = new Set(), max = 60) {
  const base =
    String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, max)
      .replace(/-+$/g, '') || 'muc';
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i += 1) {
    const cand = `${base.slice(0, max - String(i).length - 1)}-${i}`;
    if (!taken.has(cand)) return cand;
  }
  return `${base}-${Date.now()}`;
}

const triple = (v, n) => {
  const o = v && typeof v === 'object' ? v : { vi: v };
  return { vi: trimClip(o.vi, n), en: trimClip(o.en, n), zh: trimClip(o.zh, n) };
};

const STATUSES = ['published', 'draft', 'hidden'];
const AUDIENCES = ['public', 'member'];
const safeLink = (v) => {
  const s = String(v == null ? '' : v).trim();
  return /^\/(?!\/)[\w\-./?=&%#]*$/.test(s) ? s.slice(0, 200) : '';
};

/** @returns {{ok:true,row:object}|{ok:false,error:string}} */
export function cleanFaqRow(input, { taken = new Set(), isNew = true } = {}) {
  const q = triple(input && input.q, 300);
  const a = triple(input && input.a, 3000);
  if (!q.vi) return { ok: false, error: 'q_empty' };
  if (!a.vi) return { ok: false, error: 'a_empty' };
  const id = isNew ? slugId((input && input.id) || q.vi, taken, 80) : trimClip(input && input.id, 80);
  if (!id) return { ok: false, error: 'id_empty' };
  const kwIn = (input && input.kw) || {};
  const kw = {};
  ['vi', 'en', 'zh'].forEach((l) => {
    const raw = Array.isArray(kwIn[l]) ? kwIn[l] : String(kwIn[l] || '').split(/[,;\n]/);
    const list = raw.map((s) => String(s).trim()).filter(Boolean).slice(0, 20).map((s) => s.slice(0, 60));
    if (list.length) kw[l] = list;
  });
  return {
    ok: true,
    row: {
      id,
      category: trimClip(input && input.category, 40) || 'general',
      q,
      a,
      kw,
      link: safeLink(input && input.link) || null,
      audience: AUDIENCES.includes(input && input.audience) ? input.audience : 'public',
      status: STATUSES.includes(input && input.status) ? input.status : 'published',
      sort: Number.isFinite(Number(input && input.sort)) ? Math.round(Number(input.sort)) : 0,
    },
  };
}

export function cleanNoteRow(input) {
  const title = trimClip(input && input.title, 160);
  const body = trimClip(input && input.body, 4000);
  if (!title) return { ok: false, error: 'title_empty' };
  if (!body) return { ok: false, error: 'body_empty' };
  return {
    ok: true,
    row: {
      title,
      body,
      audience: AUDIENCES.includes(input && input.audience) ? input.audience : 'public',
      status: STATUSES.includes(input && input.status) ? input.status : 'published',
      sort: Number.isFinite(Number(input && input.sort)) ? Math.round(Number(input.sort)) : 0,
    },
  };
}

const JOURNEY_KINDS = ['workshop', 'meals', 'visit', 'support', 'publication', 'milestone', 'other'];

export function cleanJourneyRow(input, { taken = new Set(), isNew = true } = {}) {
  const title = triple(input && input.title, 200);
  if (!title.vi) return { ok: false, error: 'title_empty' };
  const date = String((input && input.happened_on) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return { ok: false, error: 'date_bad' };
  const n = (v) => Math.max(0, Math.round(Number(v) || 0));
  const note = triple(input && input.note, 1000);
  const gifts = triple(input && input.gifts, 400);
  const hasNote = note.vi || note.en || note.zh;
  const hasGifts = gifts.vi || gifts.en || gifts.zh;
  const id = isNew ? slugId((input && input.id) || `${title.vi}-${date}`, taken, 80) : trimClip(input && input.id, 80);
  return {
    ok: true,
    row: {
      id,
      happened_on: date,
      approx: Boolean(input && input.approx),
      title,
      kind: JOURNEY_KINDS.includes(input && input.kind) ? input.kind : 'other',
      amount: n(input && input.amount),
      meals: n(input && input.meals),
      gifts: hasGifts ? gifts : null,
      note: hasNote ? note : null,
      campaign_id: trimClip(input && input.campaign_id, 120) || null,
      visible: !(input && input.visible === false),
      sort: Number.isFinite(Number(input && input.sort)) ? Math.round(Number(input.sort)) : 0,
    },
  };
}
export { JOURNEY_KINDS };

const httpsOrLocal = (v) => {
  const s = String(v == null ? '' : v).trim();
  return /^(https:\/\/|\/images\/)/i.test(s) && s.length <= 600 ? s : '';
};

export function cleanOrgRow(input) {
  const name = trimClip(input && input.name, 160);
  if (!name) return { ok: false, error: 'name_empty' };
  const href = String((input && input.href) || '').trim();
  return {
    ok: true,
    row: {
      name,
      field: trimClip(input && input.field, 60) || null,
      logo_url: httpsOrLocal(input && input.logo_url) || null,
      href: /^https:\/\//i.test(href) && href.length <= 600 ? href : null,
      description: trimClip(input && input.description, 400) || null,
      recruiting: Boolean(input && input.recruiting),
      visible: !(input && input.visible === false),
      permission_ok: Boolean(input && input.permission_ok),
      sort: Number.isFinite(Number(input && input.sort)) ? Math.round(Number(input.sort)) : 0,
    },
  };
}

const NOTICE_KINDS = ['info', 'campaign', 'post', 'transaction', 'update'];

/** Thông báo gửi tới mọi người xem trên web (chuông). target = null thì gửi tất cả. */
export function cleanNoticeRow(input) {
  const title = triple(input && input.title, 120);
  if (!title.vi) return { ok: false, error: 'title_empty' };
  const body = triple(input && input.body, 300);
  const hasBody = body.vi || body.en || body.zh;
  // Ô EN / ZH trống thì dùng bản tiếng Việt để mọi người vẫn đọc được.
  const fill = (t) => ({ vi: t.vi, en: t.en || t.vi, zh: t.zh || t.vi });
  const link = safeLink(input && input.link);
  const tt = input && input.target_type === 'campaign' && input.target_id ? 'campaign' : null;
  return {
    ok: true,
    row: {
      kind: NOTICE_KINDS.includes(input && input.kind) ? input.kind : 'info',
      title: fill(title),
      body: hasBody ? fill(body) : null,
      link: link || null,
      target_type: tt,
      target_id: tt ? trimClip(input.target_id, 120) : null,
    },
  };
}

/* ---------------------------------------------------------------- thao tác ghi */

const errKey = (error) => {
  const msg = String((error && (error.message || error.details)) || '');
  if (error && (error.code === '42501' || /row-level security|permission denied/i.test(msg))) return 'denied';
  if (error && (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache|could not find the table/i.test(msg))) return 'missing';
  if (error && (error.code === '23505' || /duplicate key/i.test(msg))) return 'duplicate';
  if (error && (error.code === '23514' || /violates check/i.test(msg))) return 'invalid';
  return 'other';
};
export const manageErrorKey = errKey;

export async function listRows(client, table, { order = null, ascending = true, limit = 500, select = '*' } = {}) {
  if (!client) return { ok: false, error: 'missing', rows: [] };
  try {
    let q = client.from(table).select(select);
    if (order) q = q.order(order, { ascending });
    const { data, error } = await q.limit(limit);
    if (error) return { ok: false, error: errKey(error), rows: [] };
    return { ok: true, rows: Array.isArray(data) ? data : [] };
  } catch {
    return { ok: false, error: 'other', rows: [] };
  }
}

/** Thêm mới (insert) hoặc cập nhật (update theo khóa). RLS chặn người không đủ quyền. */
export async function saveRow(client, table, row, { isNew, key = 'id' } = {}) {
  if (!client) return { ok: false, error: 'missing' };
  try {
    if (isNew) {
      const { error } = await client.from(table).insert(row);
      return error ? { ok: false, error: errKey(error) } : { ok: true };
    }
    const { id, ...rest } = row;
    const k = key === 'id' ? id : row[key];
    const patch = key === 'id' ? rest : row;
    const { data, error } = await client.from(table).update(patch).eq(key, k).select(key);
    if (error) return { ok: false, error: errKey(error) };
    if (Array.isArray(data) && data.length === 0) return { ok: false, error: 'denied' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'other' };
  }
}

export async function removeRow(client, table, value, key = 'id') {
  if (!client) return { ok: false, error: 'missing' };
  try {
    // .select(key): RLS chặn thì Supabase trả 0 dòng mà không báo lỗi, nên đếm dòng để không báo "đã xóa" oan.
    const { data, error } = await client.from(table).delete().eq(key, value).select(key);
    if (error) return { ok: false, error: errKey(error) };
    if (Array.isArray(data) && data.length === 0) return { ok: false, error: 'denied' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'other' };
  }
}

export async function restoreTrash(client, id) {
  if (!client || !id) return { ok: false, error: 'missing' };
  try {
    const { data, error } = await client.rpc('restore_deleted_item', { p_id: id });
    if (error) return { ok: false, error: errKey(error), message: String(error.message || '') };
    return { ok: true, result: data };
  } catch {
    return { ok: false, error: 'other' };
  }
}

/** Gửi thông báo đẩy qua /api/push-send. Trả { ok, sent, failed, ... } hoặc { ok:false, error, message }. */
export async function sendPush({ fetchImpl = typeof fetch === 'function' ? fetch : null, token, title, body, url = '/' } = {}) {
  if (!fetchImpl) return { ok: false, error: 'missing' };
  if (!token) return { ok: false, error: 'no_session' };
  try {
    const res = await fetchImpl('/api/push-send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, body, url }),
    });
    const json = await res.json().catch(() => null);
    if (res.status === 503) return { ok: false, error: 'no_vapid', message: (json && json.error) || '' };
    if (!res.ok || !json || !json.ok) return { ok: false, error: 'server', message: (json && json.error) || '' };
    return { ok: true, sent: json.sent || 0, failed: json.failed || 0, removed: json.removed || 0, skipped: json.skipped || 0 };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/* ---------------------------------------------------------------- đọc & diễn giải */

/** Cộng dồn site_stats theo loại: tổng và các khóa nổi bật (mới nhất `days` ngày). */
export function summarizeStats(rows, { days = 30, today = '' } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  const lastDay = today || list.reduce((m, r) => (String(r.day) > m ? String(r.day) : m), '');
  const cutoff = lastDay ? new Date(Date.parse(`${lastDay}T00:00:00Z`) - (days - 1) * 86400000).toISOString().slice(0, 10) : '';
  const byKind = {};
  const byDay = {};
  list.forEach((r) => {
    const day = String(r.day).slice(0, 10);
    if (cutoff && day < cutoff) return;
    const n = Math.max(0, Number(r.n) || 0);
    const kind = String(r.kind || '');
    const k = (byKind[kind] = byKind[kind] || { total: 0, keys: new Map() });
    k.total += n;
    if (r.key) k.keys.set(r.key, (k.keys.get(r.key) || 0) + n);
    if (kind === 'visit') byDay[day] = (byDay[day] || 0) + n;
  });
  const out = {};
  Object.keys(byKind).forEach((kind) => {
    out[kind] = {
      total: byKind[kind].total,
      top: [...byKind[kind].keys.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(([key, n]) => ({ key, n })),
    };
  });
  return { kinds: out, visitsByDay: Object.keys(byDay).sort().map((day) => ({ day, n: byDay[day] })) };
}

const OPS = { INSERT: ['Thêm', 'Added', '新增'], UPDATE: ['Sửa', 'Edited', '修改'], DELETE: ['Xóa', 'Deleted', '删除'], ASSIGN: ['Gán chiến dịch', 'Assigned campaign', '分配项目'] };
const TABLE_NAMES = {
  site_content: ['nội dung trang', 'page content', '页面内容'],
  faq: ['câu hỏi thường gặp', 'FAQ', '常见问题'],
  bot_notes: ['ghi chú Bé Lửa', 'bot note', '机器人笔记'],
  trusted_orgs: ['tổ chức tin tưởng', 'trusted org', '信任的组织'],
  journey_entries: ['hành trình', 'journey', '历程'],
  site_notices: ['thông báo', 'notice', '通知'],
  campaigns: ['chiến dịch', 'campaign', '项目'],
  social_posts: ['bài đăng', 'post', '帖子'],
  org_members: ['nhân sự', 'member', '成员'],
  club_schedule: ['lịch CLB', 'schedule', '日程'],
  transactions: ['giao dịch', 'transaction', '交易'],
  campaign_qna: ['hỏi đáp chiến dịch', 'campaign Q&A', '项目问答'],
  companions: ['trang đồng hành', 'fundraising page', '同行页面'],
  campaign_updates: ['nhật ký chiến dịch', 'campaign journal', '项目动态'],
  newsletter_subscribers: ['người đăng ký bản tin', 'newsletter subscriber', '简报订阅者'],
  sponsor_inquiries: ['lời nhắn nhà tài trợ', 'sponsor inquiry', '赞助商留言'],
};
const idx = (lang) => (lang === 'en' ? 1 : lang === 'zh' ? 2 : 0);

export function tableName(tbl, lang = 'vi') {
  const t = TABLE_NAMES[tbl];
  return t ? t[idx(lang)] : String(tbl || '');
}

/** Một dòng nhật ký -> câu đọc được: "Sửa · nội dung trang · intro.lead". */
export function formatAudit(row, lang = 'vi') {
  const op = OPS[row && row.op] || [row && row.op, row && row.op, row && row.op];
  return {
    when: String((row && row.at) || '').replace('T', ' ').slice(0, 16),
    who: String((row && row.actor_email) || '—'),
    what: [op[idx(lang)], tableName(row && row.tbl, lang), row && row.key ? String(row.key) : ''].filter(Boolean).join(' · '),
  };
}

/** Tiêu đề dễ nhận của một mục trong thùng rác. */
export function trashLabel(item, lang = 'vi') {
  const d = (item && item.row_data) || {};
  const text = d.title ? pickText(d.title, lang) || d.title : d.name || d.fullName || d.note || d.sender || d.id || item?.row_id || '';
  return `${tableName(item && item.tbl, lang)}: ${String(typeof text === 'string' ? text : '').slice(0, 80) || '—'}`;
}

/** Ngày còn lại trước khi mục trong thùng rác tự xóa (30 ngày). */
export function trashDaysLeft(item, now = Date.now()) {
  const t = Date.parse(item && item.deleted_at);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, 30 - Math.floor((now - t) / 86400000));
}

/* ---------------------------------------------------------------- nhập bản gốc vào bảng (lần sửa đầu tiên) */

// Cùng quy tắc với scripts/gen-faq-sql.mjs để dòng nhập từ web giống hệt dòng nhập bằng SQL.
const CAT_LINK = { about: '/gioi-thieu', history: '/gioi-thieu', recruit: '/gioi-thieu', departments: '/gioi-thieu', donate: '/sao-ke', campaigns: '/chien-dich' };

export function faqEntryToRow(e, i = 0) {
  return {
    id: String(e.id),
    category: String(e.cat || 'general'),
    q: e.q,
    a: e.a,
    kw: e.kw && typeof e.kw === 'object' ? e.kw : e.kw ? { vi: [String(e.kw)] } : {},
    link: CAT_LINK[e.cat] || null,
    audience: e.audience === 'member' ? 'member' : 'public',
    status: 'published',
    sort: (i + 1) * 10,
  };
}

/**
 * Web đọc câu hỏi từ bảng `faq` NẾU bảng có dòng, nếu không thì dùng bộ gốc trong mã. Vì vậy thêm một câu vào bảng đang trống
 * sẽ làm cả bộ gốc biến mất. Hàm này nhập bộ gốc vào bảng trước khi sửa lần đầu. Trả { ok, imported }.
 */
export async function ensureFaqSeeded(client, seedEntries) {
  if (!client) return { ok: false, error: 'missing' };
  try {
    const { data, error } = await client.from('faq').select('id').limit(1);
    if (error) return { ok: false, error: errKey(error) };
    if (Array.isArray(data) && data.length > 0) return { ok: true, imported: 0 };
    const rows = (seedEntries || []).map(faqEntryToRow);
    for (let i = 0; i < rows.length; i += 100) {
      const { error: e } = await client.from('faq').insert(rows.slice(i, i + 100));
      if (e) return { ok: false, error: errKey(e), imported: i };
    }
    return { ok: true, imported: rows.length };
  } catch {
    return { ok: false, error: 'other' };
  }
}

/** Tương tự cho `trusted_orgs` (web dùng bảng nếu có dòng, nếu không thì dùng bản gốc). */
export async function ensureOrgsSeeded(client, seedRows) {
  if (!client) return { ok: false, error: 'missing' };
  try {
    const { data, error } = await client.from('trusted_orgs').select('id').limit(1);
    if (error) return { ok: false, error: errKey(error) };
    if (Array.isArray(data) && data.length > 0) return { ok: true, imported: 0 };
    const { error: e } = await client.from('trusted_orgs').insert(seedRows || []);
    return e ? { ok: false, error: errKey(e) } : { ok: true, imported: (seedRows || []).length };
  } catch {
    return { ok: false, error: 'other' };
  }
}

/** Ghi đè theo khóa (dùng cho Hành trình: bản sửa của một mục gốc ghi vào cùng `id`). */
export async function upsertRow(client, table, row, onConflict = 'id') {
  if (!client) return { ok: false, error: 'missing' };
  try {
    const { data, error } = await client.from(table).upsert(row, { onConflict }).select(onConflict);
    if (error) return { ok: false, error: errKey(error) };
    if (Array.isArray(data) && data.length === 0) return { ok: false, error: 'denied' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'other' };
  }
}

/** Danh sách Hành trình cho trang quản lý: mọi mục gốc + mọi dòng trong bảng (kể cả đang ẩn), trộn theo `id`; mới nhất trước. */
export function journeyAdminList(dbRows, seed) {
  const map = new Map();
  (seed || []).forEach((e) => {
    if (!e || !e.id) return;
    map.set(String(e.id), {
      id: String(e.id),
      happened_on: e.happenedOn,
      approx: Boolean(e.approx),
      title: e.title,
      kind: e.kind || 'other',
      amount: e.amount || 0,
      meals: e.meals || 0,
      gifts: e.gifts || null,
      note: e.note || null,
      campaign_id: e.campaignId || '',
      visible: true,
      sort: 0,
      source: 'seed',
    });
  });
  (dbRows || []).forEach((r) => {
    if (!r || !r.id) return;
    map.set(String(r.id), { ...r, id: String(r.id), happened_on: String(r.happened_on || '').slice(0, 10), source: 'db' });
  });
  return [...map.values()].sort((a, b) => String(b.happened_on).localeCompare(String(a.happened_on)));
}
