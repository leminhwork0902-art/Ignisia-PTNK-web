import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isTriple,
  pickText,
  blankLike,
  sameShape,
  safeSection,
  mergeSections,
  getAtPath,
  setAtPath,
  removeAtPath,
  moveInArray,
  missingTranslations,
  collectTriples,
  safeContentUrl,
  redactPersonal,
} from '../src/lib/contentCore';
import { createContentStore, isMissingTableError } from '../src/lib/contentStore';
import { createContentAdmin, explainDenied, deniedMessage } from '../src/lib/contentAdmin';
import { INTRO, RECRUIT_DEFAULT } from '../src/data/introContent';
import { JD } from '../src/data/jdContent';

const T = (vi, en, zh) => ({ vi, en, zh });

test('isTriple / pickText: chọn chữ theo ngôn ngữ và lùi về ngôn ngữ khác khi thiếu', () => {
  assert.equal(isTriple(T('a', 'b', 'c')), true);
  assert.equal(isTriple({ vi: 'a' }), true);
  assert.equal(isTriple({ en: 'b' }), false); // thiếu vi
  assert.equal(isTriple({ vi: 'a', fr: 'x' }), false);
  assert.equal(isTriple([]), false);
  assert.equal(pickText(T('a', 'b', 'c'), 'zh'), 'c');
  assert.equal(pickText(T('a', '', ''), 'zh'), 'a');
  assert.equal(pickText(T('a', 'b', ''), 'zh'), 'b');
  assert.equal(pickText('thường', 'en'), 'thường');
  assert.equal(pickText(null, 'en'), '');
});

test('sameShape: chặn bản sửa sai kiểu, cho phép bản sửa đúng', () => {
  const base = { title: T('x', 'y', 'z'), items: [{ name: T('a', 'b', 'c'), n: 1 }], on: true, img: '/images/a.jpg' };
  assert.equal(sameShape(base, JSON.parse(JSON.stringify(base))), true);
  assert.equal(sameShape(base, { ...base, items: 'oops' }), false);
  assert.equal(sameShape(base, { ...base, items: [{ name: 'chuỗi thay vì ba ngôn ngữ', n: 1 }] }), false);
  assert.equal(sameShape(base, { ...base, items: [] }), true);
  assert.equal(sameShape(base, { ...base, on: 'yes' }), false);
  assert.equal(sameShape(base, { ...base, items: [{ name: T('a', 'b', 'c'), n: NaN }] }), false);
  assert.equal(sameShape(base, null), false);
  assert.equal(sameShape(base, [base]), false);
});

test('safeSection / mergeSections: bản sửa hợp lệ thay cả phần, sai kiểu thì dùng bản gốc', () => {
  const base = { lead: T('a', 'b', 'c'), list: [T('1', '1', '1')] };
  const rows = { 'intro.lead': T('mới', 'new', '新'), 'intro.list': 'hỏng', 'intro.khac': 1 };
  const merged = mergeSections(base, rows, 'intro.');
  assert.deepEqual(merged.lead, T('mới', 'new', '新'));
  assert.deepEqual(merged.list, base.list);
  assert.equal('khac' in merged, false);
  assert.deepEqual(safeSection(base.list, undefined), base.list);
  assert.deepEqual(safeSection(base.list, null), base.list);
  assert.deepEqual(mergeSections(base, null, 'intro.'), base);
});

test('mergeSections với INTRO thật: không đổi gì khi chưa có bản sửa', () => {
  assert.deepEqual(mergeSections(INTRO, {}, 'intro.'), INTRO);
  const out = mergeSections(INTRO, { 'intro.lead': T('X', 'Y', 'Z') }, 'intro.');
  assert.deepEqual(out.lead, T('X', 'Y', 'Z'));
  assert.deepEqual(out.title, INTRO.title);
});

test('path helpers: set/remove/move không làm hỏng bản gốc', () => {
  const root = { a: [{ n: 1 }, { n: 2 }, { n: 3 }], b: { c: 1, d: 2 } };
  const copy = JSON.parse(JSON.stringify(root));
  const s = setAtPath(root, ['a', 1, 'n'], 9);
  assert.equal(getAtPath(s, ['a', 1, 'n']), 9);
  assert.deepEqual(root, copy);
  const r = removeAtPath(root, ['a', 0]);
  assert.deepEqual(r.a.map((x) => x.n), [2, 3]);
  const r2 = removeAtPath(root, ['b', 'c']);
  assert.deepEqual(r2.b, { d: 2 });
  const m = moveInArray(root, ['a'], 0, 2);
  assert.deepEqual(m.a.map((x) => x.n), [2, 3, 1]);
  assert.equal(moveInArray(root, ['a'], 0, 7), root);
  assert.equal(getAtPath(root, ['x', 'y']), undefined);
  assert.deepEqual(root, copy);
});

