import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('src/App.jsx');
const og = read('api/og.js');
const sitemap = read('public/sitemap.xml');
const sitemapOrg = read('public/sitemap-org.xml');
const robots = read('public/robots.txt');

/** Đọc khối PAGE_SEO_META trong App.jsx: [{ page, path, noindex }]. */
function appRoutes() {
  const start = app.indexOf('const PAGE_SEO_META');
  assert.ok(start > 0, 'không thấy PAGE_SEO_META');
  const end = app.indexOf('function parseLocationRoute', start);
  const block = app.slice(start, end);
  const out = [];
  const re = /^ {2}(\w+): \{\s*\n\s*path: '([^']+)',[\s\S]*?\n {2}\},/gm;
  let m;
  while ((m = re.exec(block))) out.push({ page: m[1], path: m[2], noindex: /noindex: true/.test(m[0]) });
  return out;
}

const routes = appRoutes();

test('seo: đọc được các trang từ App.jsx', () => {
  assert.ok(routes.length >= 15, `chỉ đọc được ${routes.length} trang`);
  assert.ok(routes.some((r) => r.path === '/hoi-dap'));
});

test('seo: mọi trang CHO PHÉP lập chỉ mục đều có trong sitemap.xml', () => {
  const missing = routes.filter((r) => !r.noindex && r.path !== '/' && !r.page.startsWith('notfound')).filter((r) => !sitemap.includes(`ignisia-ptnk-web.vercel.app${r.path}</loc>`));
  assert.deepEqual(missing.map((r) => r.path), []);
});

test('seo: trang noindex không nằm trong sitemap', () => {
  const bad = routes.filter((r) => r.noindex && r.path !== '/').filter((r) => sitemap.includes(`${r.path}</loc>`));
  assert.deepEqual(bad.map((r) => r.path), []);
});

test('seo: mọi trang (kể cả noindex) có thẻ chia sẻ ở api/og.js, và cờ noindex khớp với App.jsx', () => {
  const lacking = [];
  const mismatched = [];
  for (const r of routes) {
    if (r.path === '/' || r.page === 'notfound' || r.path === '/trang-ca-nhan') continue;
    const i = og.indexOf(`'${r.path}': {`);
    if (i < 0) {
      // Trang noindex của riêng người dùng không cần thẻ chia sẻ riêng.
      if (!r.noindex) lacking.push(r.path);
      continue;
    }
    const chunk = og.slice(i, og.indexOf('\n  },', i));
    if (/noindex: true/.test(chunk) !== r.noindex) mismatched.push(r.path);
  }
  assert.deepEqual(lacking, []);
  assert.deepEqual(mismatched, []);
});

test('seo: robots.txt chặn các trang riêng tư / quản trị', () => {
  for (const p of ['/noi-bo', '/quan-ly', '/bang-xep-hang', '/trinh-chieu', '/nhung/', '/chinh-sua-ho-so', '/cai-dat-tai-khoan', '/ung-ho-cua-toi', '/api/']) {
    assert.ok(robots.includes(`Disallow: ${p}`), `robots.txt thiếu Disallow: ${p}`);
  }
  assert.ok(/Sitemap: https:\/\/\S+\/sitemap\.xml/.test(robots));
});

