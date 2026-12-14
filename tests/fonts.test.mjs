import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('phông chữ: @font-face trong index.css khớp danh sách tệp của scripts/fetch-fonts.mjs', () => {
  const css = read('src/index.css');
  const urls = [...css.matchAll(/url\('\/fonts\/([^']+\.woff2)'\)/g)].map((m) => m[1]);
  assert.equal(urls.length, 15, 'cần 5 độ đậm × 3 nhóm ký tự');
  assert.equal(new Set(urls).size, urls.length);
  const script = read('scripts/fetch-fonts.mjs');
  const subsets = [...script.match(/SUBSETS = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const weights = script.match(/WEIGHTS = \[([^\]]+)\]/)[1].split(',').map((s) => s.trim());
  const expected = weights.flatMap((w) => subsets.map((s) => `be-vietnam-pro-${s}-${w}.woff2`)).sort();
  assert.deepEqual([...urls].sort(), expected);
  assert.ok(css.includes('font-display: swap'));
  assert.ok(/unicode-range: [^;]*U\+1EA0-1EF9/.test(css), 'nhóm vietnamese phải phủ dấu tiếng Việt');
});

test('phông chữ: tailwind dùng Be Vietnam Pro và CSP cho phép phông tự phục vụ', () => {
  assert.ok(read('tailwind.config.js').includes('Be Vietnam Pro'));
  assert.ok(read('vercel.json').includes("font-src 'self' data:"));
});