test('blankLike giữ đúng hình dạng để thêm mục mới', () => {
  assert.deepEqual(blankLike(T('a', 'b', 'c')), T('', '', ''));
  assert.deepEqual(blankLike({ name: T('a', 'b', 'c'), n: 3, ok: true, tags: ['x'] }), { name: T('', '', ''), n: 0, ok: false, tags: [] });
});

test('missingTranslations / collectTriples tìm đúng ô thiếu bản dịch', () => {
  const v = { a: T('x', '', 'z'), b: [T('y', 'y', 'y'), T('chỉ vi', '', '')], c: T('', '', '') };
  const miss = missingTranslations(v);
  assert.equal(miss.length, 2);
  assert.deepEqual(miss[0].missing, ['en']);
  assert.deepEqual(miss[1].missing, ['en', 'zh']);
  assert.equal(collectTriples(v).length, 4);
});

test('safeContentUrl chỉ cho https hoặc đường dẫn nội bộ', () => {
  assert.equal(safeContentUrl('/images/intro/a.jpg'), '/images/intro/a.jpg');
  assert.equal(safeContentUrl('https://q.me-qr.com/9ih18ya5'), 'https://q.me-qr.com/9ih18ya5');
  assert.equal(safeContentUrl('javascript:alert(1)'), '');
  assert.equal(safeContentUrl('http://x.com'), '');
  assert.equal(safeContentUrl('//evil.com/a'), '');
  assert.equal(safeContentUrl(''), '');
  assert.equal(safeContentUrl('data:text/html;base64,AAAA'), '');
});

test('redactPersonal che số điện thoại và email nhưng giữ email chính thức', () => {
  const s = 'Gọi 0909 123 456 hoặc +84 912 345 678, mail a.b@gmail.com hay ignisia.ptnk@gmail.com';
  const out = redactPersonal(s, ['ignisia.ptnk@gmail.com']);
  assert.ok(!out.includes('0909'));
  assert.ok(!out.includes('912 345'));
  assert.ok(!out.includes('a.b@gmail.com'));
  assert.ok(out.includes('ignisia.ptnk@gmail.com'));
  assert.equal(redactPersonal('Quyên góp 1.500.000 đồng năm 2026'), 'Quyên góp 1.500.000 đồng năm 2026');
  assert.equal(redactPersonal(null), '');
});

// ---- kho nội dung với client giả ----

function memStorage(init = {}) {
  const m = { ...init };
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, dump: () => m };
}

function fakeClient({ rows = [], error = null, onChannel } = {}) {
  const handlers = [];
  const removed = [];
  return {
    removed,
    handlers,
    from: () => ({ select: () => ({ limit: async () => ({ data: error ? null : rows, error }) }) }),
    channel: (name) => {
      const ch = {
        name,
        on: (_t, _f, cb) => { handlers.push(cb); return ch; },
        subscribe: () => { if (onChannel) onChannel(ch); return ch; },
      };
      return ch;
    },
    removeChannel: (ch) => removed.push(ch.name),
  };
}

test('contentStore.load: nạp dòng, lưu cache, báo thay đổi', async () => {
  const storage = memStorage();
  const c = fakeClient({ rows: [{ key: 'intro.lead', value: T('a', 'b', 'c'), updated_at: '2026-01-01' }] });
  const s = createContentStore({ client: c, storage });
  let n = 0;
  s.subscribe(() => { n += 1; });
  assert.equal(await s.load(), true);
  assert.equal(s.getStatus(), 'ready');
  assert.deepEqual(s.get('intro.lead'), T('a', 'b', 'c'));
  assert.equal(s.get('intro.none', 'dự phòng'), 'dự phòng');
  assert.equal(n, 1);
  // tải lại cùng dữ liệu: không báo thay đổi thừa
  await s.load({ force: true });
  assert.equal(n, 1);
  assert.ok(storage.dump().ignisia_ptnk_content_v1.includes('intro.lead'));
});

test('contentStore: lần mở sau dùng ngay cache cũ', () => {
  const storage = memStorage({ ignisia_ptnk_content_v1: JSON.stringify({ rows: { k: 'v' }, stamps: {} }) });
  const s = createContentStore({ client: null, storage });
  assert.equal(s.get('k'), 'v');
  assert.equal(s.getStatus(), 'offline');
});

test('contentStore: cache hỏng không làm vỡ', () => {
  const storage = memStorage({ ignisia_ptnk_content_v1: '{không phải json' });
  const s = createContentStore({ client: null, storage });
  assert.equal(s.get('k', 'x'), 'x');
});

