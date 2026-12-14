// Toán học cho bản đồ nền ô vuông (Web Mercator, ô 256px) dùng ở SlippyMap.jsx.
// Viết riêng, không phụ thuộc thư viện bản đồ nào, để dễ kiểm thử bằng node --test.

export const TILE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 18;
const MAX_TILE_ZOOM = 19;
const MAX_LAT = 85.05112878;

export function clampLat(lat) {
  return Math.max(-MAX_LAT, Math.min(MAX_LAT, Number(lat) || 0));
}

export function clampZoom(z) {
  const n = Number(z);
  if (!Number.isFinite(n)) return MIN_ZOOM;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, n));
}

/** Kinh độ / vĩ độ sang tọa độ điểm ảnh trên "thế giới" ở mức zoom đã cho. */
export function project(lat, lng, zoom) {
  const size = TILE * 2 ** zoom;
  const x = ((Number(lng) + 180) / 360) * size;
  const sin = Math.sin((clampLat(lat) * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size;
  return { x, y };
}

export function unproject(x, y, zoom) {
  const size = TILE * 2 ** zoom;
  const lng = (x / size) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / size;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat: clampLat(lat), lng };
}

/** Số mét thật trên mỗi điểm ảnh ở vĩ độ và mức zoom đã cho. */
export function metersPerPixel(lat, zoom) {
  return (156543.03392 * Math.cos((clampLat(lat) * Math.PI) / 180)) / 2 ** zoom;
}

/** Dịch tâm bản đồ khi người dùng kéo dx, dy điểm ảnh. */
export function panBy(view, dx, dy) {
  const c = project(view.lat, view.lng, view.zoom);
  const next = unproject(c.x - dx, c.y - dy, view.zoom);
  return { ...view, lat: next.lat, lng: next.lng };
}

/** Đổi mức zoom nhưng giữ nguyên điểm địa lý đang nằm dưới (px, py) trong khung rộng w, cao h. */
export function zoomAt(view, px, py, nextZoom, w, h) {
  const z = clampZoom(nextZoom);
  const c = project(view.lat, view.lng, view.zoom);
  const geo = unproject(c.x + (px - w / 2), c.y + (py - h / 2), view.zoom);
  const g = project(geo.lat, geo.lng, z);
  const center = unproject(g.x - (px - w / 2), g.y - (py - h / 2), z);
  return { lat: center.lat, lng: center.lng, zoom: z };
}

/** Điểm (lat, lng) nằm ở đâu trên màn hình (điểm ảnh tính từ góc trên trái của khung). */
export function toScreen(view, w, h, lat, lng) {
  const c = project(view.lat, view.lng, view.zoom);
  const p = project(lat, lng, view.zoom);
  return { x: p.x - c.x + w / 2, y: p.y - c.y + h / 2 };
}

/** Danh sách ô nền cần vẽ cho khung w x h ở mức ô `tileZoom`. Trả về vị trí trên màn hình và địa chỉ ảnh. */
export function visibleTiles(view, w, h, tileZoom, urlOf) {
  const zl = Math.max(0, Math.min(MAX_TILE_ZOOM, Math.round(tileZoom)));
  const scale = 2 ** (view.zoom - zl);
  const ts = TILE * scale;
  const c = project(view.lat, view.lng, view.zoom);
  const left = c.x - w / 2;
  const top = c.y - h / 2;
  const n = 2 ** zl;
  const tx0 = Math.floor(left / ts);
  const tx1 = Math.floor((left + w) / ts);
  const ty0 = Math.max(0, Math.floor(top / ts));
  const ty1 = Math.min(n - 1, Math.floor((top + h) / ts));
  const out = [];
  for (let ty = ty0; ty <= ty1; ty += 1) {
    for (let tx = tx0; tx <= tx1; tx += 1) {
      const wx = ((tx % n) + n) % n;
      out.push({
        key: `${zl}/${tx}/${ty}`,
        src: urlOf(zl, wx, ty),
        left: Math.floor(tx * ts - left),
        top: Math.floor(ty * ts - top),
        size: Math.ceil(ts) + 1,
      });
    }
  }
  return out;
}

/** Chọn tâm và zoom sao cho tất cả các điểm đều nằm trong khung (chừa lề pad điểm ảnh). */
export function fitView(points, w, h, { pad = 56, maxZoom = 16, minZoom = MIN_ZOOM } = {}) {
  const pts = (points || []).filter((p) => Number.isFinite(Number(p?.lat)) && Number.isFinite(Number(p?.lng)));
  if (!pts.length) return null;
  const lats = pts.map((p) => Number(p.lat));
  const lngs = pts.map((p) => Number(p.lng));
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const cLat = (minLat + maxLat) / 2;
  const cLng = (minLng + maxLng) / 2;
  const availW = Math.max(40, w - pad * 2);
  const availH = Math.max(40, h - pad * 2);
  let zoom = Math.min(maxZoom, MAX_ZOOM);
  for (; zoom > minZoom; zoom -= 0.5) {
    const a = project(maxLat, minLng, zoom);
    const b = project(minLat, maxLng, zoom);
    if (Math.abs(b.x - a.x) <= availW && Math.abs(b.y - a.y) <= availH) break;
  }
  const a = project(maxLat, minLng, zoom);
  const b = project(minLat, maxLng, zoom);
  const mid = unproject((a.x + b.x) / 2, (a.y + b.y) / 2, zoom);
  return { lat: pts.length === 1 ? cLat : mid.lat, lng: pts.length === 1 ? cLng : mid.lng, zoom: clampZoom(zoom) };
}

/**
 * Gộp các ghim nằm gần nhau trên màn hình thành một chấm có số đếm.
 * `pinned` (id) luôn đứng riêng để ghim đang chọn không biến mất vào cụm.
 */
export function clusterMarkers(markers, view, w, h, { radius = 34, pinned = '', margin = 80 } = {}) {
  const items = [];
  for (const m of markers || []) {
    const s = toScreen(view, w, h, m.lat, m.lng);
    if (s.x < -margin || s.y < -margin || s.x > w + margin || s.y > h + margin) continue;
    items.push({ m, x: s.x, y: s.y });
  }
  const clusters = [];
  const sorted = [...items].sort((a, b) => (a.m.id === pinned ? -1 : b.m.id === pinned ? 1 : 0));
  for (const it of sorted) {
    let host = null;
    if (it.m.id !== pinned) {
      for (const c of clusters) {
        if (c.pinned) continue;
        if (Math.hypot(c.x - it.x, c.y - it.y) <= radius) {
          host = c;
          break;
        }
      }
    }
    if (host) {
      host.items.push(it.m);
      const k = host.items.length;
      host.x = (host.x * (k - 1) + it.x) / k;
      host.y = (host.y * (k - 1) + it.y) / k;
    } else {
      clusters.push({ x: it.x, y: it.y, items: [it.m], pinned: it.m.id === pinned });
    }
  }
  return clusters.map((c) => ({
    id: c.items.length === 1 ? c.items[0].id : `cluster:${c.items.map((i) => i.id).sort().join('|')}`,
    x: c.x,
    y: c.y,
    items: c.items,
    single: c.items.length === 1,
  }));
}

/** Khoảng cách theo mét giữa hai điểm (công thức haversine). */
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371008.8;
  const rad = (d) => (Number(d) * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Bốn góc của hình vuông bao quanh vòng tròn bán kính `meters` quanh (lat, lng), để dùng với fitView. */
export function circleBounds(lat, lng, meters) {
  const dLat = meters / 111320;
  const dLng = meters / (111320 * Math.cos((clampLat(lat) * Math.PI) / 180));
  return [
    { lat: lat + dLat, lng: lng - dLng },
    { lat: lat + dLat, lng: lng + dLng },
    { lat: lat - dLat, lng: lng - dLng },
    { lat: lat - dLat, lng: lng + dLng },
  ];
}
