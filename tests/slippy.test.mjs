import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TILE, MIN_ZOOM, MAX_ZOOM, project, unproject, metersPerPixel, panBy, zoomAt, toScreen, visibleTiles, fitView, clusterMarkers, clampZoom, clampLat,
} from '../src/lib/slippy.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const HCMC = { lat: 10.768, lng: 106.682 };

test('project / unproject: đi qua rồi quay lại ra đúng tọa độ cũ', () => {
  for (const z of [3, 8, 12, 16.5, 18]) {
    const p = project(HCMC.lat, HCMC.lng, z);
    const back = unproject(p.x, p.y, z);
    near(back.lat, HCMC.lat, 1e-7);
    near(back.lng, HCMC.lng, 1e-7);
  }
  const o = project(0, 0, 0);
  near(o.x, TILE / 2);
  near(o.y, TILE / 2);
});

test('metersPerPixel: giảm một nửa khi zoom thêm 1, nhỏ hơn ở vĩ độ cao', () => {
  near(metersPerPixel(0, 0), 156543.03392, 0.01);
  near(metersPerPixel(HCMC.lat, 13) * 2, metersPerPixel(HCMC.lat, 12), 1e-6);
  assert.ok(metersPerPixel(60, 10) < metersPerPixel(0, 10));
  // ở TP.HCM, zoom 12: khoảng 37 m mỗi điểm ảnh
  near(metersPerPixel(HCMC.lat, 12), 37.5, 0.5);
});

test('clampZoom / clampLat chịu được giá trị lạ', () => {
  assert.equal(clampZoom(NaN), MIN_ZOOM);
  assert.equal(clampZoom(99), MAX_ZOOM);
  assert.equal(clampZoom(-4), MIN_ZOOM);
  assert.equal(clampZoom('12'), 12);
  assert.equal(clampLat(200), 85.05112878);
  assert.equal(clampLat(undefined), 0);
});

test('panBy: kéo sang phải thì tâm dịch sang tây, kéo xuống thì tâm dịch lên bắc', () => {
  const v = { ...HCMC, zoom: 12 };
  const a = panBy(v, 100, 0);
  assert.ok(a.lng < v.lng);
  near(a.lat, v.lat, 1e-9);
  const b = panBy(v, 0, 100);
  assert.ok(b.lat > v.lat);
  const back = panBy(panBy(v, 37, -21), -37, 21);
  near(back.lat, v.lat, 1e-9);
  near(back.lng, v.lng, 1e-9);
});

test('zoomAt: điểm dưới con trỏ đứng yên sau khi phóng', () => {
  const w = 900;
  const h = 600;
  const v = { ...HCMC, zoom: 12 };
  const px = 700;
  const py = 150;
  const before = toScreen(v, w, h, 10.78, 106.7);
  const vv = zoomAt(v, px, py, 14, w, h);
  assert.equal(vv.zoom, 14);
  // điểm địa lý nằm dưới con trỏ trước khi phóng
  const c = project(v.lat, v.lng, v.zoom);
  const geo = unproject(c.x + (px - w / 2), c.y + (py - h / 2), v.zoom);
  const after = toScreen(vv, w, h, geo.lat, geo.lng);
  near(after.x, px, 1e-6);
  near(after.y, py, 1e-6);
  assert.notEqual(before.x, undefined);
  assert.equal(zoomAt(v, 0, 0, 99, w, h).zoom, MAX_ZOOM);
});

test('toScreen: tâm bản đồ nằm đúng giữa khung', () => {
  const v = { ...HCMC, zoom: 13 };
  const s = toScreen(v, 800, 500, v.lat, v.lng);
  near(s.x, 400, 1e-6);
  near(s.y, 250, 1e-6);
});

