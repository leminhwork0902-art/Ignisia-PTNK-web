import test from 'node:test';
import assert from 'node:assert/strict';
import { PRIVATE_TABLES, PUBLIC_TABLES, cleanBaseUrl, dayVn, fetchAllRows, rowsToCsv, tablesFor } from '../scripts/lib/backupCsv.mjs';

const resp = (status, body) => ({ status, ok: status >= 200 && status < 300, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

test('tablesFor: mặc định không có bảng riêng tư; --with-private thêm bản đầy đủ của org_members', () => {
  const pub = tablesFor().map((t) => t.table);
  for (const priv of ['newsletter_subscribers', 'sponsor_inquiries', 'club_questions', 'club_access_config', 'admin_audit', 'task_submissions']) assert.equal(pub.includes(priv), false, priv);
  const orgPublic = PUBLIC_TABLES.find((t) => t.table === 'org_members');
  assert.ok(orgPublic.select && !/student_id|phone|email|full_name|grade|bio|avatar|facebook|tiktok/.test(orgPublic.select), 'org_members công khai chỉ gồm ban và chức vụ, không có họ tên hay thông tin cá nhân');
  const all = tablesFor({ withPrivate: true });
  assert.equal(all.filter((t) => t.table === 'org_members').length, 1);
  assert.equal(all.find((t) => t.table === 'org_members').file, 'org_members_day_du');
  assert.ok(PRIVATE_TABLES.every((t) => t.order));
  assert.deepEqual(tablesFor({ only: ['faq', 'campaigns'] }).map((t) => t.table).sort(), ['campaigns', 'faq']);
});

test('cleanBaseUrl: chỉ nhận https, bỏ dấu / cuối', () => {
  assert.equal(cleanBaseUrl(' https://abc.supabase.co/ '), 'https://abc.supabase.co');
  assert.equal(cleanBaseUrl('http://abc.supabase.co'), '');
  assert.equal(cleanBaseUrl('https://abc.supabase.co/rest/v1'), '');
  assert.equal(cleanBaseUrl(''), '');
  assert.equal(cleanBaseUrl(undefined), '');
});

test('dayVn: lấy ngày theo giờ Việt Nam (20h30 UTC đã sang ngày mới)', () => {
  assert.equal(dayVn(new Date('2026-12-13T20:30:00Z')), '2026-12-14');
  assert.equal(dayVn(new Date('2026-12-13T10:00:00Z')), '2026-12-13');
});

test('rowsToCsv: BOM, hợp các cột, JSON trong ô, dấu nháy kép và chống công thức', () => {
  const csv = rowsToCsv([{ id: 'a', n: 5, cfg: { x: 1 }, note: 'Nói "xin chào"' }, { id: 'b', extra: '=SUM(A1)' }]);
  assert.ok(csv.startsWith('\uFEFF'));
  const lines = csv.slice(1).split('\n');
  assert.equal(lines[0], '"id","n","cfg","note","extra"');
  assert.equal(lines[1], '"a",5,"{""x"":1}","Nói ""xin chào""",""');
  assert.equal(lines[2], '"b","","","","\'=SUM(A1)"');
});

test('fetchAllRows: đọc nhiều trang cho đến khi trang cuối ít hơn cỡ trang, gửi khóa đúng chỗ', async () => {
  const seen = [];
  const fetchImpl = async (url, opts) => {
    seen.push({ url, range: opts.headers.Range, auth: opts.headers.Authorization });
    const n = seen.length;
    return resp(n < 3 ? 206 : 200, Array.from({ length: n < 3 ? 2 : 1 }, (_, i) => ({ id: `${n}-${i}` })));
  };
  const r = await fetchAllRows({ fetchImpl, baseUrl: 'https://x.supabase.co', key: 'KHOA-GIA', table: 'faq', pageSize: 2 });
  assert.equal(r.ok, true);
  assert.equal(r.rows.length, 5);
  assert.deepEqual(seen.map((s) => s.range), ['0-1', '2-3', '4-5']);
  assert.match(seen[0].url, /^https:\/\/x\.supabase\.co\/rest\/v1\/faq\?select=\*&order=id\.asc$/);
  assert.equal(seen[0].auth, 'Bearer KHOA-GIA');
});

test('fetchAllRows: bảng chưa có thì bỏ qua; lỗi khác thì báo lỗi mà KHÔNG lộ khóa', async () => {
  const missing = await fetchAllRows({ fetchImpl: async () => resp(404, { code: 'PGRST205', message: 'không thấy bảng' }), baseUrl: 'https://x.supabase.co', key: 'KHOA-GIA', table: 'nope' });
  assert.deepEqual([missing.ok, missing.skipped], [false, true]);
  const denied = await fetchAllRows({ fetchImpl: async () => resp(401, { message: 'hết hạn' }), baseUrl: 'https://x.supabase.co', key: 'KHOA-GIA', table: 'faq' });
  assert.equal(denied.ok, false);
  assert.equal(denied.skipped, false);
  assert.match(denied.error, /HTTP 401/);
  assert.ok(!denied.error.includes('KHOA-GIA'));
  const net = await fetchAllRows({ fetchImpl: async () => { throw Object.assign(new Error('boom KHOA-GIA'), { code: 'ENOTFOUND' }); }, baseUrl: 'https://x.supabase.co', key: 'KHOA-GIA', table: 'faq' });
  assert.equal(net.ok, false);
  assert.ok(!net.error.includes('boom') && !net.error.includes('KHOA-GIA'), 'không chép nguyên thông báo lỗi gốc');
  const notJson = await fetchAllRows({ fetchImpl: async () => resp(200, '<html>'), baseUrl: 'https://x.supabase.co', key: 'k', table: 'faq' });
  assert.equal(notJson.ok, false);
});

test('fetchAllRows: dừng ở maxPages để không lặp vô hạn', async () => {
  const r = await fetchAllRows({ fetchImpl: async () => resp(200, [{ id: 1 }, { id: 2 }]), baseUrl: 'https://x.supabase.co', key: 'k', table: 'faq', pageSize: 2, maxPages: 3 });
  assert.equal(r.ok, false);
  assert.match(r.error, /quá 3 trang/);
});
