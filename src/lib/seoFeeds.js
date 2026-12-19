/*
 * Sơ đồ trang (sitemap) và lịch .ics công khai, tạo ở máy chủ cho api/sitemap.js và api/calendar.js.
 * Chạy được cả trong Node lẫn bài kiểm tra: không import gì ngoài tệp .js. Không có thông tin cá nhân nào đi qua đây:
 * chỉ dùng dữ liệu mà trang /thoi-khoa-bieu và /chien-dich vốn đã công khai.
 */

export const KNOWN_HOSTS = ['ignisia-ptnk.org', 'www.ignisia-ptnk.org', 'ignisia-ptnk-web.vercel.app'];
export const DEFAULT_ORIGIN = 'https://ignisia-ptnk-web.vercel.app';

/** Các trang công khai (đúng bằng danh sách trong public/sitemap.xml và public/sitemap-org.xml; `npm test` báo nếu lệch). */
export const SITEMAP_PATHS = [
  '/',
  '/chien-dich',
  '/sao-ke',
  '/ban-do-thien-nguyen',
  '/thoi-khoa-bieu',
  '/mang-xa-hoi',
  '/ve-ignisia',
  '/gioi-thieu',
  '/hoi-dap',
  '/nha-tai-tro',
  '/dong-hanh',
  '/to-chuc-tin-tuong',
  '/tai-khoan-thien-nguyen',
];

/** Tên miền người xem đang mở nếu là tên miền của CLB, ngược lại dùng tên miền mặc định (chống giả header Host). */
export function originFromHeaders(headers = {}) {
  const raw = String(headers['x-forwarded-host'] || headers.host || '');
  const host = raw.split(',')[0].trim().toLowerCase();
  return KNOWN_HOSTS.includes(host) ? `https://${host}` : DEFAULT_ORIGIN;
}

export function campaignSlug(row) {
  return String((row && (row.code || row.id)) || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
}

const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Sơ đồ trang đầy đủ: các trang tĩnh + mỗi chiến dịch một địa chỉ /chien-dich/<mã>. Trùng mã chỉ giữ một. */
export function buildSitemapXml(origin, campaigns = []) {
  const base = String(origin || DEFAULT_ORIGIN).replace(/\/+$/, '');
  const seen = new Set();
  const urls = [];
  SITEMAP_PATHS.forEach((p) => {
    urls.push(`${base}${p}`);
    seen.add(p);
  });
  (Array.isArray(campaigns) ? campaigns : []).forEach((row) => {
    const slug = campaignSlug(row).replace(/^-+|-+$/g, '');
    if (!slug) return;
    const path = `/chien-dich/${slug}`;
    if (seen.has(path)) return;
    seen.add(path);
    urls.push(`${base}${path}`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url>\n    <loc>${xmlEsc(u)}</loc>\n  </url>`)
    .join('\n')}\n</urlset>\n`;
}

/* ------------------------------------------------------------------ lịch .ics */

const VN_OFFSET_MS = 7 * 3600 * 1000;
const pad = (n) => String(n).padStart(2, '0');
const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

function parseHm(v) {
  const m = String(v || '').match(/(\d{1,2})\s*(?::|h|g)\s*(\d{2})?/i);
  if (!m) return null;
  const h = Number(m[1]);
  const mi = m[2] ? Number(m[2]) : 0;
  return h <= 23 && mi <= 59 ? { h, mi } : null;
}

function utc(dateIso, hm) {
  const [y, mo, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d, hm.h, hm.mi) - VN_OFFSET_MS);
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00Z`;
}

function dayStamp(dateIso, plus = 0) {
  const [y, mo, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d + plus));
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}`;
}

const icsEsc = (v) => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\;').replace(/,/g, '\\,');

function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of Array.from(line)) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + b > limit) {
      out.push(cur);
      cur = ch;
      bytes = b;
    } else {
      cur += ch;
      bytes += b;
    }
  }
  out.push(cur);
  return out.join('\r\n ');
}

