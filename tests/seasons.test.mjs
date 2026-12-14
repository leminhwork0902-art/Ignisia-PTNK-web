// Mùa lễ: ngày Noel / Tết, múi giờ Việt Nam, và ba nơi (seasons.js, theme-boot.js, og.js) không được lệch nhau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SEASONS, inSeason, seasonIdAt } from '../src/data/seasons';
import handler from '../api/og.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const vn = (iso) => new Date(`${iso}+07:00`);

test('Noel: 1/12 đến hết 24/1 mỗi năm', () => {
  assert.equal(seasonIdAt(vn('2026-11-30T23:59:59')), '');
  assert.equal(seasonIdAt(vn('2026-12-01T00:00:00')), 'xmas');
  assert.equal(seasonIdAt(vn('2026-12-25T12:00:00')), 'xmas');
  assert.equal(seasonIdAt(vn('2027-01-24T23:59:59')), 'xmas');
  assert.equal(seasonIdAt(vn('2027-12-15T12:00:00')), 'xmas');
  assert.equal(seasonIdAt(vn('2028-01-10T12:00:00')), 'xmas');
});

test('Tết Đinh Mùi 2027: 25/1 đến hết 21/2/2027, mùng 1 là 6/2', () => {
  assert.equal(seasonIdAt(vn('2027-01-25T00:00:00')), 'tet');
  assert.equal(seasonIdAt(vn('2027-02-06T12:00:00')), 'tet');
  assert.equal(seasonIdAt(vn('2027-02-21T23:59:59')), 'tet');
  assert.equal(seasonIdAt(vn('2027-02-22T00:00:00')), '');
});

test('Tết Mậu Thân 2028: 25/1 đến hết 10/2/2028, mùng 1 là 26/1 (Noel hết ngày 24/1 nên không chồng)', () => {
  assert.equal(seasonIdAt(vn('2028-01-24T23:59:59')), 'xmas');
  assert.equal(seasonIdAt(vn('2028-01-25T00:00:00')), 'tet');
  assert.equal(seasonIdAt(vn('2028-01-26T12:00:00')), 'tet');
  assert.equal(seasonIdAt(vn('2028-02-10T23:59:59')), 'tet');
  assert.equal(seasonIdAt(vn('2028-02-11T00:00:00')), '');
});

test('chưa khai báo Tết 2029 thì năm 2029 về màu thường (không tự đoán ngày Tết)', () => {
  assert.equal(seasonIdAt(vn('2029-02-13T12:00:00')), '');
  assert.equal(seasonIdAt(vn('2029-02-20T12:00:00')), '');
});

test('tính theo giờ Việt Nam, không theo UTC', () => {
  assert.equal(seasonIdAt(new Date('2027-01-24T17:30:00Z')), 'tet'); // 00:30 ngày 25/1 giờ VN
  assert.equal(seasonIdAt(new Date('2027-01-24T16:59:00Z')), 'xmas'); // 23:59 ngày 24/1 giờ VN
  assert.equal(seasonIdAt(new Date('2027-02-21T17:00:00Z')), ''); // 00:00 ngày 22/2 giờ VN
});

test('hai mùa không bao giờ chồng ngày lên nhau (quét 2025 đến 2034)', () => {
  for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2035, 0, 1); t += 86400000) {
    const d = new Date(t);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    // Đếm theo từng DÒNG của bảng (không theo mã mùa, vì mỗi năm có một dòng 'tet' riêng).
    const hits = SEASONS.filter((s) => inSeason(s, y, m, day));
    assert.ok(hits.length <= 1, `${y}-${m}-${day} thuộc nhiều mùa`);
  }
});

test('mỗi mùa có ngày hợp lệ (tháng 1-12, ngày 1-31, from <= to với mùa một năm)', () => {
  for (const s of SEASONS) {
    assert.match(s.id, /^[a-z]+$/);
    for (const part of [s.from, s.to]) {
      assert.ok(part.length === 2 || part.length === 3, `${s.id}: from/to phải có 2 hoặc 3 phần tử`);
      const [m, d] = part.slice(-2);
      assert.ok(m >= 1 && m <= 12 && d >= 1 && d <= 31, `${s.id}: ngày ${part} không hợp lệ`);
    }
    assert.equal(s.from.length, s.to.length, `${s.id}: from và to phải cùng dạng`);
    if (s.from.length === 3) {
      const k = (p) => p[0] * 10000 + p[1] * 100 + p[2];
      assert.ok(k(s.from) <= k(s.to), `${s.id}: ngày bắt đầu sau ngày kết thúc`);
    }
  }
});

