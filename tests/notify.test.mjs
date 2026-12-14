// Thông báo, theo dõi, thông báo đẩy, thống kê ẩn danh, nhật ký lỗi, cập nhật tức thời.
// Toàn bộ dùng client giả và fetch giả: không cần mạng hay khóa thật.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { cleanStatKey, createStats } from '../src/lib/stats';
import { buildErrorRow, createErrorLogger, installErrorReporting, scrub } from '../src/lib/errorLog';
import { createNoticeStore, noticeToItem, noticeVisible } from '../src/lib/notices';
import { createFollowStore, isMissingFollowError } from '../src/lib/followCore';
import { applyHeartDelta, commentRefresh, reactionChange } from '../src/lib/realtimeCore';
import { getPushState, subscriptionRow, urlBase64ToUint8Array, validPublicKey, enablePush, disablePush } from '../src/lib/pushCore';
import { decryptPayload, encryptPayload, generateVapidKeys, sendPush, validVapid, vapidAuthHeader } from '../src/lib/webPush';
import pushHandler, { cleanPayload } from '../api/push-send';

/* ------------------------------------------------------------------ thống kê ẩn danh */

test('stats: cụm từ có dữ liệu cá nhân thì không ghi, còn lại chuẩn hóa + cắt 60 ký tự', () => {
  assert.equal(cleanStatKey('  Học Bổng   ABC '), 'học bổng abc');
  assert.equal(cleanStatKey('email tôi là a@b.com'), '');
  assert.equal(cleanStatKey('sdt 0901234567'), '');
  assert.equal(cleanStatKey('mật khẩu của tôi là abc12345'), '');
  assert.equal(cleanStatKey('1234567890123'), '');
  assert.equal(cleanStatKey('x'.repeat(200)).length, 60);
  assert.equal(cleanStatKey(''), '');
});

test('stats: bump gọi RPC đúng kind; kind lạ hoặc khóa rỗng thì bỏ qua; lỗi không ném', async () => {
  const calls = [];
  const client = { rpc: async (name, args) => (calls.push([name, args]), { error: null }) };
  const s = createStats({ client });
  assert.equal(await s.bump('search_miss', 'Xin chào'), true);
  assert.deepEqual(calls[0], ['stat_bump', { p_kind: 'search_miss', p_key: 'xin chào' }]);
  assert.equal(await s.bump('chat_ai'), true);
  assert.deepEqual(calls[1][1], { p_kind: 'chat_ai', p_key: '' });
  assert.equal(await s.bump('hack', 'x'), false);
  assert.equal(await s.bump('faq_miss', 'a@b.com'), false);
  assert.equal(calls.length, 2);
  const bad = createStats({ client: { rpc: async () => { throw new Error('mạng'); } } });
  assert.equal(await bad.bump('visit'), false);
  assert.equal(await createStats({ client: null }).bump('visit'), false);
});

test('stats: mỗi tab chỉ đếm một lượt truy cập', async () => {
  const calls = [];
  const store = {};
  const storage = { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } };
  const s = createStats({ client: { rpc: async (n, a) => (calls.push(a.p_kind), { error: null }) }, storage });
  assert.equal(await s.visit(), true);
  assert.equal(await s.visit(), false);
  assert.deepEqual(calls, ['visit']);
});

/* ------------------------------------------------------------------ nhật ký lỗi */

test('errorLog: lọc email, token, khóa trong thông báo và đường dẫn', () => {
  const out = scrub('Lỗi ở a.b@gmail.com token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop url ?access_token=SECRET123&x=1', 400);
  assert.ok(!out.includes('a.b@gmail.com'));
  assert.ok(!out.includes('eyJhbGci'));
  assert.ok(!out.includes('SECRET123'));
  const row = buildErrorRow(new Error('Hỏng rồi 0901234567'), { url: '/x?token=abc', ua: 'UA', release: 'r1' });
  assert.ok(!row.message.includes('0901234567'));
  assert.equal(row.release, 'r1');
  assert.ok(!row.url.includes('abc'));
});

test('errorLog: bỏ lỗi vô hại, chống lặp và giới hạn số lỗi mỗi phiên', async () => {
  const rows = [];
  const client = { from: () => ({ insert: async (r) => (rows.push(r), { error: null }) }) };
  const log = createErrorLogger({ client, max: 3 });
  assert.equal(await log.report(new Error('ResizeObserver loop limit exceeded')), false);
  assert.equal(await log.report(new Error('Lỗi A')), true);
  assert.equal(await log.report(new Error('Lỗi A')), false);
  assert.equal(await log.report(new Error('Lỗi B')), true);
  assert.equal(await log.report(new Error('Lỗi C')), true);
  assert.equal(await log.report(new Error('Lỗi D')), false);
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => r.message.length <= 400 && (r.stack || '').length <= 2000));
  const down = createErrorLogger({ client: { from: () => ({ insert: async () => { throw new Error('x'); } }) } });
  assert.equal(await down.report(new Error('E')), false);
  assert.equal(await createErrorLogger({ client: null }).report(new Error('E')), false);
});

test('errorLog: installErrorReporting gắn và gỡ được hai sự kiện', async () => {
  const handlers = {};
  const target = {
    addEventListener: (n, f) => { handlers[n] = f; },
    removeEventListener: (n) => { delete handlers[n]; },
  };
  const rows = [];
  const log = createErrorLogger({ client: { from: () => ({ insert: async (r) => (rows.push(r), { error: null }) }) } });
  const off = installErrorReporting(log, target);
  assert.deepEqual(Object.keys(handlers).sort(), ['error', 'unhandledrejection']);
  handlers.error({ error: new Error('Boom') });
  handlers.unhandledrejection({ reason: 'lời hứa hỏng' });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(rows.length, 2);
  off();
  assert.deepEqual(Object.keys(handlers), []);
});

/* ------------------------------------------------------------------ thông báo cho chuông */

const N = (o) => ({ id: 'n1', at: '2026-12-01T00:00:00Z', kind: 'info', title: { vi: 'Xin chào', en: 'Hello', zh: '你好' }, body: null, link: '/', target_type: null, target_id: null, ...o });

test('notices: quy tắc ai thấy thông báo nào', () => {
  const following = new Set(['campaign:c1']);
  assert.equal(noticeVisible(N({}), { following }), true);
  assert.equal(noticeVisible(N({ kind: 'campaign', target_type: 'campaign', target_id: 'cX' }), { following }), true, 'chiến dịch mới: ai cũng thấy');
  assert.equal(noticeVisible(N({ kind: 'update', target_type: 'campaign', target_id: 'c1' }), { following }), true);
  assert.equal(noticeVisible(N({ kind: 'update', target_type: 'campaign', target_id: 'c2' }), { following }), false, 'cập nhật chiến dịch không theo dõi thì ẩn');
  assert.equal(noticeVisible(N({ kind: 'update', target_type: 'user', target_id: 'u1' }), { uid: 'u1' }), true);
  assert.equal(noticeVisible(N({ kind: 'update', target_type: 'user', target_id: 'u1' }), { uid: 'u2' }), false);
  assert.equal(noticeVisible(N({ kind: 'update', target_type: 'user', target_id: 'u1' }), {}), false);
  assert.equal(noticeVisible(null, {}), false);
});

test('notices: đổi sang mục chuông đúng ngôn ngữ, chặn đường dẫn ngoài web', () => {
  assert.equal(noticeToItem(N({ kind: 'post' }), 'en').title, 'Hello');
  assert.equal(noticeToItem(N({}), 'zh').title, '你好');
  assert.equal(noticeToItem(N({ title: { vi: 'Chỉ có vi' } }), 'zh').title, 'Chỉ có vi');
  assert.equal(noticeToItem(N({ link: 'https://evil.example' }), 'vi').path, '/');
  assert.equal(noticeToItem(N({ link: '//evil.example' }), 'vi').path, '/');
  assert.equal(noticeToItem(N({ link: '/chien-dich' }), 'vi').path, '/chien-dich');
  assert.equal(noticeToItem(N({ kind: 'campaign' }), 'vi').badge, 'Chiến dịch mới');
});

test('notices: kho tải, nhận thông báo mới qua realtime, bỏ trùng, bảng thiếu thì im lặng', async () => {
  let handler;
  const removed = [];
  const client = {
    from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [N({ id: 'a', at: '2026-12-02' }), N({ id: 'b', at: '2026-12-03' })], error: null }) }) }) }),
    channel: () => ({ on: (_t, _f, fn) => { handler = fn; return { subscribe: () => ({}) }; } }),
    removeChannel: (c) => removed.push(c),
  };
  const store = createNoticeStore({ client, setTimer: () => 1, clearTimer: () => {} });
  let hits = 0;
  store.subscribe(() => { hits += 1; });
  assert.equal(await store.load(), true);
  assert.deepEqual(store.getRows().map((r) => r.id), ['b', 'a'], 'mới nhất trước');
  store.start();
  handler({ eventType: 'INSERT', new: N({ id: 'c', at: '2026-12-05' }) });
  assert.deepEqual(store.getRows().map((r) => r.id), ['c', 'b', 'a']);
  handler({ eventType: 'INSERT', new: N({ id: 'c', at: '2026-12-05' }) });
  assert.equal(store.getRows().length, 3, 'không thêm trùng');
  handler({ eventType: 'DELETE', old: { id: 'a' } });
  assert.deepEqual(store.getRows().map((r) => r.id), ['c', 'b']);
  assert.ok(hits >= 3);
  store.stop();
  assert.equal(removed.length, 1);

  const missing = { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: null, error: { code: '42P01', message: 'relation "site_notices" does not exist' } }) }) }) }) };
  const s2 = createNoticeStore({ client: missing });
  assert.equal(await s2.load(), false);
  assert.equal(s2.getStatus(), 'missing');
  assert.deepEqual(s2.getRows(), []);
});

/* ------------------------------------------------------------------ theo dõi */

