#!/usr/bin/env node
/*
 * Sao lưu các bảng chính ra tệp CSV (Q18: gói Free của Supabase không có khôi phục theo thời điểm).
 *
 * Cách chạy (ở thư mục gốc dự án, Node 20.6 trở lên):
 *   node --env-file=.env.local scripts/backup-csv.mjs --out "D:\Drive\Ignisia-backup"
 *
 * Cần hai biến môi trường: SUPABASE_URL (hoặc VITE_SUPABASE_URL) và SUPABASE_SERVICE_ROLE_KEY.
 * Khóa service role bỏ qua RLS nên CHỈ để ở máy của bạn (.env.local), không đưa lên Git, không gửi qua tin nhắn.
 * Script không in khóa và không ghi khóa vào tệp nào.
 *
 * Tùy chọn:
 *   --out <thư mục>      nơi lưu (mặc định: backup). Mỗi lần chạy tạo thư mục con theo ngày, ví dụ backup/2026-12-14.
 *   --with-private       thêm các bảng có dữ liệu cá nhân hoặc nội bộ (danh sách email bản tin, mã số học sinh, nhật ký...).
 *                        Chỉ dùng khi thư mục đích chỉ Ban Điều hành xem được.
 *   --tables a,b,c       chỉ sao lưu các bảng này.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_SIZE, cleanBaseUrl, dayVn, fetchAllRows, rowsToCsv, tablesFor } from './lib/backupCsv.mjs';

function parseArgs(argv) {
  const out = { out: 'backup', withPrivate: false, only: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--with-private') out.withPrivate = true;
    else if (a === '--out') out.out = argv[(i += 1)] || out.out;
    else if (a === '--tables') out.only = String(argv[(i += 1)] || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`Không hiểu tùy chọn: ${a}`);
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Dùng: node --env-file=.env.local scripts/backup-csv.mjs [--out thư_mục] [--with-private] [--tables a,b]');
    return 0;
  }
  const baseUrl = cleanBaseUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!baseUrl) {
    console.error('Thiếu SUPABASE_URL (địa chỉ https của dự án Supabase).');
    return 2;
  }
  if (!key) {
    console.error('Thiếu SUPABASE_SERVICE_ROLE_KEY. Đặt trong .env.local rồi chạy lại với --env-file=.env.local.');
    return 2;
  }

  const day = dayVn();
  const dir = path.resolve(args.out, day);
  fs.mkdirSync(dir, { recursive: true });

  const manifest = { day, createdAt: new Date().toISOString(), withPrivate: args.withPrivate, pageSize: PAGE_SIZE, tables: {} };
  let failed = 0;
  for (const t of tablesFor({ withPrivate: args.withPrivate, only: args.only })) {
    const res = await fetchAllRows({ baseUrl, key, table: t.table, select: t.select, order: t.order });
    const label = t.file || t.table;
    if (!res.ok) {
      manifest.tables[label] = { ok: false, skipped: res.skipped, error: res.error };
      console.log(`${res.skipped ? '-' : 'x'} ${res.error}`);
      if (!res.skipped) failed += 1;
      continue;
    }
    fs.writeFileSync(path.join(dir, `${label}.csv`), rowsToCsv(res.rows), 'utf8');
    manifest.tables[label] = { ok: true, rows: res.rows.length };
    console.log(`ok ${label}.csv: ${res.rows.length} dòng`);
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`\nĐã lưu vào ${dir}${failed ? ` (${failed} bảng lỗi, xem các dòng bắt đầu bằng x ở trên)` : ''}`);
  return failed ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(`Lỗi: ${e && e.message ? e.message : e}`);
    process.exit(1);
  }
);
