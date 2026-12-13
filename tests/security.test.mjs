// Bảo mật phía trình duyệt: không đóng gói email quản trị vào mã gửi cho khách.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIsAdminEmail } from '../src/lib/supabaseClient';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('checkIsAdminEmail: chỉ so với danh sách truyền vào, không dùng biến môi trường', () => {
  assert.equal(checkIsAdminEmail('A@x.vn', ['a@x.vn']), true);
  assert.equal(checkIsAdminEmail(' a@x.vn ', ['A@X.VN']), true);
  assert.equal(checkIsAdminEmail('b@x.vn', ['a@x.vn']), false);
  assert.equal(checkIsAdminEmail('a@x.vn'), false);
  assert.equal(checkIsAdminEmail('', ['a@x.vn']), false);
  assert.equal(checkIsAdminEmail(null, ['a@x.vn']), false);
});

test('mã nguồn trình duyệt không đọc import.meta.env.VITE_ADMIN_EMAILS', () => {
  const bad = walk(join(ROOT, 'src'))
    .filter((f) => /\.(jsx?|mjs)$/.test(f))
    .filter((f) => /import\.meta\.env\.VITE_ADMIN_EMAILS/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(bad, []);
});