function followClient({ failToggle = null, existing = [], count = 3 } = {}) {
  const db = new Set(existing);
  const calls = [];
  return {
    calls,
    rpc: async (name, args) => {
      calls.push(name);
      if (name === 'my_follows') return { data: [...db].map((k) => { const [t, ...r] = k.split(':'); return { target_type: t, target_id: r.join(':') }; }), error: null };
      if (name === 'follow_count') return { data: count + (db.has(`${args.p_type}:${args.p_id}`) ? 1 : 0), error: null };
      if (name === 'toggle_follow') {
        if (failToggle) return { data: null, error: failToggle };
        const k = `${args.p_type}:${args.p_id}`;
        if (db.has(k)) { db.delete(k); return { data: false, error: null }; }
        db.add(k);
        return { data: true, error: null };
      }
      return { data: null, error: { message: 'lạ' } };
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 5));

test('follow: chưa đăng nhập -> yêu cầu đăng nhập, không gọi RPC ghi', async () => {
  const c = followClient();
  const s = createFollowStore({ client: c });
  assert.deepEqual(await s.toggle('campaign', 'c1'), { ok: false, reason: 'login' });
  assert.ok(!c.calls.includes('toggle_follow'));
});

test('follow: bật/tắt theo dõi cập nhật ngay, số người theo dõi đúng, đọc lại danh sách khi đăng nhập', async () => {
  const c = followClient({ existing: ['campaign:c9'] });
  const s = createFollowStore({ client: c });
  s.setUser('u1');
  await tick();
  assert.equal(s.isFollowing('campaign', 'c9'), true);
  await s.loadCount('campaign', 'c1');
  assert.equal(s.count('campaign', 'c1'), 3);
  const r = await s.toggle('campaign', 'c1');
  assert.deepEqual(r, { ok: true, following: true });
  assert.equal(s.isFollowing('campaign', 'c1'), true);
  await tick();
  assert.equal(s.count('campaign', 'c1'), 4);
  const r2 = await s.toggle('campaign', 'c1');
  assert.equal(r2.following, false);
  assert.equal(s.isFollowing('campaign', 'c1'), false);
  s.setUser('');
  assert.equal(s.all().size, 0, 'đăng xuất thì xóa danh sách');
});

test('follow: lỗi máy chủ thì trả lại như cũ; chưa chạy SQL thì nút tự ẩn', async () => {
  const bad = followClient({ failToggle: { code: '500', message: 'boom' } });
  const s = createFollowStore({ client: bad });
  s.setUser('u1');
  await tick();
  await s.loadCount('campaign', 'c1');
  const r = await s.toggle('campaign', 'c1');
  assert.equal(r.ok, false);
  assert.equal(s.isFollowing('campaign', 'c1'), false);
  assert.equal(s.count('campaign', 'c1'), 3);
  assert.equal(s.isAvailable(), true);

  const old = followClient({ failToggle: { code: '23514', message: 'violates check constraint "follows_target_type_check"' } });
  const s2 = createFollowStore({ client: old });
  s2.setUser('u1');
  await tick();
  await s2.toggle('campaign', 'c1');
  assert.equal(s2.isAvailable(), false);
  assert.equal(isMissingFollowError({ code: 'PGRST202' }), true);
  assert.equal(isMissingFollowError({ code: '500', message: 'khác' }), false);
  assert.equal(createFollowStore({ client: null }).isAvailable(), false);
});

/* ------------------------------------------------------------------ cập nhật tức thời tim / bình luận */

test('realtime: tim của người khác cộng/trừ đúng, không âm, không tính mục chưa tải', () => {
  const ins = reactionChange({ eventType: 'INSERT', new: { target_type: 'campaign', target_id: 'c1', user_id: 'u2' } }, 'u1');
  assert.deepEqual(ins, { key: 'campaign:c1', delta: 1, mine: null, own: false });
  const del = reactionChange({ eventType: 'DELETE', old: { target_type: 'social_post', target_id: 'p1', user_id: 'u2' } }, 'u1');
  assert.equal(del.delta, -1);
  const mine = reactionChange({ eventType: 'INSERT', new: { target_type: 'campaign', target_id: 'c1', user_id: 'u1' } }, 'u1');
  assert.equal(mine.own, true);
  assert.equal(mine.mine, true);
  assert.equal(reactionChange({ eventType: 'UPDATE', new: {} }, 'u1'), null);
  assert.equal(reactionChange({ eventType: 'INSERT', new: { target_type: 'lạ', target_id: 'x' } }, ''), null);
  const hearts = new Map([['campaign:c1', 0]]);
  assert.equal(applyHeartDelta(hearts, ins), true);
  assert.equal(hearts.get('campaign:c1'), 1);
  applyHeartDelta(hearts, { key: 'campaign:c1', delta: -1 });
  applyHeartDelta(hearts, { key: 'campaign:c1', delta: -1 });
  assert.equal(hearts.get('campaign:c1'), 0);
  assert.equal(applyHeartDelta(hearts, { key: 'campaign:chua-tai', delta: 1 }), false);
  assert.equal(hearts.has('campaign:chua-tai'), false);
});

test('realtime: sự kiện bình luận cho biết cần đọc lại mục nào', () => {
  assert.deepEqual(commentRefresh({ eventType: 'INSERT', new: { target_type: 'campaign', target_id: 'c1' } }), { key: 'campaign:c1' });
  assert.equal(commentRefresh({ eventType: 'DELETE', old: { id: 'x' } }), 'all');
  assert.deepEqual(commentRefresh({ eventType: 'DELETE', old: { id: 'x', target_type: 'social_post', target_id: 'p' } }), { key: 'social_post:p' });
  assert.equal(commentRefresh({ eventType: 'INSERT', new: {} }), null);
  assert.equal(commentRefresh(null), null);
});

/* ------------------------------------------------------------------ Web Push */

test('webPush: khớp đúng vector kiểm thử RFC 8291 (Phụ lục A)', () => {
  const sub = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
  const out = encryptPayload(sub, 'When I grow up, I want to be a watermelon', {
    asKeys: { privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' },
    salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  });
  assert.equal(
    out.toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
  );
});

function makeDevice() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const auth = crypto.randomBytes(16);
  return {
    privateKey: ecdh.getPrivateKey().toString('base64url'),
    p256dh: ecdh.getPublicKey().toString('base64url'),
    auth: auth.toString('base64url'),
  };
}

test('webPush: mã hóa rồi giải mã lại đúng (nhiều ngôn ngữ, ký tự đặc biệt)', () => {
  const dev = makeDevice();
  const payload = JSON.stringify({ title: { vi: 'Chiến dịch mới: Bữa cơm 300', zh: '新项目：爱心餐' }, url: '/chien-dich' });
  const body = encryptPayload({ p256dh: dev.p256dh, auth: dev.auth }, payload);
  assert.equal(decryptPayload(body, dev.privateKey, dev.p256dh, dev.auth), payload);
  assert.throws(() => encryptPayload({ p256dh: 'x', auth: dev.auth }, 'a'));
  assert.throws(() => encryptPayload({ p256dh: dev.p256dh, auth: 'ngan' }, 'a'));
});

test('webPush: JWT VAPID ký ES256 hợp lệ và kiểm chứng được bằng khóa công khai', () => {
  const keys = generateVapidKeys();
  const vapid = { ...keys, subject: 'mailto:test@example.com' };
  assert.equal(validVapid(vapid), true);
  assert.equal(validVapid({ ...vapid, subject: 'tel:1' }), false);
  assert.equal(validVapid({ publicKey: '', privateKey: '', subject: '' }), false);
  const header = vapidAuthHeader('https://push.example.com/send/abc', vapid, 1_700_000_000_000);
  const m = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/);
  assert.ok(m, header);
  assert.equal(m[4], keys.publicKey);
  const claims = JSON.parse(Buffer.from(m[2], 'base64url').toString());
  assert.equal(claims.aud, 'https://push.example.com');
  assert.equal(claims.sub, 'mailto:test@example.com');
  assert.equal(claims.exp, 1_700_000_000 + 12 * 3600);
  const raw = Buffer.from(keys.publicKey, 'base64url');
  const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') }, format: 'jwk' });
  const ok = crypto.verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3], 'base64url'));
  assert.equal(ok, true);
});

test('webPush: sendPush phân biệt thành công, thiết bị đã hủy (410) và lỗi mạng', async () => {
  const keys = generateVapidKeys();
  const vapid = { ...keys, subject: 'mailto:test@example.com' };
  const dev = makeDevice();
  const sub = { endpoint: 'https://push.example.com/x', p256dh: dev.p256dh, auth: dev.auth };
  let seen;
  const ok = await sendPush(sub, { a: 1 }, vapid, { fetchImpl: async (url, init) => ((seen = { url, init }), { status: 201 }) });
  assert.equal(ok.ok, true);
  assert.equal(seen.init.headers['Content-Encoding'], 'aes128gcm');
  assert.match(seen.init.headers.Authorization, /^vapid t=/);
  assert.equal(JSON.parse(decryptPayload(seen.init.body, dev.privateKey, dev.p256dh, dev.auth)).a, 1);
  const gone = await sendPush(sub, {}, vapid, { fetchImpl: async () => ({ status: 410 }) });
  assert.deepEqual([gone.ok, gone.gone], [false, true]);
  const net = await sendPush(sub, {}, vapid, { fetchImpl: async () => { throw new Error('mạng'); } });
  assert.deepEqual([net.ok, net.gone, net.status], [false, false, 0]);
  const badSub = await sendPush({ endpoint: 'https://p.example.com', p256dh: 'x', auth: 'y' }, {}, vapid, { fetchImpl: async () => ({ status: 201 }) });
  assert.equal(badSub.ok, false);
});

/* ------------------------------------------------------------------ pushCore (trình duyệt) */

test('pushCore: kiểm tra khóa công khai và đổi base64url', () => {
  const keys = generateVapidKeys();
  assert.equal(validPublicKey(keys.publicKey), true);
  assert.equal(validPublicKey(''), false);
  assert.equal(validPublicKey('abc'), false);
  assert.equal(urlBase64ToUint8Array(keys.publicKey).length, 65);
});

test('pushCore: subscriptionRow chỉ nhận https và đủ khóa', () => {
  assert.deepEqual(subscriptionRow({ endpoint: 'https://p.example/x', keys: { p256dh: 'a', auth: 'b' } }), { endpoint: 'https://p.example/x', p256dh: 'a', auth_key: 'b', topics: ['all'] });
  assert.equal(subscriptionRow({ endpoint: 'http://p.example/x', keys: { p256dh: 'a', auth: 'b' } }), null);
  assert.equal(subscriptionRow({ endpoint: 'https://p.example/x', keys: { p256dh: 'a' } }), null);
  assert.equal(subscriptionRow(null), null);
});

function fakeEnv({ permission = 'default', asked = 'granted', existing = null } = {}) {
  let sub = existing;
  const unsub = [];
  const reg = {
    pushManager: {
      getSubscription: async () => sub,
      subscribe: async () => {
        sub = {
          endpoint: 'https://push.example/abc',
          toJSON: () => ({ endpoint: 'https://push.example/abc', keys: { p256dh: 'P', auth: 'A' } }),
          unsubscribe: async () => { unsub.push('x'); sub = null; return true; },
        };
        return sub;
      },
    },
  };
  const env = {
    navigator: { serviceWorker: { getRegistration: async () => reg, ready: Promise.resolve(reg) } },
    PushManager: function PM() {},
    Notification: { permission, requestPermission: async () => asked },
  };
  return { env, unsub };
}

test('pushCore: trạng thái chưa cấu hình / không hỗ trợ / bị chặn / bật / tắt', async () => {
  const keys = generateVapidKeys();
  assert.equal(await getPushState({ vapidKey: '', env: fakeEnv().env }), 'unconfigured');
  assert.equal(await getPushState({ vapidKey: keys.publicKey, env: { navigator: {} } }), 'unsupported');
  assert.equal(await getPushState({ vapidKey: keys.publicKey, env: fakeEnv({ permission: 'denied' }).env }), 'denied');
  assert.equal(await getPushState({ vapidKey: keys.publicKey, env: fakeEnv().env }), 'off');
  const on = fakeEnv({ permission: 'granted', existing: { endpoint: 'https://push.example/abc' } });
  assert.equal(await getPushState({ vapidKey: keys.publicKey, env: on.env }), 'on');
});

