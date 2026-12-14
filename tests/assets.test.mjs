// Ảnh và biểu tượng: file có thật, đúng kích thước, logo nhỏ nhẹ hơn nhiều so với ảnh gốc; manifest và service worker trỏ đúng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { localLogoVariant, optimizeCloudinaryUrl } from '../src/lib/cloudinary';

const abs = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(abs(p), 'utf8');
const pub = (url) => `public${url}`;

/** Đọc kích thước từ phần đầu file PNG / JPEG (không cần thư viện). */
function imageSize(file) {
  const b = readFileSync(abs(file));
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: 'png' };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i += 1; continue; }
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), type: 'jpeg' };
      }
      i += 2 + len;
    }
  }
  throw new Error(`Không đọc được kích thước ${file}`);
}

test('localLogoVariant: chọn bản 160 / 320 theo chiều rộng, giữ nguyên logo khác', () => {
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'f_auto,q_auto,w_120'), '/images/logo-ignisia-160.jpg');
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'f_auto,q_auto,w_160'), '/images/logo-ignisia-160.jpg');
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'f_auto,q_auto,w_240'), '/images/logo-ignisia-320.jpg');
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'w_64,h_64,c_fill,g_face'), '/images/logo-ignisia-160.jpg');
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'f_auto,q_auto,w_800'), '/images/logo-ignisia.jpg');
  assert.equal(localLogoVariant('/images/logo-ignisia.jpg', 'f_auto,q_auto'), '/images/logo-ignisia.jpg');
  assert.equal(localLogoVariant('/images/xmas/logo-xmas.jpg', 'w_120'), '/images/xmas/logo-xmas-160.jpg');
  assert.equal(localLogoVariant('/images/xmas/logo-xmas.jpg', 'w_300'), '/images/xmas/logo-xmas-320.jpg');
  assert.equal(localLogoVariant('/images/banner-ignisia.jpg', 'w_120'), '/images/banner-ignisia.jpg');
});

test('optimizeCloudinaryUrl: logo cục bộ dùng bản nhỏ, ảnh Cloudinary vẫn được chèn tham số, link khác giữ nguyên', () => {
  assert.equal(optimizeCloudinaryUrl('/images/logo-ignisia.jpg', 'f_auto,q_auto,w_120'), '/images/logo-ignisia-160.jpg');
  assert.equal(optimizeCloudinaryUrl('https://res.cloudinary.com/demo/image/upload/v1/a.jpg', 'f_auto,q_auto,w_120'), 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_120/v1/a.jpg');
  assert.equal(optimizeCloudinaryUrl('https://example.com/a.jpg', 'w_120'), 'https://example.com/a.jpg');
  assert.equal(optimizeCloudinaryUrl('', 'w_120'), '');
});

test('logo nhỏ có thật, đúng kích thước và nhẹ (< 40KB cho bản 320, < 15KB cho bản 160)', () => {
  for (const [file, w, maxKb] of [
    ['public/images/logo-ignisia-160.jpg', 160, 15],
    ['public/images/logo-ignisia-320.jpg', 320, 40],
    ['public/images/xmas/logo-xmas-160.jpg', 160, 15],
    ['public/images/xmas/logo-xmas-320.jpg', 320, 40],
  ]) {
    assert.ok(existsSync(abs(file)), `thiếu ${file}`);
    const s = imageSize(file);
    assert.equal(s.w, w, `${file} rộng ${s.w}`);
    assert.equal(s.h, w, `${file} cao ${s.h}`);
    assert.ok(statSync(abs(file)).size < maxKb * 1024, `${file} nặng quá ${maxKb}KB`);
  }
});

test('manifest.json hợp lệ; mọi biểu tượng có thật, đúng kích thước và đúng loại', () => {
  const m = JSON.parse(read('public/manifest.json'));
  const icons = [...m.icons, ...(m.shortcuts || []).flatMap((s) => s.icons || [])];
  assert.ok(m.icons.some((i) => i.sizes === '192x192'), 'cần biểu tượng 192x192');
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), 'cần biểu tượng maskable 512x512');
  for (const i of icons) {
    assert.ok(existsSync(abs(pub(i.src))), `thiếu ${i.src}`);
    const s = imageSize(pub(i.src));
    assert.equal(`${s.w}x${s.h}`, i.sizes, `${i.src} thật sự là ${s.w}x${s.h}`);
    assert.equal(`image/${s.type}`, i.type || `image/${s.type}`, `${i.src} khai sai loại`);
  }
});

test('index.html: mọi ảnh / biểu tượng trong public/images có thật; favicon và apple-touch trỏ đúng', () => {
  const html = read('index.html');
  for (const m of html.matchAll(/(?:href|src|url\()\s*["']?(\/images\/[^"')\s]+)/g)) {
    assert.ok(existsSync(abs(pub(m[1]))), `index.html trỏ tới ${m[1]} nhưng file không có`);
  }
  assert.match(html, /rel="icon"[^>]*href="\/images\/icons\/favicon-48\.png"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*href="\/images\/icons\/apple-touch-180\.png"/);
  assert.match(html, /#ig-splash-logo \{ background-image: url\(\/images\/logo-ignisia-160\.jpg\)/);
});

test('theme-boot.js: biểu tượng của mùa Noel có thật', () => {
  const js = read('public/theme-boot.js');
  for (const m of js.matchAll(/'(\/images\/[^']+)'/g)) assert.ok(existsSync(abs(pub(m[1]))), `theme-boot.js trỏ tới ${m[1]} nhưng file không có`);
});

test('sw.js: số phiên bản cache trong README.md và CLAUDE.md luôn khớp với public/sw.js', () => {
  const ver = read('public/sw.js').match(/STATIC_CACHE = '(ignisia-ptnk-static-v\d+)'/)[1];
  for (const doc of ['README.md', 'CLAUDE.md']) {
    const quoted = [...read(doc).matchAll(/ignisia-ptnk-static-v\d+/g)].map((m) => m[0]);
    assert.ok(quoted.length > 0, `${doc} không ghi phiên bản cache`);
    assert.deepEqual([...new Set(quoted)], [ver], `${doc} ghi phiên bản cache khác với public/sw.js (${ver})`);
  }
});

test('sw.js: file trong APP_SHELL có thật, có số phiên bản cache', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /STATIC_CACHE = 'ignisia-ptnk-static-v\d+'/);
  const shell = sw.match(/APP_SHELL = \[([^\]]*)\]/)[1];
  for (const m of shell.matchAll(/'([^']+)'/g)) {
    if (m[1] === '/') continue;
    assert.ok(existsSync(abs(pub(m[1]))), `APP_SHELL có ${m[1]} nhưng file không có`);
  }
});