function vevent(ev, stamp, origin) {
  const start = parseHm(ev.startTime);
  const end = parseHm(ev.endTime);
  const lines = ['BEGIN:VEVENT', `UID:${String(ev.uid).replace(/[^A-Za-z0-9_.-]+/g, '-')}@ignisia-ptnk`, `DTSTAMP:${stamp}`];
  if (start) {
    lines.push(`DTSTART:${utc(ev.date, start)}`);
    const endOk = end && (end.h > start.h || (end.h === start.h && end.mi > start.mi));
    const e = endOk ? end : { h: Math.min(23, start.h + 2), mi: start.h + 2 > 23 ? 59 : start.mi };
    lines.push(`DTEND:${utc(ev.date, e)}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${dayStamp(ev.date)}`, `DTEND;VALUE=DATE:${dayStamp(ev.date, 1)}`);
  }
  lines.push(`SUMMARY:${icsEsc(ev.title)}`);
  if (ev.location) lines.push(`LOCATION:${icsEsc(ev.location)}`);
  const desc = [ev.description, ev.path ? `${origin}${ev.path}` : ''].filter(Boolean).join('\n\n');
  if (desc) lines.push(`DESCRIPTION:${icsEsc(desc)}`);
  if (ev.path) lines.push(`URL:${origin}${ev.path}`);
  lines.push('END:VEVENT');
  return lines;
}

/**
 * Lịch công khai của CLB gồm lịch sinh hoạt (club_schedule, trừ mục đã hoàn thành) và các chiến dịch có ngày sự kiện.
 * @param {{ schedule?: any[], campaigns?: any[], details?: Record<string, any>, addressById?: Record<string,string>, origin?: string, now?: Date, fromDate?: string }} o
 */
export function buildCalendarFeed({ schedule = [], campaigns = [], details = {}, addressById = {}, origin = DEFAULT_ORIGIN, now = new Date(), fromDate = '' } = {}) {
  const base = String(origin).replace(/\/+$/, '');
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const events = [];
  (Array.isArray(schedule) ? schedule : []).forEach((r) => {
    if (!r || !isIso(r.date) || r.status === 'completed' || !String(r.title || '').trim()) return;
    if (fromDate && r.date < fromDate) return;
    events.push({
      uid: `lich-${r.id || `${r.date}-${r.title}`}`,
      title: String(r.title).trim().slice(0, 160),
      date: r.date,
      startTime: r.start_time || '',
      endTime: r.end_time || '',
      location: [r.location, addressById && addressById[r.id]].filter(Boolean).join(', ').slice(0, 240),
      description: [r.department && r.department !== 'Toàn CLB' ? `Ban: ${r.department}` : '', r.description].filter(Boolean).join('\n').slice(0, 500),
      path: '/thoi-khoa-bieu',
    });
  });
  (Array.isArray(campaigns) ? campaigns : []).forEach((c) => {
    const d = details && details[c && c.id];
    if (!c || !d || !isIso(d.eventDate) || !String(c.title || '').trim()) return;
    if (fromDate && d.eventDate < fromDate) return;
    const slug = campaignSlug(c).replace(/^-+|-+$/g, '');
    events.push({
      uid: `chien-dich-${slug || c.id}`,
      title: String(c.title).trim().slice(0, 160),
      date: d.eventDate,
      startTime: d.eventTime || '',
      endTime: '',
      location: String(d.eventAddress || c.location || '').slice(0, 240),
      description: '',
      path: slug ? `/chien-dich/${slug}` : '/chien-dich',
    });
  });
  events.sort((a, b) => a.date.localeCompare(b.date) || String(a.startTime).localeCompare(String(b.startTime)));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IGNISIA PTNK//Lich CLB//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:IGNISIA PTNK',
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
  ];
  events.forEach((e) => lines.push(...vevent(e, stamp, base)));
  lines.push('END:VCALENDAR');
  return { text: `${lines.map(fold).join('\r\n')}\r\n`, count: events.length };
}