test('pushCore: bật thông báo lưu thiết bị (bỏ qua trùng), từ chối quyền thì không lưu, tắt thì xóa', async () => {
  const keys = generateVapidKeys();
  const inserted = [];
  const rpcs = [];
  const client = {
    from: () => ({ insert: async (r) => (inserted.push(r), { error: null }) }),
    rpc: async (n, a) => (rpcs.push([n, a]), { error: null }),
  };
  const stats = [];
  const e1 = fakeEnv();
  const r = await enablePush({ client, vapidKey: keys.publicKey, env: e1.env, onStat: (k) => stats.push(k) });
  assert.equal(r.ok, true);
  assert.equal(inserted[0].endpoint, 'https://push.example/abc');
  assert.deepEqual(stats, ['push_on']);

  const dup = { from: () => ({ insert: async () => ({ error: { code: '23505' } }) }) };
  assert.equal((await enablePush({ client: dup, vapidKey: keys.publicKey, env: fakeEnv().env })).ok, true);
  const fail = { from: () => ({ insert: async () => ({ error: { code: '42501' } }) }) };
  assert.equal((await enablePush({ client: fail, vapidKey: keys.publicKey, env: fakeEnv().env })).ok, false);

  const denied = await enablePush({ client, vapidKey: keys.publicKey, env: fakeEnv({ asked: 'denied' }).env });
  assert.deepEqual([denied.ok, denied.reason], [false, 'denied']);
  assert.equal((await enablePush({ client, vapidKey: 'sai', env: fakeEnv().env })).reason, 'unconfigured');

  const e2 = fakeEnv({ permission: 'granted', existing: { endpoint: 'https://push.example/abc', unsubscribe: async () => true } });
  assert.equal((await disablePush({ client, env: e2.env })).ok, true);
  assert.deepEqual(rpcs[0], ['push_unsubscribe', { p_endpoint: 'https://push.example/abc' }]);
});

/* ------------------------------------------------------------------ api/push-send */

function mockRes() {
  const res = { headers: {}, code: 200, body: null };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.code = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}

async function callPush({ method = 'POST', origin = 'https://site.test', token = 'a.b.c', body = { title: 'Xin chào' }, scope = { org_editor: true }, subs = [], vapid = true, subsStatus = 200 } = {}) {
  const real = globalThis.fetch;
  const keys = generateVapidKeys();
  const saved = { ...process.env };
  process.env.SUPABASE_URL = 'https://x.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon';
  if (vapid) {
    process.env.VAPID_PUBLIC_KEY = keys.publicKey;
    process.env.VAPID_PRIVATE_KEY = keys.privateKey;
    process.env.VAPID_SUBJECT = 'mailto:t@example.com';
  } else {
    delete process.env.VAPID_PUBLIC_KEY; delete process.env.VAPID_PRIVATE_KEY; delete process.env.VAPID_SUBJECT;
  }
  const log = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    log.push(u);
    if (u.includes('/rpc/my_edit_scope')) return { ok: true, status: 200, json: async () => scope };
    if (u.includes('/rest/v1/push_subscriptions')) return { ok: subsStatus === 200, status: subsStatus, json: async () => subs };
    if (u.includes('/rpc/push_unsubscribe')) return { ok: true, status: 204, json: async () => ({}) };
    if (u.startsWith('https://push.')) return { status: u.includes('gone') ? 410 : 201 };
    throw new Error('fetch lạ ' + u);
  };
  const res = mockRes();
  try {
    await pushHandler({ method, headers: { host: 'site.test', origin, authorization: token ? `Bearer ${token}` : '' }, body }, res);
  } finally {
    globalThis.fetch = real;
    process.env = saved;
  }
  return { res, log };
}

test('api/push-send: chặn sai phương thức, sai nguồn, thiếu đăng nhập, không phải Ban Điều hành', async () => {
  assert.equal((await callPush({ method: 'GET' })).res.code, 405);
  assert.equal((await callPush({ origin: 'https://evil.test' })).res.code, 403);
  assert.equal((await callPush({ token: '' })).res.code, 401);
  assert.equal((await callPush({ scope: { org_editor: false, legacy: false } })).res.code, 401);
});

test('api/push-send: chưa đặt khóa VAPID thì 503, tiêu đề trống thì 400', async () => {
  const r = await callPush({ vapid: false });
  assert.equal(r.res.code, 503);
  assert.equal(r.res.body.error, 'MISSING_VAPID');
  assert.equal((await callPush({ body: { title: '   ' } })).res.code, 400);
});

test('api/push-send: gửi tới các thiết bị, xóa thiết bị đã hủy, đếm đúng', async () => {
  const dev1 = makeDevice();
  const dev2 = makeDevice();
  const subs = [
    { endpoint: 'https://push.ok/1', p256dh: dev1.p256dh, auth_key: dev1.auth },
    { endpoint: 'https://push.gone/2', p256dh: dev2.p256dh, auth_key: dev2.auth },
    { endpoint: 'https://push.ok/3', p256dh: 'hong', auth_key: 'hong' },
  ];
  const { res, log } = await callPush({ subs, body: { title: { vi: 'Chiến dịch mới' }, body: 'Mời bạn xem', url: '/chien-dich' } });
  assert.equal(res.code, 200);
  assert.deepEqual([res.body.total, res.body.sent, res.body.failed, res.body.removed], [3, 1, 2, 1]);
  assert.ok(log.some((u) => u.includes('/rpc/push_unsubscribe')));
});

test('api/push-send: cleanPayload cắt độ dài, bù ngôn ngữ thiếu, chặn đường dẫn ngoài web', () => {
  const p = cleanPayload({ title: { vi: 'A'.repeat(300), en: '' }, body: 'nội dung', url: 'https://evil.example' }).payload;
  assert.equal(p.title.vi.length, 90);
  assert.equal(p.title.en, p.title.vi);
  assert.equal(p.title.zh, p.title.vi);
  assert.equal(p.body.en, 'nội dung');
  assert.equal(p.url, '/');
  assert.equal(cleanPayload({ title: 'x', url: '//evil.example' }).payload.url, '/');
  assert.equal(cleanPayload({ title: 'x', url: '/chien-dich?x=1' }).payload.url, '/chien-dich?x=1');
  assert.ok(cleanPayload({}).error);
});

/* ------------------------------------------------------------------ Tổ chức tin tưởng + Hành trình */
import { journeyByMonth, mergeJourney, mergeTrustedOrgs, monthRange, normOrg, seedRowsForDb } from '../src/lib/orgsCore';
import { createTableStore } from '../src/lib/tableStore';
import { TRUSTED_ORGS_SEED } from '../src/data/trustedOrgsSeed';
import { JOURNEY_SEED } from '../src/data/journeySeed';

test('orgs: bản gốc có đủ 20 CLB, đúng dạng, không có IGNISIA', () => {
  const list = mergeTrustedOrgs([]);
  assert.equal(list.length, 20);
  assert.ok(list.every((o) => o.name && o.href.startsWith('https://')));
  assert.ok(!list.some((o) => /ignisia/i.test(o.name)));
  assert.equal(new Set(list.map((o) => o.id)).size, 20, 'id không trùng');
  assert.equal(list.filter((o) => o.permissionOk).length, 0, 'mặc định chưa ai xác nhận đồng ý hiển thị');
});

test('orgs: có dòng trong bảng thì bảng là nguồn chính, dòng ẩn thì biến mất, link nguy hiểm bị bỏ', () => {
  const rows = [
    { id: 'a', name: 'CLB A', visible: true, sort: 2, href: 'javascript:alert(1)', logo_url: 'http://x/y.png', description: 'mô tả' },
    { id: 'b', name: 'CLB B', visible: true, sort: 1, href: 'https://b.example', logo_url: 'https://b.example/l.png' },
    { id: 'c', name: 'CLB C', visible: false, sort: 0 },
  ];
  const list = mergeTrustedOrgs(rows);
  assert.deepEqual(list.map((o) => o.name), ['CLB B', 'CLB A']);
  assert.equal(list[1].href, '');
  assert.equal(list[1].logo, '', 'ảnh http (không mã hóa) bị bỏ');
  assert.equal(normOrg({ name: '  ' }), null);
  // bảng có dòng nhưng tất cả đã ẩn => danh sách trống (Ban Điều hành chủ động xóa hết), không quay lại bản gốc
  assert.equal(mergeTrustedOrgs([{ id: 'x', name: 'Z', visible: false }]).length, 0);
});

test('orgs: seedRowsForDb tạo đủ dòng hợp lệ để nhập vào bảng', () => {
  const rows = seedRowsForDb();
  assert.equal(rows.length, TRUSTED_ORGS_SEED.length);
  assert.ok(rows.every((r) => r.visible === true && r.permission_ok === false && r.name.length <= 160));
});

test('journey: bản gốc đọc được; bảng ghi đè theo id và ẩn được', () => {
  const base = mergeJourney([]);
  assert.equal(base.length, JOURNEY_SEED.length);
  assert.ok(base.every((e, i) => i === 0 || base[i - 1].happenedOn <= e.happenedOn), 'xếp theo ngày');
  const over = mergeJourney([
    { id: 'solace-2024-12-07', happened_on: '2024-12-08', approx: false, kind: 'workshop', amount: 31000000, meals: 0, title: { vi: 'Solace (sửa)' }, visible: true },
    { id: 'meals300-2026-02', happened_on: '2026-02-10', visible: false, title: { vi: 'x' } },
    { id: 'moi', happened_on: '2026-11-01', title: { vi: 'Mới' }, kind: 'visit', amount: -5, visible: true },
    { id: 'hong', happened_on: 'không phải ngày', title: { vi: 'x' } },
  ]);
  assert.equal(over.find((e) => e.id === 'solace-2024-12-07').amount, 31000000);
  assert.ok(!over.some((e) => e.id === 'meals300-2026-02'));
  assert.equal(over.find((e) => e.id === 'moi').amount, 0, 'số tiền âm bị đưa về 0');
  assert.ok(!over.some((e) => e.id === 'hong'));
});

test('journey: gom theo tháng liên tục, tháng trống = 0, đánh dấu ước lượng', () => {
  assert.deepEqual(monthRange('2024-11', '2025-02'), ['2024-11', '2024-12', '2025-01', '2025-02']);
  assert.deepEqual(monthRange('2025-02', '2024-11'), []);
  const entries = mergeJourney([]);
  const { months, max } = journeyByMonth(entries, { today: '2026-12-08' });
  assert.equal(months[0].month, '2023-08');
  assert.equal(months[months.length - 1].month, '2026-12');
  assert.equal(months.length, 41);
  const dec24 = months.find((m) => m.month === '2024-12');
  assert.ok(dec24.count >= 2 && dec24.amount >= 30000000);
  assert.equal(months.find((m) => m.month === '2024-09').count, 0);
  assert.equal(months.find((m) => m.month === '2023-08').approx, false, 'MỘC 08/08/2023 đã có ngày chính xác');
  assert.equal(months.find((m) => m.month === '2025-10').approx, true, 'Gửi miền Trung chỉ ước lượng ngày');
  assert.equal(dec24.approx, false);
  assert.equal(max.count, Math.max(...months.map((m) => m.count)));
  assert.deepEqual(journeyByMonth([]).months, []);
});

test('tableStore: tải, làm mới khi có thay đổi realtime (gộp), bảng thiếu thì im lặng', async () => {
  let handler;
  let loads = 0;
  const client = {
    from: () => ({ select: () => ({ order: () => ({ limit: async () => ((loads += 1), { data: [{ id: loads }], error: null }) }) }) }),
    channel: () => ({ on: (_t, _f, fn) => { handler = fn; return { subscribe: () => ({}) }; } }),
    removeChannel: () => {},
  };
  const store = createTableStore({ client, table: 't', order: { column: 'id' }, setTimer: () => 1, clearTimer: () => {}, debounceMs: 5 });
  await store.load();
  assert.deepEqual(store.getRows(), [{ id: 1 }]);
  store.start();
  handler(); handler(); handler();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(loads, 2, 'ba thay đổi liên tiếp chỉ tải lại một lần');
  assert.deepEqual(store.getRows(), [{ id: 2 }]);
  store.stop();
  const missing = createTableStore({ client: { from: () => ({ select: () => ({ limit: async () => ({ data: null, error: { code: 'PGRST205', message: 'Could not find the table' } }) }) }) }, table: 't' });
  assert.equal(await missing.load(), false);
  assert.equal(missing.getStatus(), 'missing');
});