test('contentStore: bảng chưa tạo => coi như chưa có bản sửa, xóa cache cũ', async () => {
  const storage = memStorage({ ignisia_ptnk_content_v1: JSON.stringify({ rows: { k: 'v' }, stamps: {} }) });
  const c = fakeClient({ error: { code: '42P01', message: 'relation "site_content" does not exist' } });
  const s = createContentStore({ client: c, storage });
  assert.equal(await s.load(), false);
  assert.equal(s.getStatus(), 'missing');
  assert.equal(s.get('k', 'dự phòng'), 'dự phòng');
});

test('contentStore: lỗi mạng không xóa cache đang dùng', async () => {
  const storage = memStorage({ ignisia_ptnk_content_v1: JSON.stringify({ rows: { k: 'v' }, stamps: {} }) });
  const c = fakeClient({ error: { code: '500', message: 'network down' } });
  const s = createContentStore({ client: c, storage });
  assert.equal(await s.load(), false);
  assert.equal(s.getStatus(), 'error');
  assert.equal(s.get('k'), 'v');
});

test('contentStore: Realtime INSERT/UPDATE/DELETE cập nhật ngay', async () => {
  const c = fakeClient({ rows: [] });
  const timers = [];
  const s = createContentStore({ client: c, storage: memStorage(), setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimer: () => {} });
  await s.load();
  s.start();
  s.start(); // gọi lại không tạo thêm kênh
  assert.equal(c.handlers.length, 1);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 60000);
  const emit = c.handlers[0];
  emit({ eventType: 'INSERT', new: { key: 'a', value: 1, updated_at: 't' } });
  assert.equal(s.get('a'), 1);
  emit({ eventType: 'UPDATE', new: { key: 'a', value: 2, updated_at: 't2' } });
  assert.equal(s.get('a'), 2);
  emit({ eventType: 'DELETE', old: { key: 'a' } });
  assert.equal(s.get('a', 'x'), 'x');
  emit({ eventType: 'DELETE', old: { key: 'khong-co' } }); // không ném lỗi
  emit({}); // payload rỗng không ném lỗi
  s.stop();
  assert.deepEqual(c.removed, ['site-content']);
});

test('contentStore: người nghe lỗi không làm hỏng người nghe khác', async () => {
  const c = fakeClient({ rows: [{ key: 'a', value: 1 }] });
  const s = createContentStore({ client: c, storage: memStorage() });
  let ok = 0;
  s.subscribe(() => { throw new Error('boom'); });
  s.subscribe(() => { ok += 1; });
  await s.load();
  assert.equal(ok, 1);
});

test('isMissingTableError nhận ra các mã lỗi bảng thiếu', () => {
  assert.equal(isMissingTableError({ code: '42P01' }), true);
  assert.equal(isMissingTableError({ code: 'PGRST205' }), true);
  assert.equal(isMissingTableError({ message: 'Could not find the table public.site_content' }), true);
  assert.equal(isMissingTableError({ code: '500', message: 'timeout' }), false);
  assert.equal(isMissingTableError(null), false);
});

// ---- thao tác quản trị ----

function adminClient({ upsertResult, scope, session = { user: {} }, deleteResult } = {}) {
  const log = [];
  return {
    log,
    auth: { getSession: async () => ({ data: { session } }) },
    rpc: async (name) => {
      log.push(['rpc', name]);
      return { data: scope || null };
    },
    from: (tbl) => ({
      upsert: (row) => ({
        select: async () => {
          log.push(['upsert', tbl, row.key]);
          return upsertResult || { data: [{ key: row.key }], error: null };
        },
      }),
      delete: () => ({
        eq: (col, val) => {
          const p = { select: async () => deleteResult || { data: [{ key: val }], error: null } };
          p.then = (res) => { log.push(['delete', tbl, val]); return Promise.resolve({ error: null }).then(res); };
          return p;
        },
      }),
    }),
  };
}

test('contentAdmin.publish: lưu thành công, cập nhật kho cục bộ ngay', async () => {
  const c = adminClient();
  const store = createContentStore({ client: null, storage: memStorage() });
  const a = createContentAdmin({ client: c, store, tr: (vi) => vi });
  const base = T('a', 'b', 'c');
  const r = await a.publish('intro.lead', T('mới', 'new', '新'), base);
  assert.equal(r.ok, true);
  assert.deepEqual(store.get('intro.lead'), T('mới', 'new', '新'));
});

