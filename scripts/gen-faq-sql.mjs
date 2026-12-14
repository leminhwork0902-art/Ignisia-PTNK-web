/*
 * Sinh supabase/dot-10-seed.sql từ dữ liệu gốc trong src/data:
 *   - faq              ← src/data/faqSeed.js (~250 câu, 3 ngôn ngữ)
 *   - bot_notes        ← src/data/botNotesSeed.js
 *   - journey_entries  ← src/data/journeySeed.js
 *   - trusted_orgs     ← src/data/trustedOrgsSeed.js (CLB cùng trường, nguồn ScholarBridge ClubList)
 * Chạy: node scripts/gen-faq-sql.mjs   (ghi file; thêm --check để chỉ kiểm tra file đã khớp dữ liệu hiện tại chưa)
 * Mọi câu lệnh đều "on conflict do nothing" / "where not exists": chạy lại nhiều lần không ghi đè nội dung quản trị viên đã sửa.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FAQ_SEED } from '../src/data/faqSeed.js';
import { BOT_NOTES_SEED } from '../src/data/botNotesSeed.js';
import { JOURNEY_SEED } from '../src/data/journeySeed.js';
import { TRUSTED_ORGS_SEED, TRUSTED_ORGS_SOURCE } from '../src/data/trustedOrgsSeed.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'supabase', 'dot-10-seed.sql');

const lit = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;
const json = (v) => `${lit(JSON.stringify(v))}::jsonb`;
const nul = (v) => (v === null || v === undefined || v === '' ? 'null' : lit(v));

// Liên kết gợi ý theo nhóm (đường dẫn thật của web). Nhóm không có đường dẫn thì để trống.
const CAT_LINK = { about: '/gioi-thieu', history: '/gioi-thieu', recruit: '/gioi-thieu', departments: '/gioi-thieu', donate: '/sao-ke', campaigns: '/chien-dich' };

export function build() {
  const out = [];
  out.push('-- =====================================================================');
  out.push('-- IGNISIA PTNK — Đợt 10: dữ liệu gốc (FAQ, ghi chú Bé Lửa, Hành trình, Tổ chức tin tưởng)');
  out.push('-- File này do `node scripts/gen-faq-sql.mjs` sinh ra từ src/data/*. ĐỪNG sửa tay, hãy sửa dữ liệu rồi sinh lại.');
  out.push('-- Chạy SAU supabase/dot-10.sql. Chạy lại nhiều lần an toàn: không ghi đè nội dung đã sửa trên web.');
  out.push('-- =====================================================================');
  out.push('');

  out.push(`-- 1. FAQ (${FAQ_SEED.length} câu, mỗi câu đủ vi/en/zh)`);
  const faqRows = FAQ_SEED.map((e, i) => {
    const kw = e.kw ? { vi: [String(e.kw)] } : {};
    return `  (${lit(e.id)}, ${lit(e.cat)}, ${json(e.q)}, ${json(e.a)}, ${json(kw)}, ${nul(CAT_LINK[e.cat])}, ${lit(e.audience || 'public')}, 'published', ${(i + 1) * 10})`;
  });
  for (let i = 0; i < faqRows.length; i += 40) {
    out.push('insert into public.faq (id, category, q, a, kw, link, audience, status, sort) values');
    out.push(`${faqRows.slice(i, i + 40).join(',\n')}\non conflict (id) do nothing;`);
    out.push('');
  }

  out.push(`-- 2. Ghi chú kiến thức cho Bé Lửa (${BOT_NOTES_SEED.length} ghi chú)`);
  BOT_NOTES_SEED.forEach((n, i) => {
    out.push(
      `insert into public.bot_notes (title, body, audience, status, sort)\nselect ${lit(n.title)}, ${lit(n.body)}, ${lit(n.audience)}, 'published', ${(i + 1) * 10}\nwhere not exists (select 1 from public.bot_notes where title = ${lit(n.title)});`
    );
  });
  out.push('');

  out.push(`-- 3. Hành trình theo tháng (${JOURNEY_SEED.length} mục; approx = ngày ước lượng, hiển thị "khoảng")`);
  const jrows = JOURNEY_SEED.map(
    (j, i) =>
      `  (${lit(j.id)}, ${lit(j.happenedOn)}, ${j.approx ? 'true' : 'false'}, ${json(j.title)}, ${lit(j.kind)}, ${Number(j.amount) || 0}, ${Number(j.meals) || 0}, ${j.gifts ? json(j.gifts) : 'null'}, ${j.note ? json(j.note) : 'null'}, true, ${(i + 1) * 10})`
  );
  out.push('insert into public.journey_entries (id, happened_on, approx, title, kind, amount, meals, gifts, note, visible, sort) values');
  out.push(`${jrows.join(',\n')}\non conflict (id) do nothing;`);
  out.push('');

  out.push(`-- 4. Tổ chức tin tưởng: ${TRUSTED_ORGS_SEED.length} CLB cùng trường (nguồn ${TRUSTED_ORGS_SOURCE.name}). permission_ok = false: chưa ghi nhận CLB đồng ý hiển thị.`);
  TRUSTED_ORGS_SEED.forEach((c) => {
    out.push(
      `insert into public.trusted_orgs (name, field, logo_url, href, description, recruiting, visible, permission_ok, source, sort)\nselect ${lit(c.name)}, ${nul(c.field)}, ${nul(c.logo)}, ${nul(c.href)}, ${nul(c.desc)}, ${c.recruiting ? 'true' : 'false'}, true, false, ${lit(TRUSTED_ORGS_SOURCE.name)}, ${c.sort}\nwhere not exists (select 1 from public.trusted_orgs where name = ${lit(c.name)});`
    );
  });
  out.push('');
  return `${out.join('\n')}\n`;
}

if (process.argv[1] && basename(process.argv[1]) === 'gen-faq-sql.mjs' && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sql = build();
  if (process.argv.includes('--check')) {
    let cur = '';
    try {
      cur = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n');
    } catch {
      /* chưa có file */
    }
    if (cur !== sql) {
      console.error('supabase/dot-10-seed.sql KHÔNG khớp dữ liệu hiện tại. Chạy: node scripts/gen-faq-sql.mjs');
      process.exit(1);
    }
    console.log('dot-10-seed.sql khớp dữ liệu.');
  } else {
    writeFileSync(OUT, sql);
    console.log(`Đã ghi ${OUT} (${sql.length} ký tự)`);
  }
}