/* ------------------------------------------------------------------ xác nhận lại bằng OTP */
import { REAUTH_TTL_MS, createReauth } from '../src/lib/reauthCore';

function reauthHarness({ verifyError = null, sendError = null } = {}) {
  let t = 1_000_000;
  const calls = [];
  const gstate = { fails: 0, locked: 0, sends: 0 };
  const guard = {
    canSend: () => (gstate.sends > 0 ? { ok: false, reason: 'cooldown', wait: 100 } : { ok: true }),
    lockLeft: () => gstate.locked,
    recordFail: () => { gstate.fails += 1; if (gstate.fails >= 5) gstate.locked = 300; },
    recordSend: () => { gstate.sends += 1; },
    recordSuccess: () => { gstate.fails = 0; },
  };
  const client = { auth: { signInWithOtp: async (a) => (calls.push(['send', a]), { error: sendError }) } };
  const probeClient = () => ({ auth: { verifyOtp: async (a) => (calls.push(['verify', a]), { error: verifyError }) } });
  const r = createReauth({ client, probeClient, guard, now: () => t });
  return { r, calls, gstate, advance: (ms) => { t += ms; } };
}

test('reauth: gửi mã rồi xác minh bằng client tạm; sau đó 5 phút khỏi hỏi lại', async () => {
  const h = reauthHarness();
  assert.equal(h.r.isFresh(), false);
  assert.equal(await h.r.send('a@b.com'), null);
  assert.deepEqual(h.calls[0][1], { email: 'a@b.com', options: { shouldCreateUser: false } });
  const res = await h.r.confirm('a@b.com', '123 456');
  assert.deepEqual(res, { ok: true });
  assert.deepEqual(h.calls[1][1], { email: 'a@b.com', token: '123456', type: 'email' });
  assert.equal(h.r.isFresh(), true);
  h.advance(REAUTH_TTL_MS - 1);
  assert.equal(h.r.isFresh(), true);
  h.advance(2);
  assert.equal(h.r.isFresh(), false);
  h.r.forget();
});

test('reauth: mã sai thì không xác nhận; sai 5 lần bị khóa; mã thiếu số bị chặn trước khi gọi máy chủ', async () => {
  const h = reauthHarness({ verifyError: { message: 'Token has expired or is invalid' } });
  assert.deepEqual(await h.r.confirm('a@b.com', '12345'), { ok: false, code: 'otp_invalid' });
  assert.equal(h.calls.length, 0, 'mã chưa đủ 6 số thì không gọi máy chủ');
  for (let i = 0; i < 5; i += 1) assert.equal((await h.r.confirm('a@b.com', '000000')).ok, false);
  const locked = await h.r.confirm('a@b.com', '000000');
  assert.deepEqual([locked.ok, locked.code], [false, 'otp_locked']);
  assert.equal(h.r.isFresh(), false);
});

test('reauth: xin mã dồn dập, lỗi captcha, lỗi gửi đều trả mã lỗi rõ ràng', async () => {
  const a = reauthHarness();
  await a.r.send('a@b.com');
  const again = await a.r.send('a@b.com');
  assert.equal(again.message, 'otp_rate_limited');
  assert.equal(again.wait, 100);
  assert.equal((await reauthHarness({ sendError: { message: 'captcha verification process failed' } }).r.send('a@b.com')).message, 'captcha_failed');
  assert.equal((await reauthHarness({ sendError: { message: 'Email rate limit exceeded' } }).r.send('a@b.com')).message, 'otp_rate_limited');
  assert.equal((await reauthHarness({ sendError: { message: 'boom' } }).r.send('a@b.com')).message, 'otp_send_failed');
});

import { bankConfigChanged } from '../src/lib/reauthCore';
test('reauth: chỉ đổi tài khoản ngân hàng / nội dung chuyển khoản / ảnh QR mới cần xác nhận', () => {
  const prev = { qrImage: '/images/qr-momo.jpg', fundAccount: { owner: 'A', bank: 'B', accountNumber: '123', defaultSyntax: 'IGNISIA UNG HO' }, charityLocations: [] };
  assert.equal(bankConfigChanged(prev, { ...prev, charityLocations: [{ id: 1 }] }), false);
  assert.equal(bankConfigChanged(prev, { ...prev, fundAccount: { ...prev.fundAccount, accountNumber: ' 123 ' } }), false, 'khoảng trắng thừa không tính là thay đổi');
  assert.equal(bankConfigChanged(prev, { ...prev, fundAccount: { ...prev.fundAccount, accountNumber: '999' } }), true);
  assert.equal(bankConfigChanged(prev, { ...prev, fundAccount: { ...prev.fundAccount, owner: 'Khác' } }), true);
  assert.equal(bankConfigChanged(prev, { ...prev, fundAccount: { ...prev.fundAccount, defaultSyntax: 'X' } }), true);
  assert.equal(bankConfigChanged(prev, { ...prev, qrImage: 'https://res.cloudinary.com/x.jpg' }), true);
  assert.equal(bankConfigChanged(prev, { adminEmails: ['a@b.c'] }), false, 'không nhắc tới tài khoản ngân hàng thì không hỏi');
  assert.equal(bankConfigChanged(undefined, null), false);
});

/* ------------------------------------------------------------------ công cụ sao kê */
import { buildReport, filterTransactions, groupByCampaign, groupByMonth, maskName, parseMoney, summarize } from '../src/lib/statementTools';
import { buildIcs, googleCalendarUrl } from '../src/lib/ics';

const TX = [
  { id: 'T1', date: '2026-10-05', type: 'IN', sender: 'Nguyễn Văn An', note: 'IGNISIA UNG HO Bữa cơm 300', campaign: 'Bữa cơm 300', amount: 500000 },
  { id: 'T2', date: '2026-10-20', type: 'IN', sender: 'Trần Thị B', note: 'ung ho', campaign: 'Bữa cơm 300', amount: 100000 },
  { id: 'T3', date: '2026-11-02', type: 'OUT', sender: 'Cửa hàng ABC', note: 'Mua gạo', campaign: 'Bữa cơm 300', amount: 350000 },
  { id: 'T4', date: '2026-11-15', type: 'IN', sender: 'Lê C', note: 'Quỹ', campaign: '', amount: 2000000 },
];

test('statement: che tên giống hàm SQL _mask_name', () => {
  assert.equal(maskName('Nguyễn Văn An'), 'Nguyễn V** A');
  assert.equal(maskName('Nguyễn Văn Thị Hoa'), 'Nguyễn V** T** H');
  assert.equal(maskName('Trần An'), 'Trần A');
  assert.equal(maskName('An'), 'A**');
  assert.equal(maskName('   '), 'Ẩn danh');
  assert.equal(maskName(null), 'Ẩn danh');
  assert.equal(maskName('Đỗ Văn Ân'), 'Đỗ V** Â');
});

test('statement: đọc ô nhập tiền kiểu người dùng', () => {
  assert.equal(parseMoney('500000'), 500000);
  assert.equal(parseMoney('500.000'), 500000);
  assert.equal(parseMoney('1,500,000'), 1500000);
  assert.equal(parseMoney('500k'), 500000);
  assert.equal(parseMoney('1,5tr'), 1500000);
  assert.equal(parseMoney('2tr'), 2000000);
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('abc'), null);
});

test('statement: lọc theo từ khóa, loại, chiến dịch, ngày, tiền và sắp xếp', () => {
  assert.deepEqual(filterTransactions(TX, { q: 'ung ho bua com' }).map((t) => t.id), ['T2', 'T1'], 'khớp cả ghi chú lẫn tên chiến dịch, mới nhất trước');
  assert.deepEqual(filterTransactions(TX, { q: 'ignisia ung ho' }).map((t) => t.id), ['T1']);
  assert.deepEqual(filterTransactions(TX, { type: 'OUT' }).map((t) => t.id), ['T3']);
  assert.deepEqual(filterTransactions(TX, { campaign: 'Bữa cơm 300', type: 'IN' }).map((t) => t.id), ['T2', 'T1']);
  assert.deepEqual(filterTransactions(TX, { from: '2026-10-10', to: '2026-11-10' }).map((t) => t.id), ['T3', 'T2']);
  assert.deepEqual(filterTransactions(TX, { min: 200000, max: 600000, sort: 'oldest' }).map((t) => t.id), ['T1', 'T3']);
  assert.deepEqual(filterTransactions(TX, { sort: 'largest' }).map((t) => t.id), ['T4', 'T1', 'T3', 'T2']);
  assert.deepEqual(filterTransactions(TX, { sort: 'smallest' }).map((t) => t.id), ['T2', 'T3', 'T1', 'T4']);
  assert.deepEqual(filterTransactions(TX, { q: '500000' }).map((t) => t.id), ['T1'], 'tìm được theo số tiền');
  assert.deepEqual(filterTransactions(TX, { q: 'khong co gi' }), []);
  assert.equal(filterTransactions(TX, {}).length, 4);
  assert.equal(filterTransactions(null, {}).length, 0);
});

test('statement: tóm tắt, gom theo chiến dịch và theo tháng', () => {
  assert.deepEqual(summarize(TX), { totalIn: 2600000, totalOut: 350000, balance: 2250000, inCount: 3, outCount: 1, count: 4 });
  const g = groupByCampaign(TX);
  assert.deepEqual(g.map((x) => [x.campaign, x.totalIn, x.totalOut, x.balance]), [['Quỹ chung', 2000000, 0, 2000000], ['Bữa cơm 300', 600000, 350000, 250000]]);
  assert.deepEqual(groupByMonth(TX), [{ month: '2026-10', totalIn: 600000, totalOut: 0 }, { month: '2026-11', totalIn: 2000000, totalOut: 350000 }]);
});

test('statement: báo cáo minh bạch che tên người ủng hộ nhưng giữ tên bên nhận chi', () => {
  const r = buildReport(TX, { title: 'Báo cáo' });
  assert.equal(r.from, '2026-10-05');
  assert.equal(r.to, '2026-11-15');
  const t1 = r.rows.find((x) => x.id === 'T1');
  const t3 = r.rows.find((x) => x.id === 'T3');
  assert.equal(t1.who, 'Nguyễn V** A');
  assert.equal(t3.who, 'Cửa hàng ABC');
  assert.ok(!JSON.stringify(r.rows.filter((x) => x.type === 'IN')).includes('Trần Thị B'));
});

test('ics: nhắc lặp hằng tháng có RRULE, link Google có recur', () => {
  const ev = { uid: 'nhac', title: 'Ủng hộ IGNISIA', date: '2026-12-10', startTime: '19:00', recurrence: 'MONTHLY' };
  assert.match(buildIcs(ev), /RRULE:FREQ=MONTHLY/);
  assert.match(googleCalendarUrl(ev), /recur=RRULE%3AFREQ%3DMONTHLY/);
  assert.ok(!/RRULE/.test(buildIcs({ ...ev, recurrence: undefined })));
});

