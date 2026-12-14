/*
 * Bật / tắt cho phép nhúng thẻ chiến dịch (/nhung/chien-dich/<mã>) vào website khác. Chỉ sửa vercel.json khi BẠN chạy lệnh này.
 *
 *   node scripts/enable-embed.mjs                       xem trạng thái hiện tại (không ghi gì)
 *   node scripts/enable-embed.mjs --on                  bật, cho mọi website https nhúng
 *   node scripts/enable-embed.mjs --on --allow "https://ptnk.edu.vn https://*.example.org"
 *                                                       bật, chỉ cho các nơi liệt kê (luôn kèm 'self')
 *   node scripts/enable-embed.mjs --off                 tắt, trả vercel.json về như trước
 *   thêm --dry-run để chỉ in kết quả, không ghi tệp
 *
 * Sau khi chạy: commit vercel.json, đẩy lên nhánh xem trước, kiểm tra bằng lệnh trong docs/THE_NHUNG.md rồi mới gộp vào main.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyEmbedHeaders, embedStatus, removeEmbedHeaders } from './lib/embedHeaders.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'vercel.json');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const allowIdx = args.indexOf('--allow');
const allow = allowIdx >= 0 ? String(args[allowIdx + 1] || '').split(/[\s,]+/).filter(Boolean) : null;

const raw = readFileSync(file, 'utf8');
const crlf = raw.includes('\r\n');
const config = JSON.parse(raw);

function show(cfg) {
  const st = embedStatus(cfg);
  console.log(st.enabled ? `Đang BẬT. frame-ancestors: ${st.ancestors.join(' ')}` : 'Đang TẮT (mọi trang chỉ nhúng được trong chính web này).');
}

try {
  if (!flag('--on') && !flag('--off')) {
    show(config);
    process.exit(0);
  }
  const next = flag('--off') ? removeEmbedHeaders(config) : applyEmbedHeaders(config, { ancestors: allow ? ["'self'", ...allow] : undefined });
  let text = `${JSON.stringify(next, null, 2)}\n`;
  if (crlf) text = text.replace(/\n/g, '\r\n');
  if (flag('--dry-run')) {
    console.log(text);
  } else if (text === raw) {
    console.log('Không có gì thay đổi.');
  } else {
    writeFileSync(file, text);
    console.log('Đã cập nhật vercel.json.');
  }
  show(next);
} catch (e) {
  console.error(`Lỗi: ${e.message}`);
  process.exit(1);
}
