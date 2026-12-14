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

test('mã nguồn trình duyệt không đọc import.meta.env trần (Vite sẽ đóng gói mọi biến VITE_* vào mã gửi cho khách)', () => {
  // Chỉ chấp nhận import.meta.env.TÊN (Vite thay từng tên). Dạng trần, `import.meta.env[...]`, `{ ...import.meta.env }` hay
  // `import.meta.env && ...` làm Vite chép nguyên cả đối tượng env, gồm cả biến lẽ ra phải bỏ khỏi bản gửi cho khách.
  const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const bad = walk(join(ROOT, 'src'))
    .filter((f) => /\.(jsx?|mjs)$/.test(f))
    .filter((f) => /import\.meta\.env(?!\.[A-Za-z_])/.test(stripComments(readFileSync(f, 'utf8'))))
    .map((f) => f.replace(ROOT, ''));
  assert.deepEqual(bad, [], 'đọc import.meta.env trần ở: ' + bad.join(', '));
});