import { thankYouCopy, wrapLines } from '../src/lib/thankYou';
test('thankYou: ngắt dòng vừa chiều rộng, cắt bớt kèm dấu … và đủ chữ 3 ngôn ngữ', () => {
  const measure = (t) => t.length * 10;
  assert.deepEqual(wrapLines('một hai ba bốn năm', 100, measure), ['một hai ba', 'bốn năm']);
  assert.deepEqual(wrapLines('a b c d e f g h i j k l', 40, measure, 2), ['a b', 'c d…']);
  assert.deepEqual(wrapLines('', 100, measure), []);
  assert.deepEqual(wrapLines('siêu-dài-không-có-khoảng-trắng', 20, measure), ['siêu-dài-không-có-khoảng-trắng']);
  for (const l of ['vi', 'en', 'zh']) {
    const c = thankYouCopy(l);
    for (const k of ['title', 'to', 'body', 'amount', 'times', 'campaign', 'date', 'note', 'general', 'anon']) assert.ok(c[k] && c[k].length > 0, `${l}.${k}`);
    assert.ok(/hóa đơn|invoice|发票/i.test(c.note), 'ảnh phải nói rõ không phải hóa đơn');
  }
});

import { buildDonorBoardLocal, loadDonorBoard, normalizeBoardRows } from '../src/lib/donorBoard';
test('donorBoard: gộp theo người, che tên, sắp theo tổng; ưu tiên máy chủ, lỗi thì lùi về tính cục bộ', async () => {
  const txs = [
    { type: 'IN', sender: 'Nguyễn Văn An', amount: 100000, date: '2026-10-01', campaign: 'A' },
    { type: 'IN', sender: 'nguyen van an', amount: 50000, date: '2026-10-05', campaign: 'A' },
    { type: 'IN', sender: 'Trần Thị Bích Hoa', amount: 400000, date: '2026-09-01', campaign: 'B' },
    { type: 'OUT', sender: 'Cửa hàng', amount: 999999, date: '2026-09-02', campaign: 'B' },
    { type: 'IN', sender: '', amount: 20000, date: '2026-09-03', campaign: 'A' },
  ];
  const all = buildDonorBoardLocal(txs);
  assert.deepEqual(all.map((r) => [r.name, r.total, r.gifts]), [['Trần T** B** H', 400000, 1], ['Nguyễn V** A', 150000, 2], ['Ẩn danh', 20000, 1]]);
  assert.equal(all[0].rank, 1);
  const onlyA = buildDonorBoardLocal(txs, { match: (t) => t.campaign === 'A', limit: 1 });
  assert.equal(onlyA.length, 1);
  assert.equal(onlyA[0].name, 'Nguyễn V** A');

  assert.deepEqual(normalizeBoardRows(null), []);
  assert.deepEqual(normalizeBoardRows([{ display_name: 'Lê Hoa', total: '12', gifts: 2, last_at: '2026-10-01T00:00:00', is_public: true }]), [{ rank: 1, name: 'Lê Hoa', total: 12, gifts: 2, last: '2026-10-01', isPublic: true }]);

  let args = null;
  const ok = await loadDonorBoard({ rpc: async (n, a) => { args = [n, a]; return { data: [{ display_name: 'Lê H', total: 5, gifts: 1, last_at: '2026-01-02', is_public: false }], error: null }; }, txs, campaignTitle: 'A', limit: 5 });
  assert.equal(ok.source, 'server');
  assert.deepEqual(args, ['donor_board', { p_campaign: 'A', p_limit: 5 }]);
  const err = await loadDonorBoard({ rpc: async () => ({ data: null, error: { message: 'x' } }), txs });
  assert.equal(err.source, 'local');
  assert.equal(err.rows.length, 3);
  const thrown = await loadDonorBoard({ rpc: async () => { throw new Error('mạng'); }, txs });
  assert.equal(thrown.source, 'local');
  const empty = await loadDonorBoard({ rpc: async () => ({ data: [], error: null }), txs });
  assert.equal(empty.source, 'local');
  const none = await loadDonorBoard({ txs: [] });
  assert.deepEqual(none.rows, []);
});

import { addCampaignUpdate, answerQuestion, askQuestion, qnaErrorKey, sortUpdates, splitQna, validateQuestion } from '../src/lib/campaignQna';
function fakeQna(result = { error: null }) {
  const calls = [];
  const client = {
    from(table) {
      return {
        insert(row) { calls.push(['insert', table, row]); return Promise.resolve(result); },
        update(patch) {
          return {
            eq(col, val) {
              calls.push(['update', table, patch, col, val]);
              // giống Supabase: await thẳng hoặc nối .select('id') để biết số dòng đã sửa (hasRows=false mô phỏng RLS chặn: 0 dòng, không lỗi)
              return Object.assign(Promise.resolve(result), {
                select: () => Promise.resolve({ ...result, data: result.error || result.hasRows === false ? [] : [{ id: val }] }),
              });
            },
          };
        },
      };
    },
  };
  return { client, calls };
}
test('campaignQna: kiểm tra câu hỏi, quy lỗi, hỏi/đáp/đăng nhật ký đúng dữ liệu', async () => {
  assert.equal(validateQuestion('  ab ').reason, 'short');
  assert.equal(validateQuestion('x'.repeat(501)).reason, 'long');
  assert.deepEqual(validateQuestion('  Khoản   này dùng làm gì?  '), { ok: true, text: 'Khoản này dùng làm gì?', reason: '' });
  assert.equal(qnaErrorKey({ message: 'too_many_questions' }), 'too_many');
  assert.equal(qnaErrorKey({ message: 'not_authenticated' }), 'login');
  assert.equal(qnaErrorKey({ code: '42P01', message: 'relation does not exist' }), 'missing');
  assert.equal(qnaErrorKey({ message: 'new row violates row-level security policy' }), 'forbidden');
  assert.equal(qnaErrorKey(new Error('lạ')), 'other');

  let f = fakeQna();
  assert.deepEqual(await askQuestion(f.client, { campaignId: 7, question: 'Tiền dùng vào đâu?' }), { ok: true, error: '' });
  assert.deepEqual(f.calls[0], ['insert', 'campaign_qna', { campaign_id: '7', question: 'Tiền dùng vào đâu?' }]);
  assert.equal((await askQuestion(f.client, { campaignId: 7, question: 'ừ' })).error, 'short');
  assert.equal(f.calls.length, 1, 'câu hỏi sai không được gửi đi');
  assert.equal((await askQuestion(null, { campaignId: 7, question: 'Câu hỏi hợp lệ' })).error, 'missing');
  f = fakeQna({ error: { message: 'too_many_questions' } });
  assert.equal((await askQuestion(f.client, { campaignId: 1, question: 'Câu hỏi hợp lệ' })).error, 'too_many');

  f = fakeQna();
  assert.equal((await answerQuestion(f.client, 'q1', { answer: '  ', status: 'published' })).error, 'empty_answer');
  assert.equal(f.calls.length, 0);
  assert.equal((await answerQuestion(f.client, 'q1', { answer: 'Dùng cho suất ăn.', status: 'published' })).ok, true);
  assert.deepEqual(f.calls[0], ['update', 'campaign_qna', { status: 'published', answer: 'Dùng cho suất ăn.' }, 'id', 'q1']);
  await answerQuestion(f.client, 'q2', { answer: '', status: 'hidden' });
  assert.deepEqual(f.calls[1][2], { status: 'hidden' }, 'ẩn câu hỏi không xóa câu trả lời cũ');
  assert.equal((await answerQuestion(f.client, 'q1', { answer: 'x', status: 'lạ' })).error, 'other');
  // RLS chặn: máy chủ trả 0 dòng mà không báo lỗi thì KHÔNG được báo "đã trả lời"
  f = fakeQna({ error: null, hasRows: false });
  assert.deepEqual(await answerQuestion(f.client, 'q1', { answer: 'Dùng cho suất ăn.', status: 'published' }), { ok: false, error: 'forbidden' });

  const rows = [
    { id: 'a', status: 'published', answer: 'ok', asker: 'u1', created_at: '2026-10-01' },
    { id: 'b', status: 'pending', answer: null, asker: 'u2', created_at: '2026-10-03' },
    { id: 'c', status: 'hidden', answer: 'x', asker: 'u2', created_at: '2026-10-02' },
    { id: 'd', status: 'published', answer: 'moi', asker: 'u3', created_at: '2026-10-05' },
  ];
  const guest = splitQna(rows);
  assert.deepEqual(guest.published.map((r) => r.id), ['d', 'a']);
  assert.deepEqual([guest.mine.length, guest.pending.length, guest.hidden.length], [0, 0, 0]);
  const u2 = splitQna(rows, { uid: 'u2' });
  assert.deepEqual(u2.mine.map((r) => r.id), ['b', 'c']);
  const admin = splitQna(rows, { isAdmin: true });
  assert.deepEqual([admin.pending.map((r) => r.id), admin.hidden.map((r) => r.id)], [['b'], ['c']]);

  f = fakeQna();
  assert.equal((await addCampaignUpdate(f.client, { campaignId: 3, title: { vi: '  ' } })).error, 'empty_title');
  assert.equal((await addCampaignUpdate(f.client, { campaignId: 3, title: { vi: 'Đã trao quà', en: 'Gifts handed over', zh: '' }, body: { vi: 'Chi tiết' }, happenedOn: '2026-11-02', imageUrl: 'http://evil/x.png' })).ok, true);
  assert.deepEqual(f.calls[0][2], { campaign_id: '3', title: { vi: 'Đã trao quà', en: 'Gifts handed over' }, body: { vi: 'Chi tiết' }, happened_on: '2026-11-02' });

  const ups = sortUpdates([
    { id: '1', happened_on: '2026-10-01', title: { vi: 'Một', en: 'One' }, visible: true },
    { id: '2', happened_on: '2026-11-01', title: { vi: 'Hai' }, visible: false },
    { id: '3', happened_on: '2026-12-01', title: { vi: '' }, visible: true },
  ], { lang: 'en' });
  assert.deepEqual(ups.map((u) => [u.id, u.title]), [['1', 'One']]);
  assert.deepEqual(sortUpdates([{ id: '2', happened_on: '2026-11-01', title: { vi: 'Hai' }, visible: false }], { isAdmin: true }).map((u) => u.id), ['2']);
});

import { CAMPAIGN_SORTS, campaignProgress, searchCampaigns } from '../src/lib/campaignFilter';
test('campaignFilter: tìm không dấu có % tương đồng, sắp xếp theo tiến độ / số tiền / hạn', () => {
  const items = [
    { id: 'a', title: 'Bữa cơm yêu thương', category: 'Dự án', code: 'BCYT', location: 'Quận 5', goal: 1000, raised: 500, daysLeft: 10 },
    { id: 'b', title: 'Áo ấm vùng cao', category: 'Dự án', code: 'AAVC', location: 'Hà Giang', goal: 1000, raised: 900, daysLeft: 3 },
    { id: 'c', title: 'Sách cho em', category: 'Dự án', code: 'SCE', location: 'Đồng Tháp', goal: 0, raised: 7000, daysLeft: 0 },
  ];
  assert.deepEqual(searchCampaigns(items).map((r) => r.item.id), ['a', 'b', 'c']);
  assert.ok(searchCampaigns(items).every((r) => r.percent === null));
  const hit = searchCampaigns(items, { q: 'bua com' });
  assert.deepEqual(hit.map((r) => r.item.id), ['a']);
  assert.ok(hit[0].percent >= 60 && hit[0].percent <= 100);
  assert.deepEqual(searchCampaigns(items, { q: 'ha giang' }).map((r) => r.item.id), ['b']);
  assert.deepEqual(searchCampaigns(items, { q: 'xyzxyz' }), []);
  assert.deepEqual(searchCampaigns(items, { sort: 'progress' }).map((r) => r.item.id), ['b', 'a', 'c']);
  assert.deepEqual(searchCampaigns(items, { sort: 'raised' }).map((r) => r.item.id), ['c', 'b', 'a']);
  assert.deepEqual(searchCampaigns(items, { sort: 'ending' }).map((r) => r.item.id), ['b', 'a', 'c']);
  assert.equal(campaignProgress(items[2]), 0);
  assert.equal(campaignProgress({ goal: 100, raised: 500 }), 100);
  assert.deepEqual(CAMPAIGN_SORTS, ['default', 'ending', 'progress', 'raised']);
  assert.deepEqual(searchCampaigns(null), []);
});