test('seo: hai tên miền đều có sơ đồ trang riêng, cùng danh sách trang, và robots.txt khai báo cả hai', () => {
  const paths = (xml) => [...xml.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  const hostOf = (xml) => new Set([...xml.matchAll(/<loc>(https:\/\/[^/<]+)/g)].map((m) => m[1]));
  assert.deepEqual([...hostOf(sitemap)], ['https://ignisia-ptnk-web.vercel.app']);
  assert.deepEqual([...hostOf(sitemapOrg)], ['https://ignisia-ptnk.org']);
  assert.deepEqual(paths(sitemapOrg), paths(sitemap));
  assert.ok(robots.includes('Sitemap: https://ignisia-ptnk-web.vercel.app/sitemap.xml'));
  assert.ok(robots.includes('Sitemap: https://ignisia-ptnk.org/sitemap-org.xml'));
  assert.ok(read('vercel.json').includes('sitemap-org'), 'vercel.json phải loại sitemap-org.xml khỏi rewrite');
});

test('seo: api/og.js dùng đúng tên miền người xem (canonical và ảnh chia sẻ)', async () => {
  const mod = await import('../api/og.js');
  const run = async (host) => {
    let html = '';
    const res = { setHeader() {}, status() { return this; }, send(t) { html = t; return this; } };
    await mod.default({ query: { path: '/hoi-dap' }, headers: host ? { host } : {} }, res);
    return html;
  };
  const org = await run('ignisia-ptnk.org');
  assert.match(org, /rel="canonical" href="https:\/\/ignisia-ptnk\.org\/hoi-dap"/);
  assert.match(org, /og:image" content="https:\/\/ignisia-ptnk\.org\/images\//);
  const vercel = await run('ignisia-ptnk-web.vercel.app');
  assert.match(vercel, /canonical" href="https:\/\/ignisia-ptnk-web\.vercel\.app\/hoi-dap"/);
  const unknown = await run('evil.example.com');
  assert.match(unknown, /canonical" href="https:\/\/ignisia-ptnk-web\.vercel\.app\/hoi-dap"/, 'host lạ phải lùi về tên miền mặc định');
  assert.match(await run(''), /ignisia-ptnk-web\.vercel\.app/);
});

test('seo: /trinh-chieu có thẻ chia sẻ riêng và được đánh dấu noindex, không nằm trong sitemap', async () => {
  const mod = await import('../api/og.js');
  let html = '';
  const res = { setHeader() {}, status() { return this; }, send(t) { html = t; return this; } };
  await mod.default({ query: { path: '/trinh-chieu' }, headers: { host: 'ignisia-ptnk.org' } }, res);
  assert.match(html, /<title>Trình chiếu sự kiện \| IGNISIA PTNK<\/title>/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.ok(!sitemap.includes('/trinh-chieu</loc>') && !sitemapOrg.includes('/trinh-chieu</loc>'));
});

test('seo: /nha-tai-tro/<tên> lấy tên đơn vị từ dữ liệu công khai, thoát ký tự HTML, không có số tiền; lỗi thì lùi về thẻ chung', async () => {
  const mod = await import('../api/og.js');
  const saved = { fetch: globalThis.fetch, url: process.env.SUPABASE_URL, anon: process.env.SUPABASE_ANON_KEY };
  process.env.SUPABASE_URL = 'https://demo.supabase.invalid';
  process.env.SUPABASE_ANON_KEY = 'anon-thu-nghiem';
  const config = {
    campaignDetailsById: {
      a: { sponsors: [{ name: 'Công ty <b>Ánh Sáng</b> "X"', role: 'Tài trợ hiện vật' }] },
      b: { sponsors: ['Công ty <b>Ánh Sáng</b> "X"'] },
      c: { sponsors: [{ name: 'Quán Cà Phê Nắng' }] },
    },
  };
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), key: init && init.headers && init.headers.apikey });
    return { ok: true, json: async () => [{ config }] };
  };
  const run = async (path) => {
    let html = '';
    const res = { setHeader() {}, status() { return this; }, send(t) { html = t; return this; } };
    await mod.default({ query: { path }, headers: { host: 'ignisia-ptnk.org' } }, res);
    return html;
  };
  try {
    const { sponsorSlug } = await import('../src/lib/sponsorPages.js');
    const slug = sponsorSlug('Công ty <b>Ánh Sáng</b> "X"');
    const html = await run(`/nha-tai-tro/${slug}`);
    assert.match(html, /đồng hành cùng IGNISIA PTNK<\/title>/);
    assert.ok(!html.includes('<b>Ánh Sáng</b>'), 'tên đơn vị phải được thoát ký tự HTML');
    assert.ok(html.includes('&lt;b&gt;Ánh Sáng&lt;/b&gt;'));
    assert.match(html, /2 chiến dịch/);
    assert.ok(!/\d[\d.]*\s*(đ|VND|vnđ)/i.test(html), 'thẻ chia sẻ không được ghi số tiền');
    assert.equal(calls[0].key, 'anon-thu-nghiem', 'chỉ dùng khóa anon');
    // đơn vị không có: dùng thẻ chung của trang Nhà tài trợ
    assert.match(await run('/nha-tai-tro/khong-co-don-vi-nay'), /<title>Dành cho nhà tài trợ \| IGNISIA PTNK<\/title>/);
    // đường dẫn lạ (ký tự không hợp lệ) cũng lùi về thẻ chung
    assert.match(await run('/nha-tai-tro/%E0%A4%A'), /Dành cho nhà tài trợ/);
    // mạng lỗi
    globalThis.fetch = async () => { throw new Error('mạng'); };
    assert.match(await run(`/nha-tai-tro/${slug}`), /Dành cho nhà tài trợ/);
  } finally {
    globalThis.fetch = saved.fetch;
    if (saved.url === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = saved.url;
    if (saved.anon === undefined) delete process.env.SUPABASE_ANON_KEY; else process.env.SUPABASE_ANON_KEY = saved.anon;
  }
});

test('vercel.json: CSP không còn img-src https: tràn lan, có COOP cho cửa sổ đăng nhập, vẫn giữ rewrite và cron', () => {
  const v = JSON.parse(read('vercel.json'));
  const hdr = Object.fromEntries(v.headers[0].headers.map((h) => [h.key, h.value]));
  const csp = hdr['Content-Security-Policy'];
  const img = csp.match(/img-src ([^;]+);/)[1].split(' ');
  assert.ok(!img.includes('https:'), 'img-src không được cho phép mọi https');
  for (const h of ['https://res.cloudinary.com', 'https://*.supabase.co', 'https://tile.openstreetmap.org']) assert.ok(img.includes(h), `thiếu ${h}`);
  assert.equal(hdr['Cross-Origin-Opener-Policy'], 'same-origin-allow-popups');
  assert.ok(csp.includes("object-src 'none'") && csp.includes("frame-ancestors 'self'"));
  assert.ok(v.crons.some((c) => c.path === '/api/sync-statement'));
  assert.ok(v.rewrites.some((r) => r.destination === '/index.html'));
});

test('seo: sitemap hợp lệ (mỗi <loc> là URL https cùng một tên miền, không trùng)', () => {
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 12);
  assert.equal(new Set(locs).size, locs.length, 'có <loc> trùng');
  const hosts = new Set(locs.map((l) => new URL(l).host));
  assert.equal(hosts.size, 1);
  assert.ok(locs.every((l) => l.startsWith('https://')));
});