function tableOf(text) {
  const m = text.match(/SEASONS-TABLE-BEGIN\s*([\s\S]*?)\s*\/\/ SEASONS-TABLE-END/);
  assert.ok(m, 'thiếu cặp dòng SEASONS-TABLE-BEGIN / SEASONS-TABLE-END');
  return m[1]
    .replace(/\s+/g, ' ')
    .replace(/^(export\s+)?(const|var|let)\s+SEASONS\s*=\s*/, '')
    .replace(/;\s*$/, '')
    .trim();
}

test('bảng ngày giống hệt nhau ở seasons.js, theme-boot.js và api/og.js', () => {
  const a = tableOf(read('src/data/seasons.js'));
  const b = tableOf(read('public/theme-boot.js'));
  const c = tableOf(read('api/og.js'));
  assert.equal(b, a, 'public/theme-boot.js lệch src/data/seasons.js');
  assert.equal(c, a, 'api/og.js lệch src/data/seasons.js');
});

/** Chạy public/theme-boot.js trong một "trang giả" tại thời điểm ts, trả về data-season (hoặc ''). */
function bootSeason(ts, search = '') {
  const attrs = {};
  class FakeDate extends Date {
    static now() {
      return ts;
    }
  }
  const store = {};
  const ctx = {
    Date: FakeDate,
    location: { search },
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    document: {
      documentElement: { setAttribute: (k, v) => { attrs[k] = v; } },
      querySelector: () => null,
    },
  };
  vm.runInNewContext(read('public/theme-boot.js'), ctx);
  return attrs['data-season'] || '';
}

test('theme-boot.js cho kết quả y hệt seasons.js mọi ngày từ 11/2026 đến 3/2028', () => {
  for (let t = Date.UTC(2026, 10, 1); t <= Date.UTC(2028, 2, 1); t += 86400000) {
    for (const hour of [0, 12, 23]) {
      const ts = t + hour * 3600 * 1000 - 7 * 3600 * 1000; // giờ địa phương VN
      assert.equal(bootSeason(ts), seasonIdAt(new Date(ts)), new Date(ts + 7 * 3600 * 1000).toISOString());
    }
  }
});

test('theme-boot.js: ?theme= ép mùa, normal tắt, giá trị lạ bị bỏ qua', () => {
  const july = vn('2026-07-15T12:00:00').getTime();
  const dec = vn('2026-12-20T12:00:00').getTime();
  assert.equal(bootSeason(july, '?theme=tet'), 'tet');
  assert.equal(bootSeason(july, '?theme=xmas'), 'xmas');
  assert.equal(bootSeason(dec, '?theme=normal'), '');
  assert.equal(bootSeason(dec, '?theme=bay-ba'), 'xmas');
});

async function ogImageAt(ts) {
  const RealDate = globalThis.Date;
  class FakeDate extends RealDate {
    constructor(...a) {
      if (a.length === 0) super(ts);
      else super(...a);
    }
    static now() {
      return ts;
    }
  }
  let html = '';
  const res = { setHeader() {}, status() { return res; }, send(b) { html = b; return res; }, end(b) { html = b || html; return res; } };
  globalThis.Date = FakeDate;
  try {
    await handler({ query: { path: '/' }, headers: {} }, res);
  } finally {
    globalThis.Date = RealDate;
  }
  return (html.match(/property="og:image" content="([^"]+)"/) || [])[1] || '';
}

test('api/og.js: ảnh chia sẻ theo mùa (Noel có ảnh riêng, mùa khác dùng banner thường)', async () => {
  assert.match(await ogImageAt(vn('2026-12-20T12:00:00').getTime()), /og-xmas\.jpg$/);
  assert.match(await ogImageAt(vn('2027-02-06T12:00:00').getTime()), /banner-ignisia\.jpg$/);
  assert.match(await ogImageAt(vn('2026-07-15T12:00:00').getTime()), /banner-ignisia\.jpg$/);
});
