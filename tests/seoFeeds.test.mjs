import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_ORIGIN, SITEMAP_PATHS, buildCalendarFeed, buildSitemapXml, campaignSlug, originFromHeaders } from '../src/lib/seoFeeds.js';
import { toCampaignSlug } from '../src/lib/site.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

test('sitemap: danh sách trang tĩnh khớp hai tệp sitemap trong public/', () => {
  const vercel = locs(read('public/sitemap.xml')).map((u) => u.replace('https://ignisia-ptnk-web.vercel.app', '') || '/');
  const org = locs(read('public/sitemap-org.xml')).map((u) => u.replace('https://ignisia-ptnk.org', '') || '/');
  assert.deepEqual(vercel, SITEMAP_PATHS);
  assert.deepEqual(org, SITEMAP_PATHS);
});

test('sitemap: thêm từng chiến dịch theo đúng mã của đường dẫn trong ứng dụng, bỏ trùng và mã rỗng, che ký tự XML', () => {
  const rows = [{ id: 'c1', code: 'TTYT26' }, { id: 'c2', code: '' }, { id: 'c1', code: 'TTYT26' }, { id: '', code: '' }, { id: 'x&y<z', code: '' }, null];
  const xml = buildSitemapXml('https://ignisia-ptnk.org/', rows);
  const u = locs(xml);
  assert.ok(u.includes('https://ignisia-ptnk.org/chien-dich/ttyt26'));
  assert.ok(u.includes('https://ignisia-ptnk.org/chien-dich/c2'));
  assert.equal(u.filter((x) => x.endsWith('/ttyt26')).length, 1);
  assert.ok(u.includes('https://ignisia-ptnk.org/chien-dich/x-y-z'));
  assert.ok(!/[<>]\s*[^<>]*x&y/.test(xml));
  assert.equal(u.length, SITEMAP_PATHS.length + 3);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  rows.filter(Boolean).forEach((r) => assert.equal(campaignSlug(r), toCampaignSlug(r), 'mã chiến dịch phải giống hàm của giao diện'));
});

test('sitemap: không có chiến dịch hoặc dữ liệu hỏng vẫn trả các trang tĩnh', () => {
  assert.equal(locs(buildSitemapXml(DEFAULT_ORIGIN, null)).length, SITEMAP_PATHS.length);
  assert.equal(locs(buildSitemapXml(undefined, 'abc')).length, SITEMAP_PATHS.length);
});

test('tên miền: chỉ tin Host của CLB, giả Host khác thì dùng tên miền mặc định', () => {
  assert.equal(originFromHeaders({ host: 'ignisia-ptnk.org' }), 'https://ignisia-ptnk.org');
  assert.equal(originFromHeaders({ host: 'IGNISIA-PTNK-WEB.vercel.app' }), 'https://ignisia-ptnk-web.vercel.app');
  assert.equal(originFromHeaders({ 'x-forwarded-host': 'www.ignisia-ptnk.org, other.com', host: 'x' }), 'https://www.ignisia-ptnk.org');
  assert.equal(originFromHeaders({ host: 'evil.example.com' }), DEFAULT_ORIGIN);
  assert.equal(originFromHeaders({}), DEFAULT_ORIGIN);
});

test('robots.txt: cho phép đọc sơ đồ động trước dòng chặn /api/ và khai báo sơ đồ cho cả hai tên miền', () => {
  const r = read('public/robots.txt');
  assert.ok(r.indexOf('Allow: /api/sitemap') > -1 && r.indexOf('Allow: /api/sitemap') < r.indexOf('Disallow: /api/'));
  assert.match(r, /Sitemap: https:\/\/ignisia-ptnk\.org\/api\/sitemap/);
  assert.match(r, /Sitemap: https:\/\/ignisia-ptnk-web\.vercel\.app\/api\/sitemap/);
});

const NOW = new Date('2026-12-13T05:00:00Z');
const unfold = (t) => t.replace(/\r\n /g, '');