test('contentAdmin.publish: chặn sai cấu trúc trước khi gọi máy chủ', async () => {
  const c = adminClient();
  const a = createContentAdmin({ client: c, tr: (vi) => vi });
  const r = await a.publish('intro.lead', 'chuỗi thường', T('a', 'b', 'c'));
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'shape');
  assert.equal(c.log.length, 0);
});

test('contentAdmin.publish: RLS từ chối (0 dòng) và giải thích vì sao', async () => {
  const c1 = adminClient({ upsertResult: { data: [], error: null }, scope: { org_editor: true, admin_now: false } });
  const r1 = await createContentAdmin({ client: c1, tr: (vi) => vi }).publish('k', 'v');
  assert.equal(r1.ok, false);
  assert.equal(r1.reason, 'needs_aal2');

  const c2 = adminClient({ upsertResult: { data: null, error: { code: '42501' } }, scope: { org_editor: false, legacy: false, admin_now: false } });
  const r2 = await createContentAdmin({ client: c2, tr: (vi) => vi }).publish('k', 'v');
  assert.equal(r2.reason, 'not_admin');

  const c3 = adminClient({ upsertResult: { data: [], error: null }, session: null });
  const r3 = await createContentAdmin({ client: c3, tr: (vi) => vi }).publish('k', 'v');
  assert.equal(r3.reason, 'no_session');
});

test('contentAdmin: bảng chưa tạo => thông báo chạy dot-10.sql, không ném lỗi', async () => {
  const c = adminClient({ upsertResult: { data: null, error: { code: '42P01', message: 'relation "site_content" does not exist' } } });
  const r = await createContentAdmin({ client: c, tr: (vi) => vi }).publish('k', 'v');
  assert.equal(r.ok, false);
  assert.match(r.message, /dot-10\.sql/);
});

test('contentAdmin: client ném lỗi vẫn trả kết quả an toàn', async () => {
  const bad = { from: () => { throw new Error('boom'); }, auth: { getSession: async () => { throw new Error('x'); } }, rpc: async () => { throw new Error('x'); } };
  const a = createContentAdmin({ client: bad, tr: (vi) => vi });
  assert.equal((await a.publish('k', 'v')).ok, false);
  assert.equal((await a.saveDraft('k', 'v')).ok, false);
  assert.equal((await a.loadDraft('k')).draft, null);
  assert.equal((await a.reset('k')).ok, false);
  assert.deepEqual((await a.history('k')).items, []);
  assert.deepEqual((await a.listAudit()).items, []);
  assert.deepEqual((await a.listTrash()).items, []);
  assert.equal((await a.restoreTrash('x')).ok, false);
});

test('deniedMessage có đủ 3 ngôn ngữ cho mọi lý do', () => {
  const tr = (vi, en, zh) => `${vi}|${en}|${zh}`;
  ['no_session', 'needs_aal2', 'not_admin', 'unknown'].forEach((k) => {
    const parts = deniedMessage(k, tr).split('|');
    assert.equal(parts.length, 3);
    parts.forEach((p) => assert.ok(p.trim().length > 5, k));
  });
});

// ---- dữ liệu mặc định ----

test('RECRUIT_DEFAULT: mặc định ĐÓNG, có đủ 3 ngôn ngữ và nhiệm kỳ 10/2026–10/2027', () => {
  assert.equal(RECRUIT_DEFAULT.open, false);
  assert.ok(isTriple(RECRUIT_DEFAULT.term));
  assert.ok(isTriple(RECRUIT_DEFAULT.closedNote));
  assert.match(RECRUIT_DEFAULT.term.vi, /10\/2026/);
  assert.match(RECRUIT_DEFAULT.term.vi, /10\/2027/);
});

test('RECRUIT_DEFAULT: không đặt sẵn link rút gọn cũ (QR booklet) làm form / JD; link do Ban Điều hành tự dán', () => {
  assert.equal(RECRUIT_DEFAULT.formUrl, '');
  assert.equal(RECRUIT_DEFAULT.jdUrl, '');
  assert.ok(!JSON.stringify(RECRUIT_DEFAULT).includes('me-qr.com'));
});

test('JD: đủ 3 ngôn ngữ, đủ 8 ban và đúng nhiệm kỳ Gen 4.0', () => {
  assert.equal(JD.departments.length, 8);
  assert.deepEqual(missingTranslations(JD), []);
  assert.match(JD.term.vi, /Gen 4\.0/);
  assert.ok(!JSON.stringify(JD).includes('2025'), 'JD không được còn nhiệm kỳ cũ');
  assert.deepEqual(INTRO.jd, JD);
  JD.departments.forEach((d) => {
    assert.ok(isTriple(d.name));
    assert.ok(d.tasks.length > 0);
  });
});
