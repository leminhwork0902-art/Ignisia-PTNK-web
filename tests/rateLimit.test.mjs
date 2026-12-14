import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryLimiter, hitRateLimit, isValidBucket, shouldBlock } from '../src/lib/rateLimit.js';

const jsonRes = (body, ok = true) => ({ ok, json: async () => body });

test('rateLimit: chỉ nhận bucket đúng dạng chat:/translate:', () => {
  assert.ok(isValidBucket('chat:abc123'));
  assert.ok(isValidBucket('translate:5f3a-uuid'));
  for (const bad of ['', null, undefined, 'evil:x', 'chat:', 'chat:a b', 'chat:' + 'a'.repeat(81), 'chat:a;drop', 5]) assert.equal(isValidBucket(bad), false, String(bad));
});

test('rateLimit: bộ đếm trong bộ nhớ chặn sau max lượt, mở lại khi hết cửa sổ, tách theo khóa', () => {
  const lim = createMemoryLimiter({ windowMs: 1000, max: 3 });
  assert.deepEqual([lim('a', 0), lim('a', 1), lim('a', 2)], [false, false, false]);
  assert.equal(lim('a', 3), true);
  assert.equal(lim('b', 3), false);
  assert.equal(lim('a', 1500), false, 'sang cửa sổ mới thì được hỏi lại');
});

test('rateLimit: hitRateLimit gọi đúng RPC bằng khóa anon (hoặc token người dùng) và đọc kết quả', async () => {
  let seen = null;
  const f = async (url, init) => {
    seen = { url, init };
    return jsonRes({ allowed: false, count: 16, limit: 15, retry_after: 42 });
  };
  const r = await hitRateLimit({ url: 'https://x.supabase.co/', anonKey: 'anon', bucket: 'chat:abc', limit: 15, windowSeconds: 60, fetchImpl: f });
  assert.deepEqual(r, { allowed: false, count: 16, limit: 15, retryAfter: 42 });
  assert.equal(seen.url, 'https://x.supabase.co/rest/v1/rpc/rate_limit_hit');
  assert.equal(seen.init.headers.Authorization, 'Bearer anon');
  assert.equal(seen.init.headers.apikey, 'anon');
  assert.deepEqual(JSON.parse(seen.init.body), { p_bucket: 'chat:abc', p_limit: 15, p_window_seconds: 60 });
  await hitRateLimit({ url: 'https://x', anonKey: 'anon', token: 'USER-JWT', bucket: 'translate:u1', fetchImpl: f });
  assert.equal(seen.init.headers.Authorization, 'Bearer USER-JWT');
});

test('rateLimit: thiếu cấu hình, bucket xấu, hàm chưa cài hoặc lỗi mạng đều trả null (để dùng bộ đếm dự phòng)', async () => {
  const ok = async () => jsonRes({ allowed: true, count: 1, limit: 15, retry_after: 60 });
  assert.equal(await hitRateLimit({ url: '', anonKey: 'k', bucket: 'chat:a', fetchImpl: ok }), null);
  assert.equal(await hitRateLimit({ url: 'https://x', anonKey: '', bucket: 'chat:a', fetchImpl: ok }), null);
  assert.equal(await hitRateLimit({ url: 'https://x', anonKey: 'k', bucket: 'bad bucket', fetchImpl: ok }), null);
  assert.equal(await hitRateLimit({ url: 'https://x', anonKey: 'k', bucket: 'chat:a', fetchImpl: async () => jsonRes({ message: 'not found' }, false) }), null);
  assert.equal(await hitRateLimit({ url: 'https://x', anonKey: 'k', bucket: 'chat:a', fetchImpl: async () => { throw new Error('net'); } }), null);
  assert.equal(await hitRateLimit({ url: 'https://x', anonKey: 'k', bucket: 'chat:a', fetchImpl: async () => jsonRes({ weird: 1 }) }), null);
});

test('rateLimit: shouldBlock chặn khi bộ nhớ chặn hoặc Supabase nói hết lượt; lỗi Supabase thì không chặn nhầm', async () => {
  const mem = createMemoryLimiter({ windowMs: 1000, max: 1 });
  const deny = async () => jsonRes({ allowed: false, count: 9, limit: 3, retry_after: 5 });
  const allow = async () => jsonRes({ allowed: true, count: 1, limit: 3, retry_after: 5 });
  const base = { memoryKey: 'k', bucket: 'chat:k', limit: 3, windowSeconds: 60, url: 'https://x', anonKey: 'k' };
  assert.equal(await shouldBlock({ ...base, memory: createMemoryLimiter({ max: 5 }), fetchImpl: deny }), true);
  assert.equal(await shouldBlock({ ...base, memory: createMemoryLimiter({ max: 5 }), fetchImpl: allow }), false);
  assert.equal(await shouldBlock({ ...base, memory: createMemoryLimiter({ max: 5 }), fetchImpl: async () => { throw new Error('x'); } }), false);
  assert.equal(await shouldBlock({ ...base, memory: mem, fetchImpl: allow }), false);
  assert.equal(await shouldBlock({ ...base, memory: mem, fetchImpl: allow }), true, 'lượt thứ hai bị lớp bộ nhớ chặn dù Supabase cho phép');
});

test('rateLimit: api/chat.js và api/translate.js dùng lớp dùng chung nhưng vẫn giữ bộ đếm dự phòng', async () => {
  const { readFileSync } = await import('node:fs');
  const chat = readFileSync(new URL('../api/chat.js', import.meta.url), 'utf8');
  const tr = readFileSync(new URL('../api/translate.js', import.meta.url), 'utf8');
  assert.match(chat, /isRateLimited\(getClientIp\(req\)\) \|\| \(await sharedRateLimited\(req\)\)/);
  assert.match(tr, /limited\(who\.sub\) \|\| \(await sharedLimited\(who\.sub, token\)\)/);
  assert.doesNotMatch(chat + tr + (await import('node:fs')).readFileSync(new URL('../src/lib/rateLimit.js', import.meta.url), 'utf8'), /SUPABASE_SERVICE_ROLE_KEY|service_role['"]?\s*[:=]/, 'không dùng service_role trong các hàm của web');
});
