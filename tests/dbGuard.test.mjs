import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteConfirmed, isPermissionDenied, updateConfirmed } from '../src/lib/dbGuard';
import { removeRow } from '../src/lib/manageCore';
import { deleteTaskRow } from '../src/lib/internalApi';

/*
 * Supabase trả 0 dòng (không báo lỗi) khi chính sách RLS chặn update/delete. Các hàm dưới đây phải phát hiện điều đó
 * để giao diện không cập nhật trước khi máy chủ xác nhận.
 */

// Client giả: mô phỏng chuỗi from().delete()/update().eq().select() và đọc kiểm tra (maybeSingle) để chẩn đoán.
function fakeClient({ rows = [{ id: 'a' }], deniedByRls = false, error = null, session = true } = {}) {
  const calls = [];
  const client = {
    calls,
    auth: {
      getSession: async () => ({ data: { session: session ? { user: { email: 'x@example.com' } } : null } }),
      mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: 'aal1', nextLevel: 'aal1' } }) },
    },
    from(table) {
      return {
        delete() {
          return {
            eq(col, val) {
              calls.push(['delete', table, col, val]);
              return { select: async () => ({ error, data: error || deniedByRls ? (error ? null : []) : rows.filter((r) => r[col] === val) }) };
            },
          };
        },
        update(patch) {
          return {
            eq(col, val) {
              calls.push(['update', table, patch, col, val]);
              return { select: async () => ({ error, data: error ? null : deniedByRls ? [] : rows.filter((r) => r[col] === val) }) };
            },
          };
        },
        select() {
          return { eq: (col, val) => ({ maybeSingle: async () => ({ error: null, data: rows.find((r) => r[col] === val) || null }) }) };
        },
      };
    },
  };
  return client;
}

test('deleteConfirmed: xóa trúng dòng thì trả số dòng đã xóa', async () => {
  const c = fakeClient();
  assert.deepEqual(await deleteConfirmed(c, 'campaigns', 'a'), { deleted: 1, alreadyGone: false });
  assert.deepEqual(c.calls[0], ['delete', 'campaigns', 'id', 'a']);
});

test('deleteConfirmed: RLS chặn (0 dòng nhưng dòng còn) thì ném permission_denied, không im lặng', async () => {
  const c = fakeClient({ deniedByRls: true });
  await assert.rejects(() => deleteConfirmed(c, 'campaigns', 'a'), (e) => {
    assert.equal(e.code, 'permission_denied');
    assert.equal(e.denied, 'not_admin');
    assert.equal(isPermissionDenied(e), true);
    return true;
  });
});

test('deleteConfirmed: chưa đăng nhập hoặc dòng đã mất được phân biệt', async () => {
  await assert.rejects(() => deleteConfirmed(fakeClient({ deniedByRls: true, session: false }), 'campaigns', 'a'), (e) => e.denied === 'no_session');
  // dòng đã không còn trên máy chủ: coi như đã xóa xong, giao diện được phép bỏ nó đi
  const gone = await deleteConfirmed(fakeClient({ rows: [] }), 'campaigns', 'a');
  assert.deepEqual(gone, { deleted: 0, alreadyGone: true });
});

test('deleteConfirmed: lỗi máy chủ được ném nguyên, thiếu client báo not_configured', async () => {
  await assert.rejects(() => deleteConfirmed(fakeClient({ error: { code: '42501', message: 'row-level security' } }), 'campaigns', 'a'), (e) => e.code === '42501');
  await assert.rejects(() => deleteConfirmed(null, 'campaigns', 'a'), /not_configured/);
});

test('updateConfirmed: sửa trúng dòng thì trả số dòng, 0 dòng thì ném permission_denied', async () => {
  const c = fakeClient();
  assert.equal(await updateConfirmed(c, 'faq', { status: 'hidden' }, 'a'), 1);
  assert.deepEqual(c.calls[0], ['update', 'faq', { status: 'hidden' }, 'id', 'a']);
  await assert.rejects(() => updateConfirmed(fakeClient({ deniedByRls: true }), 'faq', { status: 'hidden' }, 'a'), (e) => isPermissionDenied(e));
  await assert.rejects(() => updateConfirmed(fakeClient({ error: { message: 'lỗi mạng' } }), 'faq', {}, 'a'), (e) => e.message === 'lỗi mạng');
});

test('manageCore.removeRow: RLS chặn (0 dòng) báo denied, xóa thật mới báo ok', async () => {
  assert.deepEqual(await removeRow(fakeClient(), 'faq', 'a'), { ok: true });
  assert.deepEqual(await removeRow(fakeClient({ deniedByRls: true }), 'faq', 'a'), { ok: false, error: 'denied' });
  assert.equal((await removeRow(null, 'faq', 'a')).error, 'missing');
});

test('internalApi: xóa việc / bảng tin dùng deleteConfirmed (không có Supabase thì báo chưa cấu hình)', async () => {
  await assert.rejects(() => deleteTaskRow('t1'), /supabase_not_configured/);
});
