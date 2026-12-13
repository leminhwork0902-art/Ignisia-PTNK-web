import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyEmbedHeaders, embedStatus, headersForPath, removeEmbedHeaders, validateAncestors } from '../scripts/lib/embedHeaders.mjs';

const real = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
// Mọi kiểm thử chạy trên bản gốc chưa bật nhúng, để kết quả không đổi dù Ban Dev đã chạy enable-embed hay chưa.
const base = removeEmbedHeaders(real);

test('vercel.json hiện tại: bật hay tắt đều nhất quán (tắt = chỉ nhúng được trong chính web này)', () => {
  const st = embedStatus(real);
  const card = headersForPath(real, '/nhung/chien-dich/x');
  const page = headersForPath(real, '/chien-dich');
  assert.equal(page['x-frame-options'], 'SAMEORIGIN', 'trang thường luôn chặn nhúng');
  assert.match(page['content-security-policy'], /frame-ancestors 'self'(;|$)/);
  if (!st.enabled) assert.equal(card['x-frame-options'], 'SAMEORIGIN');
  else assert.equal(card['x-frame-options'], undefined);
});

test('applyEmbedHeaders: chỉ /nhung/ được nới, mọi trang khác giữ nguyên từng tiêu đề', () => {
  const on = applyEmbedHeaders(base, { ancestors: ["'self'", 'https://ptnk.edu.vn'] });
  assert.equal(embedStatus(on).enabled, true);
  assert.deepEqual(embedStatus(on).ancestors, ["'self'", 'https://ptnk.edu.vn']);
  for (const p of ['/', '/chien-dich', '/chien-dich/abc', '/sao-ke', '/api/chat', '/nhung', '/nhungx/abc', '/u/nhung']) {
    assert.deepEqual(headersForPath(on, p), headersForPath(base, p), `${p} phải giữ nguyên`);
  }
  const card = headersForPath(on, '/nhung/chien-dich/muahe26');
  assert.equal(card['x-frame-options'], undefined);
  assert.match(card['content-security-policy'], /frame-ancestors 'self' https:\/\/ptnk\.edu\.vn;/);
  assert.equal(card['x-content-type-options'], 'nosniff');
  assert.ok(card['strict-transport-security']);
  assert.equal(card['content-security-policy'].replace(/frame-ancestors[^;]*/, ''), headersForPath(base, '/')['content-security-policy'].replace(/frame-ancestors[^;]*/, ''), 'ngoài frame-ancestors, CSP của thẻ giống hệt trang thường');
});

test('applyEmbedHeaders: không đụng tới rewrites, crons, functions; chạy lại cho cùng kết quả; không sửa bản gốc', () => {
  const snapshot = JSON.stringify(base);
  const on = applyEmbedHeaders(base);
  assert.equal(JSON.stringify(base), snapshot);
  for (const k of ['rewrites', 'crons', 'functions']) assert.deepEqual(on[k], base[k], k);
  assert.deepEqual(applyEmbedHeaders(on), on);
  assert.deepEqual(embedStatus(on).ancestors, ["'self'", 'https:']);
  const narrowed = applyEmbedHeaders(on, { ancestors: ["'self'", 'https://*.example.org'] });
  assert.deepEqual(embedStatus(narrowed).ancestors, ["'self'", 'https://*.example.org']);
  assert.equal(narrowed.headers.filter((b) => b.source === '/nhung/(.*)').length, 1);
});

test('removeEmbedHeaders: hoàn tác trả đúng cấu hình ban đầu', () => {
  assert.deepEqual(removeEmbedHeaders(applyEmbedHeaders(base)), base);
  assert.deepEqual(removeEmbedHeaders(base), base);
});

test('validateAncestors: chỉ nhận giá trị an toàn', () => {
  assert.deepEqual(validateAncestors(["'self'", 'https:', 'https://a.vn', 'https://*.b.org', 'https://c.com:8443', 'https://a.vn']), ["'self'", 'https:', 'https://a.vn', 'https://*.b.org', 'https://c.com:8443']);
  for (const bad of ['*', 'http://a.vn', 'a.vn', "'none'", 'https://a.vn; script-src *', 'https://a', 'https://*', 'https://a.vn/path', 'data:', '']) {
    assert.throws(() => validateAncestors([bad]), /không hợp lệ|ít nhất/, bad);
  }
  assert.throws(() => validateAncestors([]), /ít nhất/);
});

test('applyEmbedHeaders: cấu hình thiếu CSP hoặc thiếu nhóm chung thì báo lỗi rõ ràng, không đoán', () => {
  assert.throws(() => applyEmbedHeaders({ headers: [] }), /\"\/\(\.\*\)\"/);
  assert.throws(() => applyEmbedHeaders({ headers: [{ source: '/(.*)', headers: [{ key: 'X-Frame-Options', value: 'DENY' }] }] }), /Content-Security-Policy/);
  assert.throws(() => applyEmbedHeaders({}), /headers/);
});
