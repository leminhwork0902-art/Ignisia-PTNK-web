// Lịch công khai của CLB (định dạng .ics) để đăng ký một lần trên điện thoại / Google Calendar / Outlook:
// lịch sinh hoạt (bảng club_schedule) và các chiến dịch có ngày sự kiện. Chỉ gồm dữ liệu mà trang /thoi-khoa-bieu và
// /chien-dich vốn đã công khai; đọc bằng khóa anon (RLS), không dùng service_role và không có thông tin cá nhân.
import { buildCalendarFeed, originFromHeaders } from '../src/lib/seoFeeds.js';

async function get(url, anon, path) {
  try {
    const r = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d) ? d : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anon) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).send('Calendar is not configured.');
  }
  const from = new Date(Date.now() + 7 * 3600 * 1000 - 14 * 86400000).toISOString().slice(0, 10);
  const [schedule, campaigns, settings] = await Promise.all([
    get(url, anon, `club_schedule?select=id,title,date,start_time,end_time,location,department,status,description&date=gte.${from}&order=date.asc&limit=300`),
    get(url, anon, 'campaigns?select=id,code,title,location&limit=200'),
    get(url, anon, 'club_settings?select=config&id=eq.default&limit=1'),
  ]);
  if (schedule === null && campaigns === null) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).send('Calendar is temporarily unavailable.');
  }
  const cfg = settings && settings[0] && settings[0].config && typeof settings[0].config === 'object' ? settings[0].config : {};
  const { text } = buildCalendarFeed({
    schedule: schedule || [],
    campaigns: campaigns || [],
    details: cfg.campaignDetailsById || {},
    addressById: cfg.scheduleAddressById || {},
    origin: originFromHeaders(req.headers),
    fromDate: from,
  });
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="ignisia-ptnk.ics"');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).send(text);
}
