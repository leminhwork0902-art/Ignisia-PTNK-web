// tests/docsHygiene.test.mjs
/*
 * Lưới an toàn cho tài liệu bàn giao của Đợt 12: không ghi công cụ AI, SQL Đợt 12 đều có trong thứ tự chạy,
 * tệp giám sát chỉ đọc, và các tài liệu được nhắc tới đều có thật.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

function walk(dir, exts, out = []) {
  for (const name of readdirSync(join(ROOT, dir))) {
    const p = `${dir}/${name}`;
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

// Các tài liệu Đợt 10 chỉ nằm trên máy chủ dự án (không có trong bản làm việc tạm), nên không bắt buộc có mặt ở đây.
// Gồm cả tệp SQL nhập bài Facebook do script sinh ra trên máy chủ dự án (không đưa lên Git).
const DEVICE_ONLY_DOCS = new Set(['docs/HUONG_DAN_VAN_HANH_DOT_10.md', 'docs/QA_UAT_DOT_10.md', 'docs/QA_UAT_DOT_10.pdf', 'supabase/dot-11-fb-social-sync.sql']);

// Tệp do script sinh ra từ bài đăng thật của fanpage: nội dung là lời của người đăng, không phải tài liệu do dự án viết, nên không quét.
const GENERATED_FILES = new Set(['supabase/dot-11-fb-social-sync.sql']);

test('tài liệu dự án không nhắc công cụ AI hay dòng ghi công (tên tệp CLAUDE.md được phép nhắc tới)', () => {
  const files = [...walk('docs', ['.md', '.html', '.txt']), ...walk('supabase', ['.sql']), 'README.md'];
  const bad = [];
  for (const f of files) {
    if (GENERATED_FILES.has(f)) continue;
    const text = read(f).replace(/CLAUDE\.md/g, '');
    if (/co-authored-by|claude-session|\bclaude\b|\bgemini\b|\bchatgpt\b|\bcopilot\b|generated with/i.test(text)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});

test('mọi tệp SQL Đợt 12 đều có trong docs/THU_TU_CHAY_SQL.md và có tệp hoàn tác hoặc ghi rõ không có', () => {
  const order = read('docs/THU_TU_CHAY_SQL.md');
  const sqls = readdirSync(join(ROOT, 'supabase')).filter((n) => /^dot-12.*\.sql$/.test(n) && !/rollback/.test(n));
  assert.ok(sqls.length >= 7, 'phải có đủ các tệp SQL Đợt 12');
  for (const n of sqls) {
    assert.ok(order.includes(`\`${n}\``), `${n} chưa có trong docs/THU_TU_CHAY_SQL.md`);
  }
  for (const n of readdirSync(join(ROOT, 'supabase')).filter((x) => /^dot-12.*rollback\.sql$/.test(x))) {
    assert.ok(order.includes(`\`${n}\``), `${n} chưa được nhắc trong docs/THU_TU_CHAY_SQL.md`);
  }
});

test('supabase/giam-sat-7-ngay.sql chỉ gồm câu đọc', () => {
  const sql = read('supabase/giam-sat-7-ngay.sql')
    .split('\n')
    .map((l) => l.replace(/--.*$/, ''))
    .join('\n');
  assert.ok(/\bselect\b/i.test(sql));
  assert.ok(!/\b(insert|update|delete|drop|alter|create|truncate|grant|revoke)\b/i.test(sql), 'tệp giám sát không được ghi hay đổi gì');
});

test('README và sổ tay chỉ trỏ tới tài liệu có thật', () => {
  const missing = [];
  for (const f of ['README.md', 'docs/SO_TAY_BAN_GIAO.md', 'docs/THU_TU_CHAY_SQL.md', 'docs/QA_UAT_DOT_12.md']) {
    const text = read(f);
    for (const m of text.matchAll(/`((?:docs\/|supabase\/|scripts\/)[A-Za-z0-9_./-]+\.(?:md|sql|mjs|html|pdf))`/g)) {
      const p = m[1];
      if (DEVICE_ONLY_DOCS.has(p)) continue;
      if (!existsSync(join(ROOT, p))) missing.push(`${f} -> ${p}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('tệp tài liệu cũ đã nằm trong docs/legacy và không còn ở thư mục gốc', () => {
  for (const n of ['ADMIN_TODO.md', 'AUDIT.md', 'HUONG_DAN.md', 'DOC_TRUOC_KHI_CHEP.txt', 'apply-v2.mjs']) {
    assert.ok(!existsSync(join(ROOT, n)), `${n} còn ở thư mục gốc`);
    assert.ok(existsSync(join(ROOT, 'docs/legacy', n)), `docs/legacy/${n} bị mất`);
  }
  for (const n of ['HUONG_DAN_BANG_TIN.md', 'HUONG_DAN_BE_LUA.md']) {
    assert.ok(!existsSync(join(ROOT, n)), `${n} còn ở thư mục gốc`);
    assert.ok(existsSync(join(ROOT, 'docs', n)), `docs/${n} bị mất`);
  }
});

test('.gitignore chặn backup/ và /data/, .env.example có biến bản đồ', () => {
  const ignore = read('.gitignore');
  assert.ok(/^backup\/\s*$/m.test(ignore));
  assert.ok(/^\/data\/\s*$/m.test(ignore), 'data/ ngoài cùng phải viết là /data/ để không chặn src/data/');
  assert.ok(/^VITE_MAP_TILE_URL=/m.test(read('.env.example')));
});

test('CLAUDE.md ghi bảy nơi tên miền và cache service worker khớp public/sw.js', () => {
  const guide = read('CLAUDE.md');
  assert.ok(guide.includes('bảy nơi'));
  assert.ok(!guide.includes('sáu nơi'));
  const sw = read('public/sw.js').match(/STATIC_CACHE\s*=\s*'([^']+)'/);
  assert.ok(sw, 'không đọc được tên cache');
  assert.ok(guide.includes(sw[1]), `CLAUDE.md chưa ghi ${sw[1]}`);
  assert.ok(read('README.md').includes(sw[1]), `README.md chưa ghi ${sw[1]}`);
});