import { chartBars, monthLabel } from '../src/lib/orgsCore';
test('chartBars: chiều cao theo %, cột nhỏ vẫn thấy được, đổi số liệu, giữ cờ ước lượng', () => {
  assert.equal(monthLabel('2024-12'), '12/24');
  assert.equal(monthLabel('lạ'), 'lạ');
  const months = [
    { month: '2024-10', amount: 0, meals: 0, count: 0, approx: false, items: [] },
    { month: '2024-11', amount: 1000, meals: 10, count: 1, approx: true, items: [{ id: 'x' }] },
    { month: '2024-12', amount: 20, meals: 500, count: 3, approx: false, items: [] },
    { month: '2025-01', amount: 4000, meals: 0, count: 2, approx: false, items: [] },
  ];
  const a = chartBars(months, 'amount');
  assert.deepEqual(a.map((b) => b.pct), [0, 25, 6, 100]);
  assert.deepEqual(a.map((b) => b.approx), [false, true, false, false]);
  assert.equal(a[1].label, '11/24');
  assert.deepEqual(chartBars(months, 'meals').map((b) => b.pct), [0, 6, 100, 0]);
  assert.deepEqual(chartBars(months, 'count').map((b) => b.pct), [0, 33, 100, 67]);
  assert.deepEqual(chartBars(months, 'lạ').map((b) => b.pct), [0, 25, 6, 100], 'số liệu lạ thì dùng số tiền');
  assert.deepEqual(chartBars([]), []);
  assert.deepEqual(chartBars([{ month: '2025-01', amount: 0, meals: 0, count: 0 }]).map((b) => b.pct), [0]);
});

import { hideOrg, importOrgLogos, restoreOrg } from '../src/lib/orgsAdmin';
function fakeOrgsClient({ rows = [], failInsert = false } = {}) {
  const calls = [];
  let table = rows.map((r) => ({ ...r }));
  const client = {
    from() {
      return {
        select() { return { limit() { return Promise.resolve({ data: table.map((r) => ({ ...r })), error: null }); } }; },
        insert(list) {
          calls.push(['insert', list]);
          if (failInsert) return Promise.resolve({ error: { message: 'x' } });
          table = list.map((r, i) => ({ id: `id${i}`, ...r }));
          return Promise.resolve({ error: null });
        },
        update(patch) {
          return {
            eq(col, val) {
              calls.push(['update', patch, col, val]);
              const hit = table.filter((r) => r[col] === val);
              table = table.map((r) => (r[col] === val ? { ...r, ...patch } : r));
              return Object.assign(Promise.resolve({ error: null }), { select: () => Promise.resolve({ data: hit.map((r) => ({ id: r.id })), error: null }) });
            },
          };
        },
      };
    },
  };
  return { client, calls, get table() { return table; } };
}
test('orgsAdmin: gỡ CLB (từ bản gốc và từ bảng), khôi phục, lưu logo về Cloudinary', async () => {
  const seed = [{ name: 'A', logo_url: 'https://x/a.png', visible: true }, { name: 'B', logo_url: null, visible: true }];
  let f = fakeOrgsClient();
  assert.deepEqual(await hideOrg(f.client, { name: 'B', fromDb: false }, { seedRows: seed }), { ok: true });
  assert.deepEqual(f.calls[0][1].map((r) => [r.name, r.visible]), [['A', true], ['B', false]]);
  f = fakeOrgsClient({ rows: [{ id: 'k1', name: 'A', visible: true }] });
  assert.deepEqual(await hideOrg(f.client, { id: 'k1', name: 'A', fromDb: true }), { ok: true });
  assert.deepEqual(f.calls[0], ['update', { visible: false }, 'id', 'k1']);
  assert.deepEqual(await restoreOrg(f.client, 'k1'), { ok: true });
  assert.deepEqual(f.calls[1], ['update', { visible: true }, 'id', 'k1']);
  assert.equal((await hideOrg(null, { name: 'A' })).error, 'missing');
  assert.equal((await hideOrg(f.client, {})).error, 'invalid');
  assert.equal((await hideOrg(fakeOrgsClient({ failInsert: true }).client, { name: 'A' }, { seedRows: seed })).error, 'db');
  // dòng không còn hoặc RLS chặn: update trả 0 dòng, không được báo thành công
  const ghost = fakeOrgsClient({ rows: [] });
  assert.deepEqual(await hideOrg(ghost.client, { id: 'khong-co', name: 'A', fromDb: true }), { ok: false, error: 'denied' });
  assert.deepEqual(await restoreOrg(ghost.client, 'khong-co'), { ok: false, error: 'denied' });

  // Bảng trống: nhập bản gốc rồi lưu logo; logo đã ở Cloudinary / không có thì bỏ qua; ảnh lỗi thì tính vào failed
  f = fakeOrgsClient();
  const seed2 = [
    { name: 'A', logo_url: 'https://x/a.png' },
    { name: 'B', logo_url: 'https://res.cloudinary.com/demo/b.png' },
    { name: 'C', logo_url: null },
    { name: 'D', logo_url: 'https://x/d.png' },
  ];
  const rehost = async (urls) => ({ urls: urls.map((u) => (u.endsWith('a.png') ? 'https://res.cloudinary.com/demo/a2.png' : u)), failed: 1 });
  const r = await importOrgLogos(f.client, { rehost, seedRows: seed2 });
  assert.deepEqual(r, { ok: true, saved: 1, failed: 1 });
  assert.equal(f.table.find((x) => x.name === 'A').logo_url, 'https://res.cloudinary.com/demo/a2.png');
  assert.equal(f.table.find((x) => x.name === 'D').logo_url, 'https://x/d.png', 'ảnh lỗi giữ link cũ');
  const done = fakeOrgsClient({ rows: [{ id: 'z1', name: 'Z', logo_url: 'https://res.cloudinary.com/demo/z.png' }, { id: 'z2', name: 'Y', logo_url: null }] });
  assert.deepEqual(await importOrgLogos(done.client, { rehost: async () => { throw new Error('không được gọi'); } }), { ok: true, saved: 0, failed: 0 });
  assert.equal((await importOrgLogos(null, { rehost })).error, 'missing');
});

import { donorStats } from '../src/lib/donorBoard';
test('donorStats: đếm người ủng hộ khác nhau và ngày gần nhất', () => {
  assert.deepEqual(donorStats([]), { donors: 0, last: '' });
  assert.deepEqual(donorStats(null), { donors: 0, last: '' });
  const r = donorStats([
    { type: 'IN', sender: 'Nguyễn Văn An', date: '2026-10-01' },
    { type: 'IN', sender: 'nguyen van an ', date: '2026-10-05' },
    { type: 'IN', sender: 'Lê Hoa', date: '2026-09-01' },
    { type: 'OUT', sender: 'Cửa hàng', date: '2026-11-01T10:00:00' },
    { type: 'IN', sender: '', date: '' },
  ]);
  assert.deepEqual(r, { donors: 3, last: '2026-11-01' });
});

import * as mc from '../src/lib/manageCore';
function fakeManage({ updateRows = null, error = null } = {}) {
  const calls = [];
  const chain = (op, payload) => {
    const st = { op, payload, filters: [] };
    const api = {
      eq(c, v) { st.filters.push([c, v]); return api; },
      select() { return api; },
      order() { return api; },
      limit() { return api; },
      then(res) { calls.push(st); return Promise.resolve({ data: updateRows == null ? [{ id: 'x' }] : updateRows, error }).then(res); },
    };
    return api;
  };
  return { calls, client: { from: () => ({ select: () => chain('select'), insert: (p) => chain('insert', p), update: (p) => chain('update', p), delete: () => chain('delete') }), rpc: async (n, a) => { calls.push({ op: 'rpc', n, a }); return { data: 'ok', error }; } } };
}
test('manageCore: slugId, FAQ / ghi chú / hành trình / CLB / thông báo được làm sạch và chặn dữ liệu sai', () => {
  assert.equal(mc.slugId('Ủng hộ bằng cách nào?'), 'ung-ho-bang-cach-nao');
  assert.equal(mc.slugId('Ủng hộ', new Set(['ung-ho', 'ung-ho-2'])), 'ung-ho-3');
  assert.equal(mc.slugId('???'), 'muc');
  const faq = mc.cleanFaqRow({ q: { vi: ' Hỏi gì? ', en: '', zh: '' }, a: { vi: 'Đáp.' }, kw: { vi: 'một, hai;ba\nbốn' }, link: '//evil.com', audience: 'lạ', status: 'draft' });
  assert.equal(faq.ok, true);
  assert.deepEqual(faq.row.kw, { vi: ['một', 'hai', 'ba', 'bốn'] });
  assert.equal(faq.row.id, 'hoi-gi');
  assert.equal(faq.row.link, null, 'link không bắt đầu bằng / hợp lệ thì bỏ');
  assert.equal(faq.row.audience, 'public');
  assert.equal(faq.row.status, 'draft');
  assert.equal(mc.cleanFaqRow({ q: { vi: '' }, a: { vi: 'x' } }).error, 'q_empty');
  assert.equal(mc.cleanFaqRow({ q: { vi: 'x' }, a: { vi: ' ' } }).error, 'a_empty');
  assert.equal(mc.cleanFaqRow({ id: 'giu-nguyen', q: { vi: 'x' }, a: { vi: 'y' }, link: '/hoi-dap' }, { isNew: false }).row.id, 'giu-nguyen');
  assert.equal(mc.cleanFaqRow({ q: { vi: 'x' }, a: { vi: 'y' }, link: '/hoi-dap#a' }).row.link, '/hoi-dap#a');

  assert.equal(mc.cleanNoteRow({ title: '', body: 'x' }).error, 'title_empty');
  assert.equal(mc.cleanNoteRow({ title: 't', body: ' ' }).error, 'body_empty');
  assert.deepEqual(mc.cleanNoteRow({ title: ' t ', body: 'b', status: 'hidden' }).row, { title: 't', body: 'b', audience: 'public', status: 'hidden', sort: 0 });

  const j = mc.cleanJourneyRow({ title: { vi: 'Phát cơm' }, happened_on: '2026-10-05', amount: '-5', meals: '120.4', kind: 'meals', approx: 1, note: { vi: 'ghi chú' } });
  assert.equal(j.ok, true);
  assert.deepEqual([j.row.amount, j.row.meals, j.row.approx, j.row.gifts, j.row.id], [0, 120, true, null, 'phat-com-2026-10-05']);
  assert.deepEqual(j.row.note, { vi: 'ghi chú', en: '', zh: '' });
  assert.equal(mc.cleanJourneyRow({ title: { vi: 'x' }, happened_on: '2026-13-40' }).error, 'date_bad');
  assert.equal(mc.cleanJourneyRow({ title: { vi: 'x' }, happened_on: 'hôm nay' }).error, 'date_bad');
  assert.equal(mc.cleanJourneyRow({ title: { vi: '' }, happened_on: '2026-01-01' }).error, 'title_empty');
  assert.equal(mc.cleanJourneyRow({ title: { vi: 'x' }, happened_on: '2026-01-01', kind: 'lạ' }).row.kind, 'other');

  const o = mc.cleanOrgRow({ name: ' CLB A ', logo_url: 'javascript:alert(1)', href: 'http://x.com', recruiting: 1 });
  assert.deepEqual([o.row.name, o.row.logo_url, o.row.href, o.row.recruiting], ['CLB A', null, null, true]);
  assert.equal(mc.cleanOrgRow({ name: 'B', logo_url: '/images/intro/a.jpg', href: 'https://b.vn' }).row.logo_url, '/images/intro/a.jpg');
  assert.equal(mc.cleanOrgRow({ name: ' ' }).error, 'name_empty');

  const n = mc.cleanNoticeRow({ title: { vi: 'Có chiến dịch mới', en: '' }, link: '/chien-dich', target_type: 'campaign', target_id: 'c1', kind: 'update' });
  assert.deepEqual(n.row.title, { vi: 'Có chiến dịch mới', en: 'Có chiến dịch mới', zh: 'Có chiến dịch mới' });
  assert.deepEqual([n.row.body, n.row.link, n.row.target_type, n.row.target_id, n.row.kind], [null, '/chien-dich', 'campaign', 'c1', 'update']);
  assert.equal(mc.cleanNoticeRow({ title: { vi: 'x' }, target_type: 'user', target_id: 'u' }).row.target_type, null, 'không cho gửi thông báo riêng cho một người từ đây');
  assert.equal(mc.cleanNoticeRow({ title: { vi: '' } }).error, 'title_empty');
});

