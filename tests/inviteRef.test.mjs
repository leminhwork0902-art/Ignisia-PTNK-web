import test from 'node:test';
import assert from 'node:assert/strict';
import { REF_KEY, REF_TTL_MS, captureInviteRef, cleanRef, inviteLink, runInviteRefCapture, storedInviteRef, withoutRef } from '../src/lib/inviteRef.js';

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
};

test('cleanRef: chỉ nhận tên đăng nhập hợp lệ, viết thường', () => {
  assert.equal(cleanRef('Minh.Anh_01'), 'minh.anh_01');
  for (const bad of ['', 'a', '-abc', 'a b', 'a/b', '<script>', 'x'.repeat(33), 'tên-có-dấu', null, undefined, '../..']) assert.equal(cleanRef(bad), '', String(bad));
});

test('inviteLink: dựng đúng link, tên lạ thì trả rỗng', () => {
  assert.equal(inviteLink('Minh.Anh', 'https://ignisia-ptnk.org'), 'https://ignisia-ptnk.org/?ref=minh.anh');
  assert.equal(inviteLink('', 'https://ignisia-ptnk.org'), '');
  assert.equal(inviteLink('a b', 'https://ignisia-ptnk.org'), '');
  assert.equal(inviteLink('minh', ''), '');
});

test('withoutRef: bỏ ref, giữ tham số khác và phần #', () => {
  assert.equal(withoutRef('?ref=minh', '/'), '/');
  assert.equal(withoutRef('?a=1&ref=minh&b=2', '/chien-dich', '#x'), '/chien-dich?a=1&b=2#x');
  assert.equal(withoutRef('', '/sao-ke'), '/sao-ke');
});

test('captureInviteRef / storedInviteRef: lưu mã hợp lệ 30 ngày, mã rác không lưu, hết hạn thì bỏ', () => {
  const s = mem();
  assert.equal(captureInviteRef({ search: '?ref=<b>x</b>', storage: s }), '');
  assert.equal(s._m.size, 0);
  assert.equal(captureInviteRef({ search: '?utm_source=poster', storage: s }), '');
  assert.equal(captureInviteRef({ search: '?ref=Minh.Anh', storage: s, now: 1000 }), 'minh.anh');
  assert.equal(storedInviteRef(s, 1000 + 5), 'minh.anh');
  assert.equal(storedInviteRef(s, 1000 + REF_TTL_MS - 1), 'minh.anh');
  assert.equal(storedInviteRef(s, 1000 + REF_TTL_MS), '');
  assert.equal(storedInviteRef(s, 500), '', 'đồng hồ lùi thì không tin');
  s.setItem(REF_KEY, '{hỏng');
  assert.equal(storedInviteRef(s), '');
  assert.equal(storedInviteRef({ getItem() { throw new Error('bị chặn'); } }), '');
  assert.equal(captureInviteRef({ search: '?ref=minh', storage: { setItem() { throw new Error('đầy'); } } }), 'minh', 'lưu lỗi vẫn không làm hỏng trang');
});

test('runInviteRefCapture: gỡ ?ref= khỏi thanh địa chỉ nhưng giữ phần còn lại; không có ref thì không đụng gì', () => {
  const calls = [];
  const win = (search) => ({ location: { search, pathname: '/chien-dich/x', hash: '#a' }, localStorage: mem(), history: { state: null, replaceState: (...a) => calls.push(a) } });
  const w = win('?ref=Minh&utm_source=poster');
  assert.equal(runInviteRefCapture(w), 'minh');
  assert.deepEqual(calls[0].slice(2), ['/chien-dich/x?utm_source=poster#a']);
  calls.length = 0;
  assert.equal(runInviteRefCapture(win('?utm_source=poster')), '');
  assert.equal(calls.length, 0);
  assert.equal(runInviteRefCapture(null), '');
  const blocked = win('?ref=minh');
  Object.defineProperty(blocked, 'localStorage', { get() { throw new Error('chặn'); } });
  assert.equal(runInviteRefCapture(blocked), '');
});
