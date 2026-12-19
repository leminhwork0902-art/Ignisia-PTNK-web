/*
 * "Gần tôi" trên bản đồ: tính khoảng cách đường chim bay ngay trên trình duyệt. Vị trí của người xem không được lưu và không gửi đi đâu.
 */
const rad = (d) => (d * Math.PI) / 180;
const ok = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

export function distanceKm(a, b) {
  if (!ok(a) || !ok(b)) return null;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Gần nhất trước; điểm không có tọa độ xuống cuối. Chưa có vị trí thì giữ nguyên thứ tự. */
export function sortByDistance(items, me) {
  if (!ok(me)) return items;
  return items
    .map((item, i) => ({ item, i, d: distanceKm(me, item) ?? Infinity }))
    .sort((a, b) => (a.d === b.d ? a.i - b.i : a.d - b.d))
    .map((x) => x.item);
}

export function formatKm(km, lang = 'vi') {
  if (km === null || !Number.isFinite(km)) return '';
  const loc = lang === 'vi' ? 'vi-VN' : 'en-US';
  return `${km.toLocaleString(loc, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}