test('visibleTiles: phủ kín khung, địa chỉ hợp lệ, không vượt ô y, bọc ô x', () => {
  const urlOf = (z, x, y) => `t/${z}/${x}/${y}`;
  const v = { ...HCMC, zoom: 12 };
  const tiles = visibleTiles(v, 900, 600, 12, urlOf);
  assert.ok(tiles.length >= 12 && tiles.length <= 30, String(tiles.length));
  for (const t of tiles) {
    const [, z, x, y] = t.src.split('/').map(Number);
    assert.equal(z, 12);
    assert.ok(x >= 0 && x < 4096 && y >= 0 && y < 4096);
    assert.ok(t.size >= TILE);
  }
  // mọi điểm của khung đều có ô phủ lên
  for (const [px, py] of [[0, 0], [899, 0], [0, 599], [899, 599], [450, 300]]) {
    assert.ok(tiles.some((t) => px >= t.left && px < t.left + t.size && py >= t.top && py < t.top + t.size), `${px},${py}`);
  }
  // sát cực: không sinh ô y âm hoặc quá lớn
  const polar = visibleTiles({ lat: 85, lng: 0, zoom: 3 }, 900, 600, 3, urlOf);
  for (const t of polar) {
    const y = Number(t.src.split('/')[3]);
    assert.ok(y >= 0 && y <= 7);
  }
  // sát kinh tuyến 180: x được bọc
  const edge = visibleTiles({ lat: 10, lng: 179.9, zoom: 5 }, 900, 400, 5, urlOf);
  for (const t of edge) {
    const x = Number(t.src.split('/')[2]);
    assert.ok(x >= 0 && x < 32);
  }
  // ô nền ở mức thấp hơn (làm nền khi ô mới chưa tải kịp)
  const parent = visibleTiles({ ...v, zoom: 12.5 }, 900, 600, 11, urlOf);
  assert.ok(parent.every((t) => t.size > TILE * 2));
});

test('fitView: tất cả điểm nằm trong khung sau khi fit', () => {
  const pts = [
    { lat: 10.7574, lng: 106.6626 },
    { lat: 10.87, lng: 106.803 },
    { lat: 10.78, lng: 106.7 },
    { lat: 10.55, lng: 106.4 },
  ];
  const w = 800;
  const h = 520;
  const v = fitView(pts, w, h, { pad: 50 });
  for (const p of pts) {
    const s = toScreen(v, w, h, p.lat, p.lng);
    assert.ok(s.x >= 49 && s.x <= w - 49 && s.y >= 49 && s.y <= h - 49, JSON.stringify(s));
  }
  const one = fitView([{ lat: 10.76, lng: 106.66 }], w, h, { maxZoom: 15 });
  assert.equal(one.zoom, 15);
  near(one.lat, 10.76);
  assert.equal(fitView([], w, h), null);
  assert.equal(fitView([{ lat: 'x', lng: null }], w, h), null);
  // cả nước: zoom thấp hơn nhiều so với một thành phố
  const vn = fitView([{ lat: 21.03, lng: 105.85 }, { lat: 9.18, lng: 105.15 }], w, h);
  assert.ok(vn.zoom < v.zoom);
});

test('clusterMarkers: gộp ghim gần nhau, giữ ghim đang chọn đứng riêng, bỏ ghim ngoài khung', () => {
  const v = { ...HCMC, zoom: 12 };
  const w = 900;
  const h = 600;
  const mk = (id, lat, lng) => ({ id, lat, lng });
  const markers = [
    mk('bidv', 10.7747, 106.7036),
    mk('somo', 10.7795, 106.7042), // cách BIDV khoảng 540 m
    mk('q5', 10.7574, 106.6626),
    mk('xa', 21.0, 105.8), // Hà Nội: ngoài khung
  ];
  const all = clusterMarkers(markers, v, w, h, { radius: 34 });
  assert.equal(all.length, 2, JSON.stringify(all.map((c) => c.id)));
  const merged = all.find((c) => !c.single);
  assert.deepEqual(merged.items.map((i) => i.id).sort(), ['bidv', 'somo']);
  assert.ok(merged.id.startsWith('cluster:'));
  const pinned = clusterMarkers(markers, v, w, h, { radius: 34, pinned: 'somo' });
  assert.equal(pinned.length, 3);
  assert.ok(pinned.some((c) => c.single && c.id === 'somo'));
  // zoom gần hơn thì tách ra
  const close = clusterMarkers(markers, { ...v, zoom: 15 }, w, h, { radius: 34 });
  assert.ok(close.every((c) => c.single));
  assert.deepEqual(clusterMarkers([], v, w, h), []);
  assert.deepEqual(clusterMarkers(null, v, w, h), []);
});
