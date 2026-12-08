import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('src/App.jsx');
const og = read('api/og.js');
const sitemap = read('public/sitemap.xml');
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
  for (const p of ['/noi-bo', '/quan-ly', '/bang-xep-hang', '/chinh-sua-ho-so', '/cai-dat-tai-khoan', '/ung-ho-cua-toi', '/api/']) {
    assert.ok(robots.includes(`Disallow: ${p}`), `robots.txt thiếu Disallow: ${p}`);
  }
  assert.ok(/Sitemap: https:\/\/\S+\/sitemap\.xml/.test(robots));
});

test('seo: sitemap hợp lệ (mỗi <loc> là URL https cùng một tên miền, không trùng)', () => {
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 12);
  assert.equal(new Set(locs).size, locs.length, 'có <loc> trùng');
  const hosts = new Set(locs.map((l) => new URL(l).host));
  assert.equal(hosts.size, 1);
  assert.ok(locs.every((l) => l.startsWith('https://')));
});
