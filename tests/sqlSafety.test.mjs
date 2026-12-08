/*
 * Kiểm tra tĩnh các tệp SQL đợt 10 (10, 10b, 10c) và rà bí mật trong repo.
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
const SQL_FILES = ['supabase/dot-10.sql', 'supabase/dot-10b.sql', 'supabase/dot-10c.sql'];

test('SQL: mọi bảng mới đều bật RLS và thu hồi quyền mặc định của anon/authenticated', () => {
  const problems = [];
  for (const f of SQL_FILES) {
    const sql = read(f);
    const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
    for (const t of tables) {
      if (!new RegExp(`alter table public\\.${t}\\s+enable row level security`).test(sql)) problems.push(`${f}: ${t} chưa bật RLS`);
      // Bảng sao lưu nội bộ không cấp quyền cho ai; các bảng khác phải thu hồi rồi cấp lại đúng quyền.
      if (t !== '_dot10_backup' && !new RegExp(`revoke all on [^;]*public\\.${t}\\b[^;]*from`).test(sql)) problems.push(`${f}: ${t} chưa thu hồi quyền mặc định`);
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
      // Hàm trigger không cần grant; hàm gọi được qua RPC thì phải thu hồi quyền public rồi cấp đúng nhóm.
      // is_club_admin() được viết lại bằng create or replace nên giữ nguyên quyền thực thi đã cấp từ trước (chỉ trả đúng/sai cho chính người gọi).
      if (name !== 'is_club_admin' && !/returns trigger/i.test(head) && !new RegExp(`revoke all on function public\\.${name}\\(`).test(sql)) problems.push(`${f}: ${name} chưa revoke quyền chung`);
    }
  }
  assert.deepEqual(problems, []);
});

test('SQL: không có chính sách cho phép anon ghi/xóa ở các bảng quản trị', () => {
  const sql = SQL_FILES.map(read).join('\n');
  // anon chỉ được SELECT một số bảng công khai và không bao giờ UPDATE/DELETE trực tiếp. Chỉ ba bảng được INSERT ẩn danh, đều có ràng buộc độ dài / định dạng ở cột:
  // client_errors (lỗi ẩn danh), chat_feedback (👍/👎 của khách), push_subscriptions (đăng ký thông báo đẩy, user_id phải rỗng hoặc là chính mình).
  const bad = [...sql.matchAll(/grant\s+([^;]*?)\s+on\s+public\.(\w+)\s+to\s+([^;]*);/gi)]
    .filter((m) => /\banon\b/i.test(m[3]) && /\b(update|delete|all)\b/i.test(m[1]) || (/\banon\b/i.test(m[3]) && /\binsert\b/i.test(m[1]) && !['client_errors', 'chat_feedback', 'push_subscriptions'].includes(m[2])))
    .map((m) => `${m[2]}: ${m[0].replace(/\s+/g, ' ')}`);
  assert.deepEqual(bad, []);
});

test('SQL: bản hoàn tác có đủ cho dot-10, 10b, 10c', () => {
  for (const f of ['supabase/dot-10-rollback.sql', 'supabase/dot-10b-rollback.sql', 'supabase/dot-10c-rollback.sql']) assert.ok(read(f).length > 100, `${f} thiếu hoặc rỗng`);
});

const walk = (d) =>
  readdirSync(d).flatMap((f) => {
    if (['node_modules', '.git', '.test-build', 'dist', '.vercel', '.ignisia-v2-backup'].includes(f) || /^\.env$|^\.env\..+\.local$|^\.env\.local$/.test(f)) return [];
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
    // Trong tests/ chỉ bỏ qua các mẫu dễ trùng với dữ liệu giả (JWT mẫu, khóa web-push mẫu, biến môi trường giả); khóa thật vẫn bị bắt.
    for (const [re, name, fixtureOk] of PATTERNS) if (!(inTests && fixtureOk) && re.test(s)) hits.push(`${rel(f)}: ${name}`);
  }
  assert.deepEqual(hits, []);
});

test('bí mật: .gitignore chặn tệp .env', () => {
  const gi = (() => { try { return read('.gitignore'); } catch { return ''; } })();
  assert.ok(/^\.env/m.test(gi) || /\.env/.test(gi), '.gitignore chưa chặn .env');
});