test('manageCore: ghi, xóa, khôi phục, gửi đẩy và đọc kết quả lỗi', async () => {
  let f = fakeManage();
  assert.deepEqual(await mc.saveRow(f.client, 'faq', { id: 'a', q: {} }, { isNew: true }), { ok: true });
  assert.equal(f.calls[0].op, 'insert');
  assert.deepEqual(await mc.saveRow(f.client, 'faq', { id: 'a', status: 'hidden' }, { isNew: false }), { ok: true });
  assert.deepEqual(f.calls[1].payload, { status: 'hidden' });
  assert.deepEqual(f.calls[1].filters, [['id', 'a']]);
  f = fakeManage({ updateRows: [] });
  assert.equal((await mc.saveRow(f.client, 'faq', { id: 'a' }, { isNew: false })).error, 'denied', 'update không trúng dòng nào = bị RLS chặn');
  f = fakeManage({ error: { code: '23505', message: 'duplicate key' } });
  assert.equal((await mc.saveRow(f.client, 'faq', { id: 'a' }, { isNew: true })).error, 'duplicate');
  f = fakeManage({ error: { code: '42501', message: 'x' } });
  assert.equal((await mc.removeRow(f.client, 'faq', 'a')).error, 'denied');
  f = fakeManage({ error: { code: 'PGRST205', message: 'Could not find the table' } });
  assert.equal((await mc.listRows(f.client, 'faq')).error, 'missing');
  assert.equal((await mc.saveRow(null, 'faq', {}, { isNew: true })).error, 'missing');
  f = fakeManage();
  assert.deepEqual(await mc.restoreTrash(f.client, 'uuid-1'), { ok: true, result: 'ok' });
  assert.deepEqual(f.calls[0], { op: 'rpc', n: 'restore_deleted_item', a: { p_id: 'uuid-1' } });
  assert.equal((await mc.restoreTrash(f.client, '')).error, 'missing');

  const calls = [];
  const mk = (status, json) => async (url, init) => { calls.push([url, init]); return { status, ok: status < 400, json: async () => json }; };
  assert.deepEqual(await mc.sendPush({ fetchImpl: mk(200, { ok: true, sent: 3, failed: 1 }), token: 't', title: { vi: 'Xin chào' }, body: { vi: 'b' }, url: '/chien-dich' }), { ok: true, sent: 3, failed: 1, removed: 0, skipped: 0 });
  assert.equal(calls[0][0], '/api/push-send');
  assert.equal(calls[0][1].headers.Authorization, 'Bearer t');
  assert.equal((await mc.sendPush({ fetchImpl: mk(503, { ok: false, error: 'MISSING_VAPID' }), token: 't', title: { vi: 'x' } })).error, 'no_vapid');
  assert.equal((await mc.sendPush({ fetchImpl: mk(403, { ok: false, error: 'no' }), token: 't', title: { vi: 'x' } })).error, 'server');
  assert.equal((await mc.sendPush({ fetchImpl: mk(200, {}), token: '', title: { vi: 'x' } })).error, 'no_session');
  assert.equal((await mc.sendPush({ fetchImpl: async () => { throw new Error('x'); }, token: 't', title: { vi: 'x' } })).error, 'network');
});

test('manageCore: thống kê, nhật ký, thùng rác và tab theo quyền', () => {
  const rows = [
    { day: '2026-12-01', kind: 'visit', key: '', n: 10 },
    { day: '2026-12-02', kind: 'visit', key: '', n: 5 },
    { day: '2026-12-02', kind: 'search_miss', key: 'mua hang', n: 4 },
    { day: '2026-12-02', kind: 'search_miss', key: 'xin chao', n: 7 },
    { day: '2026-12-01', kind: 'search_miss', key: 'mua hang', n: 1 },
    { day: '2026-10-01', kind: 'visit', key: '', n: 999 },
  ];
  const s = mc.summarizeStats(rows, { days: 30 });
  assert.equal(s.kinds.visit.total, 15, 'loại bỏ số liệu quá 30 ngày');
  assert.deepEqual(s.kinds.search_miss.top, [{ key: 'xin chao', n: 7 }, { key: 'mua hang', n: 5 }]);
  assert.deepEqual(s.visitsByDay, [{ day: '2026-12-01', n: 10 }, { day: '2026-12-02', n: 5 }]);
  assert.deepEqual(mc.summarizeStats(null), { kinds: {}, visitsByDay: [] });

  assert.deepEqual(mc.formatAudit({ at: '2026-12-03T10:20:30Z', actor_email: 'a@x.vn', tbl: 'faq', op: 'UPDATE', key: 'ung-ho' }, 'en'), { when: '2026-12-03 10:20', who: 'a@x.vn', what: 'Edited · FAQ · ung-ho' });
  assert.equal(mc.formatAudit({ tbl: 'lạ', op: 'INSERT' }).what, 'Thêm · lạ');

  const item = { tbl: 'campaigns', row_id: 'c1', row_data: { title: 'Bữa cơm yêu thương' }, deleted_at: '2026-12-01T00:00:00Z' };
  assert.equal(mc.trashLabel(item), 'chiến dịch: Bữa cơm yêu thương');
  assert.equal(mc.trashDaysLeft(item, Date.parse('2026-12-08T00:00:00Z')), 23);
  assert.equal(mc.trashDaysLeft(item, Date.parse('2027-03-01T00:00:00Z')), 0);
  assert.equal(mc.trashDaysLeft({}), 0);

  assert.ok(!mc.visibleTabs().some((t) => t.id === 'errors'));
  assert.ok(mc.visibleTabs({ dev: true }).some((t) => t.id === 'errors'));
});

import { FAQ_SEED } from '../src/data/faqSeed.js';
test('manageCore: nhập bản gốc vào bảng trước khi sửa lần đầu; Hành trình trộn bản gốc với bảng', async () => {
  const r0 = mc.faqEntryToRow(FAQ_SEED[0], 0);
  assert.deepEqual([r0.id, r0.category, r0.sort, r0.link, r0.audience, r0.status], ['about-what', 'about', 10, '/gioi-thieu', 'public', 'published']);
  assert.ok(Array.isArray(r0.kw.vi) && r0.kw.vi.length === 1);
  assert.equal(mc.faqEntryToRow(FAQ_SEED[FAQ_SEED.length - 1], FAQ_SEED.length - 1).sort, FAQ_SEED.length * 10);

  const calls = [];
  let table = [];
  const client = {
    from() {
      return {
        select() { return { limit: async () => ({ data: table.slice(0, 1), error: null }) }; },
        insert: async (rows) => { calls.push(rows.length); table = table.concat(rows.map((r) => ({ id: r.id || 'x' }))); return { error: null }; },
      };
    },
  };
  const first = await mc.ensureFaqSeeded(client, FAQ_SEED);
  assert.deepEqual([first.ok, first.imported], [true, FAQ_SEED.length]);
  assert.ok(calls.every((n) => n <= 100) && calls.reduce((a, b) => a + b, 0) === FAQ_SEED.length, 'nhập theo lô tối đa 100 dòng');
  assert.deepEqual(await mc.ensureFaqSeeded(client, FAQ_SEED), { ok: true, imported: 0 }, 'bảng đã có dòng thì không nhập thêm');
  table = [];
  assert.equal((await mc.ensureOrgsSeeded(client, [{ name: 'A' }, { name: 'B' }])).imported, 2);
  assert.equal((await mc.ensureOrgsSeeded(client, [{ name: 'A' }])).imported, 0);
  assert.equal((await mc.ensureFaqSeeded(null, [])).error, 'missing');

  const list = mc.journeyAdminList(
    [{ id: JOURNEY_SEED[0].id, happened_on: '2023-08-15T00:00:00', title: { vi: 'Đã sửa' }, visible: false, kind: 'visit' }, { id: 'moi', happened_on: '2030-01-01', title: { vi: 'Mới' }, visible: true }],
    JOURNEY_SEED
  );
  assert.equal(list.length, JOURNEY_SEED.length + 1);
  assert.equal(list[0].id, 'moi');
  const edited = list.find((x) => x.id === JOURNEY_SEED[0].id);
  assert.deepEqual([edited.source, edited.visible, edited.title.vi], ['db', false, 'Đã sửa']);
  assert.ok(list.filter((x) => x.source === 'seed').length === JOURNEY_SEED.length - 1);

  let up = null;
  const c2 = { from: () => ({ upsert: (row, opt) => ({ select: async () => { up = [row, opt]; return { data: [{ id: row.id }], error: null }; } }) }) };
  assert.deepEqual(await mc.upsertRow(c2, 'journey_entries', { id: 'a' }), { ok: true });
  assert.deepEqual(up, [{ id: 'a' }, { onConflict: 'id' }]);
});

/* ---------- manualStats: số liệu lịch sử nhập tay & số liệu mạng xã hội nhập tay ---------- */
import { applyManualStats as _applyManual, mergeSocialStats as _mergeSocial } from '../src/lib/manualStats.js';

test('applyManualStats: tắt công tắc -> giữ nguyên số tự tính', () => {
  const r = _applyManual({ totalIn: 1000, totalOut: 400, balance: 600 }, { on: false, amountIn: 5000 });
  assert.equal(r.totalIn, 1000);
  assert.equal(r.balance, 600);
  assert.equal(r.active, false);
});

