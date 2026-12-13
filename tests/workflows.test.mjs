import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('GitHub Actions dự phòng cho cron: chỉ chạy khi bật biến, dùng Secrets, không ghi bí mật vào tệp', () => {
  assert.ok(existsSync(new URL('../.github/workflows/sync-statement.yml', import.meta.url)));
  const y = read('.github/workflows/sync-statement.yml');
  assert.match(y, /vars\.ENABLE_GH_SYNC == 'true'/);
  assert.match(y, /secrets\.CRON_SECRET/);
  assert.match(y, /secrets\.SITE_URL/);
  assert.match(y, /permissions: \{\}/, 'không cấp quyền nào cho GITHUB_TOKEN');
  assert.match(y, /workflow_dispatch/);
  assert.doesNotMatch(y, /Bearer [A-Za-z0-9_-]{16,}/);
  assert.doesNotMatch(y, /ignisia-ptnk(-web)?\.(org|vercel\.app)/, 'địa chỉ web nằm trong Secrets, không ghi cứng');
});

test('vercel.json vẫn giữ cron và các luồng cũ (không bị sửa ngoài ý muốn)', () => {
  const v = JSON.parse(read('vercel.json'));
  assert.deepEqual(v.crons, [{ path: '/api/sync-statement', schedule: '*/15 * * * *' }]);
  assert.ok(v.functions['api/chat.js'] && v.functions['api/sync-statement.js']);
});
