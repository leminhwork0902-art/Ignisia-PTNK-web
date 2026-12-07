import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnoseDeniedWrite } from '../src/lib/writeDenied';

// Máy khách Supabase giả: chỉ đủ các hàm mà diagnoseDeniedWrite dùng.
function fakeClient({ session, aal, row, rowError, sessionThrows, aalThrows, rowThrows } = {}) {
  const calls = [];
  return {
    calls,
    auth: {
      getSession: async () => {
        if (sessionThrows) throw new Error('boom');
        return { data: { session: session === undefined ? { user: { email: 'Admin@Example.com' } } : session } };
      },
      mfa: {
        getAuthenticatorAssuranceLevel: async () => {
          if (aalThrows) throw new Error('boom');
          return { data: aal || { currentLevel: 'aal1', nextLevel: 'aal1' } };
        },
      },
    },
    from: (table) => ({
      select: () => ({
        eq: (col, id) => ({
          maybeSingle: async () => {
            calls.push({ table, col, id });
            if (rowThrows) throw new Error('boom');
            return rowError ? { data: null, error: rowError } : { data: row === undefined ? { id } : row, error: null };
          },
        }),
      }),
    }),
  };
}
const ask = (c) => diagnoseDeniedWrite(c, { table: 'social_posts', id: 'abc' });

test('writeDenied: chưa đăng nhập -> no_session, không đọc dòng', async () => {
  const c = fakeClient({ session: null });
  assert.deepEqual(await ask(c), { kind: 'no_session', email: '' });
  assert.equal(c.calls.length, 0);
});

test('writeDenied: đã bật TOTP nhưng phiên chưa nhập mã -> needs_aal2 (kèm email)', async () => {
  const r = await ask(fakeClient({ aal: { currentLevel: 'aal1', nextLevel: 'aal2' } }));
  assert.deepEqual(r, { kind: 'needs_aal2', email: 'Admin@Example.com' });
});

test('writeDenied: phiên đã aal2 thì không báo needs_aal2', async () => {
  const r = await ask(fakeClient({ aal: { currentLevel: 'aal2', nextLevel: 'aal2' } }));
  assert.equal(r.kind, 'not_admin');
});

test('writeDenied: dòng không còn -> row_missing, tra đúng bảng và id', async () => {
  const c = fakeClient({ row: null });
  assert.deepEqual(await ask(c), { kind: 'row_missing', email: 'Admin@Example.com' });
  assert.deepEqual(c.calls[0], { table: 'social_posts', col: 'id', id: 'abc' });
});

test('writeDenied: dòng còn, phiên hợp lệ -> not_admin', async () => {
  assert.deepEqual(await ask(fakeClient({})), { kind: 'not_admin', email: 'Admin@Example.com' });
});

test('writeDenied: đọc dòng bị lỗi thì không kết luận "đã xóa" (coi là not_admin)', async () => {
  assert.equal((await ask(fakeClient({ rowError: { code: '42501' } }))).kind, 'not_admin');
  assert.equal((await ask(fakeClient({ rowThrows: true }))).kind, 'not_admin');
});

test('writeDenied: không bao giờ ném lỗi', async () => {
  assert.deepEqual(await ask(fakeClient({ sessionThrows: true })), { kind: 'unknown', email: '' });
  assert.equal((await ask(fakeClient({ aalThrows: true }))).kind, 'not_admin');
});