test('lịch .ics: giờ Việt Nam đổi sang UTC, ngày không giờ thành cả ngày, bỏ mục đã hoàn thành và ngày sai', () => {
  const { text, count } = buildCalendarFeed({
    now: NOW,
    origin: 'https://ignisia-ptnk.org',
    schedule: [
      { id: 's1', title: 'Họp Ban Truyền thông', date: '2026-12-20', start_time: '08:00', end_time: '10:30', location: 'Phòng B1', department: 'Ban Truyền thông', status: 'upcoming', description: 'Mang laptop' },
      { id: 's2', title: 'Cả ngày', date: '2026-12-21', start_time: '', end_time: '', location: '', department: 'Toàn CLB', status: 'upcoming' },
      { id: 's3', title: 'Đã xong', date: '2026-12-22', status: 'completed' },
      { id: 's4', title: 'Ngày hỏng', date: '2026-02-30', status: 'upcoming' },
      { id: 's5', title: '   ', date: '2026-12-23', status: 'upcoming' },
    ],
    addressById: { s1: '227 Nguyễn Văn Cừ' },
  });
  const t = unfold(text);
  assert.equal(count, 2);
  assert.match(t, /DTSTART:20261220T010000Z/, '08:00 giờ VN = 01:00 UTC');
  assert.match(t, /DTEND:20261220T033000Z/);
  assert.match(t, /DTSTART;VALUE=DATE:20261221/);
  assert.match(t, /DTEND;VALUE=DATE:20261222/);
  assert.match(t, /LOCATION:Phòng B1\\, 227 Nguyễn Văn Cừ/);
  assert.match(t, /DESCRIPTION:Ban: Ban Truyền thông\\nMang laptop\\n\\nhttps:\/\/ignisia-ptnk\.org\/thoi-khoa-bieu/);
  assert.doesNotMatch(t, /Đã xong|Ngày hỏng/);
  assert.match(t, /^BEGIN:VCALENDAR\r\nVERSION:2\.0/);
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.ok(text.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75), 'mỗi dòng tối đa 75 byte');
});

test('lịch .ics: chiến dịch có ngày sự kiện vào lịch, UID cố định theo mã (không đổi khi đổi tên miền)', () => {
  const args = {
    now: NOW,
    campaigns: [{ id: 'ws1', code: 'WS-SLB', title: 'Workshop Spring Lebell', location: 'TP.HCM' }, { id: 'p2', code: 'P2', title: 'Không có ngày' }],
    details: { ws1: { eventDate: '2026-12-27', eventTime: '14h00', eventAddress: 'Nhà văn hóa Thanh niên' }, p2: {} },
  };
  const a = unfold(buildCalendarFeed({ ...args, origin: 'https://ignisia-ptnk.org' }).text);
  const b = unfold(buildCalendarFeed({ ...args, origin: 'https://ignisia-ptnk-web.vercel.app' }).text);
  assert.match(a, /DTSTART:20261227T070000Z/);
  assert.match(a, /LOCATION:Nhà văn hóa Thanh niên/);
  assert.match(a, /URL:https:\/\/ignisia-ptnk\.org\/chien-dich\/ws-slb/);
  assert.doesNotMatch(a, /Không có ngày/);
  const uid = (t) => (t.match(/UID:([^\r\n]+)/) || [])[1];
  assert.equal(uid(a), uid(b));
  assert.equal(uid(a), 'chien-dich-ws-slb@ignisia-ptnk');
});

test('lịch .ics: dữ liệu rỗng hoặc sai kiểu vẫn ra lịch hợp lệ không có sự kiện; fromDate cắt các buổi đã qua', () => {
  const empty = buildCalendarFeed({ schedule: null, campaigns: 'x', details: null });
  assert.equal(empty.count, 0);
  assert.match(empty.text, /BEGIN:VCALENDAR[\s\S]*END:VCALENDAR/);
  const cut = buildCalendarFeed({ now: NOW, fromDate: '2026-12-15', schedule: [{ id: 'a', title: 'Cũ', date: '2026-12-10' }, { id: 'b', title: 'Mới', date: '2026-12-16' }] });
  assert.equal(cut.count, 1);
});

