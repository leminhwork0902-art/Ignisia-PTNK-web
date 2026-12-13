import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CANONICAL_PLACES,
  MAP_PLACE_GROUPS,
  buildPlaces,
  filterPlacesByGen,
  filterPlacesByGroup,
  findPlaceFor,
} from '../src/lib/mapPlaces.js';
import { distanceMeters, circleBounds } from '../src/lib/slippy.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('map: 12 điểm chuẩn, mỗi điểm có ghi chú ba ngôn ngữ và không dùng dấu gạch dài nối câu', () => {
  assert.equal(CANONICAL_PLACES.length, 12);
  for (const p of CANONICAL_PLACES) {
    for (const k of ['note', 'noteEn', 'noteZh']) {
      assert.ok(p[k] && p[k].length > 20, `${p.slug}.${k} thiếu`);
      // Tên chiến dịch trong ngoặc kép có thể chứa dấu gạch (tên riêng), nên bỏ phần đó trước khi kiểm.
      assert.ok(!/ — | – /.test(p[k].replace(/“[^”]*”/g, '')), `${p.slug}.${k} còn dấu gạch dài nối câu`);
    }
    assert.ok(/[\u4e00-\u9fff]/.test(p.noteZh), `${p.slug}.noteZh phải có chữ Hán`);
    assert.ok(!/[àáạảãâăđêôơưèéẹẻẽìíòóọỏõùúụủũỳýỵỷỹ]/i.test(p.noteEn.replace(/“[^”]*”/g, '').replace(/@\S+/g, '')), `${p.slug}.noteEn còn tiếng Việt ngoài tên riêng trong ngoặc kép`);
  }
});

test('map: ba nhóm có màu và hình khác nhau (cam đậm vuông / xanh dương tròn / xanh lá nhà)', () => {
  const by = Object.fromEntries(MAP_PLACE_GROUPS.map((g) => [g.id, g]));
  assert.equal(by.school.shape, 'square');
  assert.equal(by.workshop.shape, 'circle');
  assert.equal(by.shelter.shape, 'house');
  assert.equal(new Set(MAP_PLACE_GROUPS.map((g) => g.color)).size, 3);
  assert.match(by.school.badgeClass, /orange/);
  assert.match(by.workshop.badgeClass, /blue/);
  assert.match(by.shelter.badgeClass, /emerald/);
});

test('map: buildPlaces trả đủ 12 điểm, mọi điểm có tọa độ thật trong Việt Nam, lọc nhóm và Gen đúng', () => {
  const places = buildPlaces({ campaigns: [], hubs: [], scheduleItems: [], lookup: () => ({ lat: 10.78, lng: 106.7 }) });
  assert.equal(places.length, 12);
  for (const p of places) {
    assert.ok(p.lat > 8 && p.lat < 24 && p.lng > 102 && p.lng < 115, `${p.slug} ngoài Việt Nam`);
    assert.equal(p.approx, false, `${p.slug} là điểm chuẩn, không phải ước lượng`);
  }
  assert.equal(filterPlacesByGroup(places, 'school').length, 2);
  assert.equal(filterPlacesByGroup(places, 'workshop').length, 4);
  assert.equal(filterPlacesByGroup(places, 'shelter').length, 6);
  assert.ok(filterPlacesByGen(places, 'gen1').length >= 2);
  assert.equal(filterPlacesByGen(places, 'all').length, 12);
  assert.equal(findPlaceFor(places, { placeSlug: 'mai-am-kim-chi' }).slug, 'mai-am-kim-chi');
});

test('map: địa chỉ không có tọa độ thật được đánh dấu ước lượng (không rải ngẫu nhiên)', () => {
  const lookup = () => ({ lat: 10.8105, lng: 106.7091 });
  const hub = { id: 'h1', title: 'Điểm thử', group: 'workshop', address: '1 Đường Thử, Bình Thạnh, TP.HCM', description: 'x' };
  const withHub = buildPlaces({ hubs: [hub], lookup, includeCanonical: true });
  const h = withHub.find((p) => p.rawId === 'h1');
  assert.ok(h, 'không thấy điểm tự thêm');
  assert.equal(h.approx, true);
  assert.equal(h.lat, 10.8105);
  assert.equal(h.lng, 106.7091);
  const exact = buildPlaces({ hubs: [{ ...hub, id: 'h2', lat: 10.81, lng: 106.71 }], lookup });
  assert.equal(exact.find((p) => p.rawId === 'h2').approx, false);
});

test('map: khoảng cách và khung bao quanh vòng tròn', () => {
  const d = distanceMeters(10.768, 106.682, 10.8105, 106.7091);
  assert.ok(d > 5000 && d < 6000, String(d));
  assert.equal(Math.round(distanceMeters(10, 106, 10, 106)), 0);
  const b = circleBounds(10.768, 106.682, 7500);
  const far = Math.max(...b.map((p) => distanceMeters(10.768, 106.682, p.lat, p.lng)));
  assert.ok(far > 7500 && far < 7500 * 1.5);
});

test('map: giao diện không còn khung Google Maps nhúng và CSP đã bỏ maps.google.com', () => {
  const section = read('src/components/CharityMapSection.jsx');
  assert.ok(!/<iframe/.test(section), 'còn iframe trong CharityMapSection');
  assert.ok(!/maps\.google\.com\/maps\?/.test(section));
  const vercel = read('vercel.json');
  assert.ok(!vercel.includes('https://maps.google.com'), 'frame-src còn maps.google.com');
  assert.ok(vercel.includes('https://tile.openstreetmap.org'), 'img-src phải cho phép ô nền OpenStreetMap');
});

test('map: SlippyMap ghi nguồn OpenStreetMap và chỉ phóng bằng cuộn khi giữ Ctrl/⌘', () => {
  const src = read('src/components/SlippyMap.jsx');
  assert.match(src, /openstreetmap\.org\/copyright/);
  assert.match(src, /© OpenStreetMap contributors/);
  assert.match(src, /e\.ctrlKey \|\| e\.metaKey/);
  assert.match(src, /passive: false/);
  assert.match(src, /touchAction: 'none'/);
});
