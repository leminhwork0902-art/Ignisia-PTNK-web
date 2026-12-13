#!/usr/bin/env node
/**
 * scripts/fetch-fonts.mjs
 * Tải phông Be Vietnam Pro (giấy phép SIL OFL) về public/fonts để web tự phục vụ, không gọi Google Fonts.
 * Chạy MỘT LẦN trên máy có mạng:   node scripts/fetch-fonts.mjs
 * Rồi commit thư mục public/fonts. Tệp đã có thì bỏ qua (thêm --force để tải lại).
 * Nguồn: gói Fontsource trên jsDelivr (https://fontsource.org/fonts/be-vietnam-pro).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'public', 'fonts');
const FORCE = process.argv.includes('--force');
const SUBSETS = ['vietnamese', 'latin-ext', 'latin'];
const WEIGHTS = [400, 500, 600, 700, 800];

fs.mkdirSync(OUT, { recursive: true });

let ok = 0;
let skipped = 0;
let failed = 0;
for (const weight of WEIGHTS) {
  for (const subset of SUBSETS) {
    const name = `be-vietnam-pro-${subset}-${weight}.woff2`;
    const dest = path.join(OUT, name);
    if (!FORCE && fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
      skipped += 1;
      continue;
    }
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/be-vietnam-pro@latest/${subset}-${weight}-normal.woff2`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      // Tệp woff2 hợp lệ bắt đầu bằng "wOF2"
      if (buf.length < 1000 || buf.subarray(0, 4).toString('latin1') !== 'wOF2') throw new Error('không phải tệp woff2');
      fs.writeFileSync(dest, buf);
      ok += 1;
      console.log('đã tải', name, `(${Math.round(buf.length / 1024)} KB)`);
    } catch (err) {
      failed += 1;
      console.error('LỖI', name, '-', err.message);
    }
  }
}
console.log(`\nXong: tải mới ${ok}, đã có ${skipped}, lỗi ${failed}.`);
if (failed) process.exitCode = 1;