test('api/sitemap.js và api/calendar.js: chỉ dùng khóa anon, không dùng service_role', () => {
  for (const f of ['api/sitemap.js', 'api/calendar.js', 'src/lib/seoFeeds.js']) assert.doesNotMatch(read(f), /SUPABASE_SERVICE_ROLE_KEY|service_role['"]?\s*[:=]/i, f);
});

const mkRes = () => {
  const r = { code: 200, headers: {}, body: '' };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = (n) => { r.code = n; return r; };
  r.send = (b) => { r.body = b; return r; };
  return r;
};

async function withEnv(fetchImpl, fn) {
  const saved = { fetch: globalThis.fetch, u: process.env.SUPABASE_URL, a: process.env.SUPABASE_ANON_KEY, s: process.env.SUPABASE_SERVICE_ROLE_KEY };
  process.env.SUPABASE_URL = 'https://proj.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'ANON-X';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'SERVICE-ROLE-CANARY';
  const seen = [];
  globalThis.fetch = async (url, init) => { seen.push({ url: String(url), init }); return fetchImpl(String(url)); };
  try { await fn(seen); } finally {
    globalThis.fetch = saved.fetch;
    for (const [k, v] of [['SUPABASE_URL', saved.u], ['SUPABASE_ANON_KEY', saved.a], ['SUPABASE_SERVICE_ROLE_KEY', saved.s]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}
const jr = (data, ok = true) => ({ ok, json: async () => data });

test('api/sitemap: đọc chiến dịch bằng khóa anon, trả XML theo tên miền, có cache; Supabase lỗi vẫn trả trang tĩnh', async () => {
  const { default: handler } = await import('../api/sitemap.js');
  await withEnv(() => jr([{ id: 'a', code: 'ABC' }]), async (seen) => {
    const res = mkRes();
    await handler({ method: 'GET', headers: { host: 'ignisia-ptnk.org' } }, res);
    assert.equal(res.code, 200);
    assert.match(res.headers['Content-Type'], /application\/xml/);
    assert.match(res.headers['Cache-Control'], /s-maxage=3600/);
    assert.ok(res.body.includes('https://ignisia-ptnk.org/chien-dich/abc'));
    assert.equal(seen[0].init.headers.Authorization, 'Bearer ANON-X');
    assert.ok(!JSON.stringify(seen).includes('SERVICE-ROLE-CANARY'));
  });
  await withEnv(() => { throw new Error('net'); }, async () => {
    const res = mkRes();
    await handler({ method: 'GET', headers: { host: 'ignisia-ptnk-web.vercel.app' } }, res);
    assert.equal(res.code, 200);
    assert.equal(locs(res.body).length, SITEMAP_PATHS.length);
  });
  const bad = mkRes();
  await handler({ method: 'POST', headers: {} }, bad);
  assert.equal(bad.code, 405);
});

test('api/calendar: gộp lịch sinh hoạt + sự kiện chiến dịch, dùng khóa anon, báo 502 khi cả hai nguồn lỗi', async () => {
  const { default: handler } = await import('../api/calendar.js');
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const route = (url) => {
    if (url.includes('/club_schedule')) return jr([{ id: 's1', title: 'Họp CLB', date: '2099-01-05', start_time: '09:00', end_time: '10:00', location: 'B1', department: 'Toàn CLB', status: 'upcoming' }]);
    if (url.includes('/campaigns')) return jr([{ id: 'w1', code: 'W1', title: 'Workshop X', location: 'HCM' }]);
    if (url.includes('/club_settings')) return jr([{ config: { campaignDetailsById: { w1: { eventDate: '2099-02-01', eventTime: '08:00' } }, scheduleAddressById: { s1: '227 NVC' } } }]);
    return jr(null, false);
  };
  await withEnv(route, async (seen) => {
    const res = mkRes();
    await handler({ method: 'GET', headers: { host: 'ignisia-ptnk.org' } }, res);
    assert.equal(res.code, 200);
    assert.match(res.headers['Content-Type'], /text\/calendar/);
    const t = unfold(res.body);
    assert.match(t, /SUMMARY:Họp CLB/);
    assert.match(t, /SUMMARY:Workshop X/);
    assert.match(t, /LOCATION:B1\\, 227 NVC/);
    assert.ok(seen.every((s) => s.init.headers.Authorization === 'Bearer ANON-X'));
    assert.ok(!JSON.stringify(seen).includes('SERVICE-ROLE-CANARY'));
    assert.ok(seen.some((s) => s.url.includes('date=gte.')), `có lọc theo ngày từ ${today}`);
  });
  await withEnv(() => jr(null, false), async () => {
    const res = mkRes();
    await handler({ method: 'GET', headers: { host: 'ignisia-ptnk.org' } }, res);
    assert.equal(res.code, 502);
    assert.equal(res.headers['Cache-Control'], 'no-store');
  });
});