test('applyManualStats: bật -> CỘNG thêm, số dư = thu - chi', () => {
  const r = _applyManual({ totalIn: 1000, totalOut: 400, balance: 600 }, { on: true, amountIn: 9000, amountOut: 2500, campaigns: 3, people: 120, meals: 800, gifts: 40, asOf: '2026-06-30' });
  assert.equal(r.totalIn, 10000);
  assert.equal(r.totalOut, 2900);
  assert.equal(r.balance, 7100);
  assert.equal(r.campaigns, 3);
  assert.equal(r.asOf, '2026-06-30');
  assert.equal(r.active, true);
});

test('applyManualStats: số âm, chữ, NaN coi như 0; ngày sai bị bỏ; không có stats vẫn an toàn', () => {
  const r = _applyManual(undefined, { on: true, amountIn: -5, amountOut: 'abc', campaigns: NaN, asOf: 'hôm qua' });
  assert.equal(r.totalIn, 0);
  assert.equal(r.totalOut, 0);
  assert.equal(r.active, false);
  assert.equal(r.asOf, '');
  assert.equal(_applyManual({ totalIn: 5, totalOut: 1, balance: 4 }, null).totalIn, 5);
});

test('mergeSocialStats: chỉ nhận số hợp lệ, giữ phần còn lại của bản gốc', () => {
  const base = { asOf: '2026-12-07', facebook: { followers: 5400, followersApprox: true, following: 0 }, tiktok: { followers: 1175, following: 0, likes: 26800, likesApprox: true } };
  const r = _mergeSocial(base, { asOf: '2027-01-15', facebook: { followers: 5612, followersApprox: false }, tiktok: { followers: -4, likes: 'x' } });
  assert.equal(r.asOf, '2027-01-15');
  assert.equal(r.facebook.followers, 5612);
  assert.equal(r.facebook.followersApprox, false);
  assert.equal(r.tiktok.followers, 1175, 'số âm bị bỏ');
  assert.equal(r.tiktok.likes, 26800, 'chữ bị bỏ');
  assert.deepEqual(_mergeSocial(base, undefined), base);
  assert.equal(_mergeSocial(base, { asOf: 'x' }).asOf, '2026-12-07');
});

/* ---------- assignCampaign: gán lại chiến dịch cho giao dịch ---------- */
import { assignTransactionCampaign as _assignTx, campaignOptions as _campOpts, assignErrorKey as _assignErr, GENERAL_FUND as _GF } from '../src/lib/assignCampaign.js';

test('campaignOptions: Quỹ chung đứng đầu, không trùng, có cả giá trị hiện tại', () => {
  const o = _campOpts([{ title: 'A' }, { title: 'A' }, { title: ' B ' }, null, { title: '' }], 'Cũ');
  assert.deepEqual(o, [_GF, 'A', 'B', 'Cũ']);
  assert.deepEqual(_campOpts([], _GF), [_GF]);
});

test('assignErrorKey: phân loại lỗi RPC', () => {
  assert.equal(_assignErr({ code: 'PGRST202', message: 'x' }), 'missing');
  assert.equal(_assignErr({ message: 'forbidden' }), 'denied');
  assert.equal(_assignErr({ message: 'not_found' }), 'not_found');
  assert.equal(_assignErr({ message: 'invalid_campaign' }), 'invalid');
  assert.equal(_assignErr({ message: 'boom' }), 'other');
});

test('assignTransactionCampaign: gọi đúng RPC; chặn đầu vào xấu trước khi gọi mạng', async () => {
  const calls = [];
  const client = { rpc: async (n, a) => { calls.push([n, a]); return { error: null }; } };
  assert.deepEqual(await _assignTx(client, 'TX1', 'Chiến dịch A', _GF), { ok: true });
  assert.deepEqual(calls, [['assign_transaction_campaign', { p_tx: 'TX1', p_campaign: 'Chiến dịch A' }]]);
  assert.equal((await _assignTx(client, 'TX1', 'Chiến dịch A', 'Chiến dịch A')).error, 'same');
  assert.equal((await _assignTx(client, '', 'A', '')).error, 'not_found');
  assert.equal((await _assignTx(client, 'TX1', '   ', '')).error, 'invalid');
  assert.equal((await _assignTx(client, 'TX1', 'x'.repeat(161), '')).error, 'invalid');
  assert.equal((await _assignTx(null, 'TX1', 'A', '')).error, 'missing');
  assert.equal(calls.length, 1, 'các ca xấu không gọi RPC');
  const denied = { rpc: async () => ({ error: { message: 'forbidden' } }) };
  assert.equal((await _assignTx(denied, 'TX1', 'A', '')).error, 'denied');
  const boom = { rpc: async () => { throw new Error('mạng'); } };
  assert.equal((await _assignTx(boom, 'TX1', 'A', '')).error, 'other');
});

/* ---------- newsletter: đăng ký / hủy / xuất CSV ---------- */
import { isValidEmail as _isEmail, normalizeEmail as _normEmail, newsletterErrorKey as _nlErr, subscribeNewsletter as _nlSub, unsubscribeNewsletter as _nlUnsub, parseUnsubToken as _nlTok, subscribersToCsv as _nlCsv, summarizeSubscribers as _nlSum } from '../src/lib/newsletter.js';

test('newsletter: kiểm tra email', () => {
  assert.equal(_isEmail('  Hoc.Sinh+tin@Gmail.com '), true);
  assert.equal(_normEmail('  A@B.VN '), 'a@b.vn');
  for (const bad of ['', 'abc', 'a@b', 'a@b.c', '@b.vn', 'a b@c.vn', 'a@@b.vn', `${'a'.repeat(250)}@x.vn`, null, undefined]) assert.equal(_isEmail(bad), false, String(bad));
});

test('newsletter: subscribe gọi đúng RPC, chặn email xấu trước khi gọi mạng, phân loại lỗi', async () => {
  const calls = [];
  const ok = { rpc: async (n, a) => { calls.push([n, a]); return { data: 'ok', error: null }; } };
  assert.deepEqual(await _nlSub(ok, ' A@B.vn ', 'en'), { ok: true });
  assert.deepEqual(calls, [['newsletter_subscribe', { p_email: 'a@b.vn', p_lang: 'en' }]]);
  assert.equal((await _nlSub(ok, 'x', 'vi')).error, 'invalid_email');
  assert.equal((await _nlSub(ok, 'a@b.vn', 'fr')).ok, true);
  assert.equal(calls[1][1].p_lang, 'vi', 'ngôn ngữ lạ về vi');
  assert.equal(calls.length, 2);
  assert.equal((await _nlSub(null, 'a@b.vn')).error, 'missing');
  assert.equal((await _nlSub({ rpc: async () => ({ error: { code: 'PGRST202' } }) }, 'a@b.vn')).error, 'missing');
  assert.equal((await _nlSub({ rpc: async () => ({ error: { message: 'too_many' } }) }, 'a@b.vn')).error, 'too_many');
  assert.equal((await _nlSub({ rpc: async () => { throw new Error('Failed to fetch'); } }, 'a@b.vn')).error, 'network');
  assert.equal(_nlErr({ message: 'weird' }), 'other');
});

test('newsletter: parseUnsubToken chỉ nhận UUID, unsubscribe kiểm tra mã trước khi gọi', async () => {
  const t = '3f2b8c1e-5d4a-4e6b-9c7d-1a2b3c4d5e6f';
  assert.equal(_nlTok(`?huy-ban-tin=${t.toUpperCase()}&x=1`), t);
  assert.equal(_nlTok('?huy-ban-tin=abc'), '');
  assert.equal(_nlTok('?huy-ban-tin='), '');
  assert.equal(_nlTok(''), '');
  const calls = [];
  const c = { rpc: async (n, a) => { calls.push([n, a]); return { data: true, error: null }; } };
  assert.deepEqual(await _nlUnsub(c, t), { ok: true, changed: true });
  assert.deepEqual(calls[0], ['newsletter_unsubscribe', { p_token: t }]);
  assert.equal((await _nlUnsub(c, 'not-a-uuid')).error, 'invalid_token');
  assert.equal(calls.length, 1);
  assert.deepEqual(await _nlUnsub({ rpc: async () => ({ data: false, error: null }) }, t), { ok: true, changed: false });
});

test('newsletter: CSV chỉ người đang đăng ký, có liên kết hủy, chặn công thức Excel', () => {
  const rows = [
    { email: 'a@x.vn', lang: 'vi', created_at: '2026-12-01T00:00:00Z', unsub_token: 'T1' },
    { email: 'gone@x.vn', lang: 'en', created_at: '2026-12-02T00:00:00Z', unsub_token: 'T2', unsubscribed_at: '2026-12-03T00:00:00Z' },
    { email: '=cmd@x.vn', lang: 'zh', created_at: '2026-12-04T00:00:00Z', unsub_token: 'T3' },
  ];
  const csv = _nlCsv(rows, { baseUrl: 'https://ignisia-ptnk.org/' });
  assert.ok(csv.startsWith('﻿email,lang,created_at,unsubscribe_link\r\n'));
  assert.ok(csv.includes('a@x.vn,vi,2026-12-01T00:00:00Z,https://ignisia-ptnk.org/?huy-ban-tin=T1'));
  assert.ok(!csv.includes('gone@x.vn'), 'người đã hủy không có trong CSV');
  assert.ok(csv.includes("'=cmd@x.vn"), 'ô bắt đầu bằng = bị vô hiệu hóa');
  assert.equal(csv.trim().split('\r\n').length, 3);
  assert.deepEqual(_nlSum(rows), { total: 3, active: 2, unsubscribed: 1, byLang: { vi: 1, en: 0, zh: 1 } });
  assert.deepEqual(_nlSum(null), { total: 0, active: 0, unsubscribed: 0, byLang: { vi: 0, en: 0, zh: 0 } });
});

test('formatAudit: thao tác ASSIGN (gán chiến dịch cho giao dịch) đọc được ở cả 3 ngôn ngữ', async () => {
  const { formatAudit: fa } = await import('../src/lib/manageCore.js');
  const row = { at: '2026-12-02T03:04:05Z', actor_email: 'a@x.vn', op: 'ASSIGN', tbl: 'transactions', key: 'TX9' };
  assert.equal(fa(row, 'vi').what, 'Gán chiến dịch · giao dịch · TX9');
  assert.equal(fa(row, 'en').what, 'Assigned campaign · transaction · TX9');
  assert.ok(/分配/.test(fa(row, 'zh').what));
});

test('Bé Lửa: bật "open" mà chưa có link form hợp lệ thì vẫn nói ĐANG ĐÓNG và không đưa link', async () => {
  const { recruitLines } = await import('../src/lib/chatKnowledge.js');
  const noLink = recruitLines({ open: true, formUrl: '' }, 'vi').join('\n');
  assert.match(noLink, /ĐANG ĐÓNG/);
  assert.doesNotMatch(noLink, /Form đăng ký/);
  const badLink = recruitLines({ open: true, formUrl: 'javascript:alert(1)' }, 'vi').join('\n');
  assert.match(badLink, /ĐANG ĐÓNG/);
  const ok = recruitLines({ open: true, formUrl: 'https://forms.gle/abc', deadline: '20/09/2026' }, 'vi').join('\n');
  assert.match(ok, /ĐANG MỞ, hạn nộp 20\/09\/2026/);
  assert.match(ok, /Form đăng ký: https:\/\/forms\.gle\/abc/);
});
