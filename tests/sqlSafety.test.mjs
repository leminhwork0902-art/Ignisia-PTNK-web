// tests/sqlSafety.test.mjs
/*
 * Kiểm tra tĩnh các tệp SQL đợt 10–11 và rà bí mật trong repo.
 * Quyền thật vẫn được thử trên PostgreSQL thật khi phát triển (xem README mục Kiểm thử); đây là lưới an toàn chạy mỗi lần `npm test`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const rel = (f) => f.replace(ROOT, '').replace(/\\/g, '/');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
// Tự quét mọi tệp supabase/*.sql để tệp mới không bao giờ lọt khỏi lưới kiểm tra. Bản hoàn tác, dữ liệu mẫu và các tệp chỉ đọc
// (kiểm tra, giám sát) không tạo bảng hay hàm nên bỏ ra; muốn bỏ thêm tệp nào phải ghi lý do ở đây.
const SQL_SKIP = [
  [/-rollback\.sql$/, 'bản hoàn tác chỉ gỡ đi, không tạo mới'],
  [/-seed\.sql$/, 'dữ liệu mẫu do scripts/gen-faq-sql.mjs sinh ra, đã có test riêng so khớp với bộ sinh'],
  [/giam-sat-7-ngay\.sql$/, 'chỉ đọc (truy vấn giám sát), không tạo bảng hay hàm'],
  [/aal2-check\.sql$/, 'chỉ đọc (kiểm tra TOTP trước khi chạy dot-2-aal2.sql)'],
];
const SQL_FILES = readdirSync(join(ROOT, 'supabase'))
  .filter((f) => f.endsWith('.sql') && !SQL_SKIP.some(([re]) => re.test(f)))
  .sort()
  .map((f) => `supabase/${f}`);

test('SQL: bộ quét tự động thấy đủ các tệp quan trọng (không bị bỏ sót khi thêm tệp mới)', () => {
  for (const f of ['supabase/security.sql', 'supabase/dot-10.sql', 'supabase/dot-11.sql', 'supabase/dot-12e-rate-limit.sql', 'supabase/dot-13-doi-chieu-du-lieu.sql']) {
    assert.ok(SQL_FILES.includes(f), `${f} không nằm trong danh sách quét`);
  }
  assert.ok(!SQL_FILES.some((f) => /rollback|seed|giam-sat/.test(f)));
  assert.ok(SQL_FILES.length >= 20, `chỉ quét được ${SQL_FILES.length} tệp`);
});

test('SQL: mọi bảng mới đều bật RLS và thu hồi quyền mặc định của anon/authenticated', () => {
  const problems = [];
  for (const f of SQL_FILES) {
    const sql = read(f);
    const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
    for (const t of tables) {
      if (!new RegExp(`alter table public\\.${t}\\s+enable row level security`).test(sql)) problems.push(`${f}: ${t} chưa bật RLS`);
      if (!/^_dot\d+_backup$/.test(t) && !new RegExp(`revoke all on [^;]*public\\.${t}\\b[^;]*from`).test(sql)) problems.push(`${f}: ${t} chưa thu hồi quyền mặc định`);
    }
  }
  assert.deepEqual(problems, []);
});

test('SQL: hàm SECURITY DEFINER đều đặt search_path và thu hồi quyền chung', () => {
  const problems = [];
  for (const f of SQL_FILES) {
    const sql = read(f);
    const funcs = sql.split(/create (?:or replace )?function /i).slice(1);
    for (const body of funcs) {
      const head = body.slice(0, body.search(/\$\$|\$[a-z_]*\$/i) > 0 ? body.search(/\$\$|\$[a-z_]*\$/i) : 600);
      if (!/security definer/i.test(head)) continue;
      const name = (head.match(/^public\.(\w+)/) || [])[1] || head.slice(0, 30);
      if (!/set search_path\s*=\s*public/i.test(head)) problems.push(`${f}: ${name} thiếu set search_path`);
      if (name !== 'is_club_admin' && !/returns trigger/i.test(head) && !new RegExp(`revoke all on function public\\.${name}\\(`).test(sql)) problems.push(`${f}: ${name} chưa revoke quyền chung`);
    }
  }
  assert.deepEqual(problems, []);
});

test('SQL: không có chính sách cho phép anon ghi/xóa ở các bảng quản trị', () => {
  const sql = SQL_FILES.map(read).join('\n');
  const bad = [...sql.matchAll(/grant\s+([^;]*?)\s+on\s+public\.(\w+)\s+to\s+([^;]*);/gi)]
    .filter((m) => (/\banon\b/i.test(m[3]) && /\b(update|delete|all)\b/i.test(m[1])) || (/\banon\b/i.test(m[3]) && /\binsert\b/i.test(m[1]) && !['client_errors', 'chat_feedback', 'push_subscriptions'].includes(m[2])))
    .map((m) => `${m[2]}: ${m[0].replace(/\s+/g, ' ')}`);
  assert.deepEqual(bad, []);
});

test('SQL: bản hoàn tác có đủ cho dot-10, 10b, 10c và dot-11', () => {
  for (const f of ['supabase/dot-10-rollback.sql', 'supabase/dot-10b-rollback.sql', 'supabase/dot-10c-rollback.sql', 'supabase/dot-11-rollback.sql']) {
    assert.ok(read(f).length > 100, `${f} thiếu hoặc rỗng`);
  }
});

test('SQL Đợt 11: không có URL dính cú pháp Markdown trong payload JSON', () => {
  const sql = read('supabase/dot-11.sql');
  assert.ok(!/"\[https?:\/\/[^\]]+\]\(https?:\/\/[^)]+\)"/.test(sql), 'dot-11.sql còn URL dính cú pháp Markdown');
});

const walk = (d) =>
  readdirSync(d).flatMap((f) => {
    if (['node_modules', '.git', '.test-build', 'dist', '.vercel', '.ignisia-v2-backup', '.claude', 'fb-json'].includes(f) || /^\.env$|^\.env\..+\.local$|^\.env\.local$/.test(f)) return [];
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

test('bí mật: không có khóa API / token / khóa riêng nào nằm trong repo', () => {
  const files = walk(ROOT).filter((f) => /\.(jsx?|mjs|cjs|json|md|txt|sql|html|css|yml|yaml|env|toml|gs)$/i.test(f) || /\.env/.test(f));
  const PATTERNS = [
    [/gsk_[A-Za-z0-9]{20,}/, 'khóa Groq'],
    [/sk-[A-Za-z0-9_-]{20,}/, 'khóa kiểu sk-'],
    [/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, 'JWT (service role / anon key thật)', true],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'khóa riêng'],
    [/xkeysib-[A-Za-z0-9-]{20,}/, 'khóa Brevo'],
    [/\bB[A-Za-z0-9_-]{85,88}\b(?=['"`])/, 'có thể là khóa công khai VAPID (cần nhập qua biến môi trường, không ghi vào tệp)', true],
    [/AKIA[0-9A-Z]{16}/, 'khóa AWS'],
    [/\b[0-9]{9,10}:[A-Za-z0-9_-]{35}\b/, 'token bot Telegram'],
    [/(SUPABASE_SERVICE_ROLE_KEY|VAPID_PRIVATE_KEY|GROQ_API_KEY|CHAT_GUEST_SALT)[ \t]*[=:][ \t]*['"]?[A-Za-z0-9_\-+/=.]{16,}/, 'giá trị bí mật gán thẳng cho biến môi trường', true],
  ];
  const hits = [];
  for (const f of files) {
    if (statSync(f).size > 2_500_000) continue;
    const s = readFileSync(f, 'utf8');
    const inTests = rel(f).startsWith('tests/');
    for (const [re, name, fixtureOk] of PATTERNS) if (!(inTests && fixtureOk) && re.test(s)) hits.push(`${rel(f)}: ${name}`);
  }
  assert.deepEqual(hits, []);
});

test('bí mật: .gitignore chặn tệp .env', () => {
  const gi = (() => { try { return read('.gitignore'); } catch { return ''; } })();
  assert.ok(/^\.env/m.test(gi) || /\.env/.test(gi), '.gitignore chưa chặn .env');
});