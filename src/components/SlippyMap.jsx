import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useTr } from '../lib/tr';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  clusterMarkers,
  fitView,
  metersPerPixel,
  panBy,
  project,
  toScreen,
  unproject,
  visibleTiles,
  zoomAt,
} from '../lib/slippy';

// Bản đồ nền ô vuông của OpenStreetMap, tự vẽ bằng React: kéo để di chuyển, Ctrl/⌘ + cuộn hoặc hai ngón để phóng,
// ghim ở đúng tọa độ nên không bao giờ lệch khi kéo hay phóng. Không dùng khung nhúng của bên thứ ba.
// Đổi nhà cung cấp ô nền (khi lượng truy cập lớn) bằng biến VITE_MAP_TILE_URL, ví dụ https://tiles.example.com/{z}/{x}/{y}.png
// rồi thêm tên miền đó vào img-src trong vercel.json.
// Chỉ được viết đúng dạng import.meta.env.VITE_TEN_BIEN: Vite thay từng biến theo tên. Nếu đọc import.meta.env trần
// (ví dụ `import.meta.env && ...`), Vite đóng gói TOÀN BỘ biến VITE_* vào mã gửi cho khách. tests/security.test.mjs chặn lỗi này.
const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const tileUrlOf = (z, x, y) => TILE_URL.replace('{z}', z).replace('{x}', x).replace('{y}', y);

const NICE_METERS = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];

function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const easeOut = (t) => 1 - (1 - t) ** 3;

/** Hình ghim theo nhóm: vuông / tròn / nhà, để người không phân biệt được màu vẫn đọc được bản đồ. */
export function ShapeGlyph({ shape, fill, stroke = '#ffffff', selected = false, size: fixedSize }) {
  const size = fixedSize || (selected ? 34 : 26);
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="block drop-shadow-[0_1px_2px_rgba(15,23,42,0.45)]">
      {shape === 'square' && <rect x="4" y="4" width="20" height="20" rx="4" fill={fill} stroke={stroke} strokeWidth="2.5" />}
      {shape === 'house' && (
        <path d="M14 3 L25.5 13.2 L21.5 13.2 L21.5 24 L6.5 24 L6.5 13.2 L2.5 13.2 Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      )}
      {shape !== 'square' && shape !== 'house' && <circle cx="14" cy="14" r="10.5" fill={fill} stroke={stroke} strokeWidth="2.5" />}
      {selected && <circle cx="14" cy="14" r="3.2" fill="#fff" />}
    </svg>
  );
}

/**
 * markers: [{ id, lat, lng, group, label }]
 * shapes:  { [group]: { shape: 'square'|'circle'|'house', fill, fillSelected } }
 * camera:  { id, mode: 'fit' | 'focus' | 'reveal', points?, lat?, lng?, zoom?, maxZoom?, pad? }  (đổi `id` thì máy ảnh chạy lại)
 * radius:  { lat, lng, meters, label }  vòng nét đứt khu vực hoạt động
 * labels:  [{ id, lat, lng, text, minZoom, maxZoom }]  nhãn cố định (ví dụ quần đảo)
 */
export default function SlippyMap({
  markers = [],
  selectedId = '',
  onSelect,
  shapes = {},
  camera = null,
  radius = null,
  labels = [],
  ariaLabel = '',
  className = '',
  initialView = { lat: 10.768, lng: 106.682, zoom: 11 },
}) {
  const tr = useTr();
  const rootRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setViewState] = useState(initialView);
  const viewRef = useRef(initialView);
  const sizeRef = useRef(size);
  const animRef = useRef(0);
  const targetRef = useRef(null);
  const appliedCamera = useRef(null);
  const pointers = useRef(new Map());
  const gesture = useRef({ moved: false, sx: 0, sy: 0, pinch: 0, captured: false, suppressUntil: 0 });
  const [hint, setHint] = useState(false);
  const hintTimer = useRef(0);
  const tileStats = useRef({ ok: 0, err: 0 });
  const [tileFail, setTileFail] = useState(false);

  const setView = useCallback((v) => {
    viewRef.current = v;
    setViewState(v);
  }, []);

  const stopAnim = useCallback(() => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = 0;
    }
    targetRef.current = null;
  }, []);

  const animateTo = useCallback(
    (target, ms = 420) => {
      stopAnim();
      const from = viewRef.current;
      targetRef.current = { lat: target.lat, lng: target.lng, zoom: clampZoom(target.zoom) };
      if (!ms || prefersReducedMotion()) {
        targetRef.current = null;
        setView({ lat: target.lat, lng: target.lng, zoom: clampZoom(target.zoom) });
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        const e = easeOut(k);
        setView({
          lat: from.lat + (target.lat - from.lat) * e,
          lng: from.lng + (target.lng - from.lng) * e,
          zoom: clampZoom(from.zoom + (target.zoom - from.zoom) * e),
        });
        animRef.current = k < 1 ? requestAnimationFrame(step) : 0;
        if (k >= 1) targetRef.current = null;
      };
      animRef.current = requestAnimationFrame(step);
    },
    [setView, stopAnim]
  );

  // Đo khung bản đồ
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const next = { w: Math.round(r.width), h: Math.round(r.height) };
      if (next.w !== sizeRef.current.w || next.h !== sizeRef.current.h) {
        sizeRef.current = next;
        setSize(next);
      }
    };
    measure();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
      stopAnim();
      window.clearTimeout(hintTimer.current);
    };
  }, [stopAnim]);

  // Máy ảnh do cha điều khiển
  useEffect(() => {
    if (!camera || !size.w || !size.h) return;
    if (appliedCamera.current === camera.id) return;
    const first = appliedCamera.current === null;
    let target = null;
    if (camera.mode === 'fit') {
      target = fitView(camera.points, size.w, size.h, { pad: camera.pad ?? 56, maxZoom: camera.maxZoom ?? 16 });
    } else if (camera.mode === 'focus') {
      target = { lat: camera.lat, lng: camera.lng, zoom: camera.zoom ?? 16 };
    } else if (camera.mode === 'reveal') {
      const v = viewRef.current;
      const s = toScreen(v, size.w, size.h, camera.lat, camera.lng);
      const m = 70;
      const inside = s.x > m && s.x < size.w - m && s.y > m && s.y < size.h - m;
      target = inside ? null : { lat: camera.lat, lng: camera.lng, zoom: Math.max(v.zoom, camera.minZoom ?? 12) };
    }
    appliedCamera.current = camera.id;
    if (target && Number.isFinite(target.lat) && Number.isFinite(target.lng)) animateTo(target, first ? 0 : 420);
  }, [camera, size.w, size.h, animateTo]);

  const showHint = useCallback(() => {
    setHint(true);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(false), 1600);
  }, []);

  // Cuộn chuột: chỉ phóng khi giữ Ctrl/⌘ để không làm kẹt cuộn trang
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey)) {
        showHint();
        return;
      }
      e.preventDefault();
      stopAnim();
      const r = el.getBoundingClientRect();
      const dz = -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 100) * 0.006;
      const v = viewRef.current;
      setView(zoomAt(v, e.clientX - r.left, e.clientY - r.top, v.zoom + dz, sizeRef.current.w, sizeRef.current.h));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setView, stopAnim, showHint]);

  const localPoint = (e) => {
    const r = rootRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e) => {
    if (e.target.closest && e.target.closest('[data-map-ui]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopAnim();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 1) {
      g.moved = false;
      g.captured = false;
      g.sx = e.clientX;
      g.sy = e.clientY;
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      g.moved = true;
    }
  };

  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const g = gesture.current;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    const { w, h } = sizeRef.current;
    if (pointers.current.size === 1) {
      if (!g.moved && Math.hypot(cur.x - g.sx, cur.y - g.sy) < 5) return;
      g.moved = true;
      if (!g.captured) {
        g.captured = true;
        try {
          rootRef.current.setPointerCapture(e.pointerId);
        } catch {
          /* không sao: vẫn kéo được trong khung */
        }
      }
      setView(panBy(viewRef.current, cur.x - prev.x, cur.y - prev.y));
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = rootRef.current.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - r.left;
      const my = (a.y + b.y) / 2 - r.top;
      if (g.pinch > 0 && dist > 0) {
        const v = viewRef.current;
        setView(zoomAt(v, mx, my, v.zoom + Math.log2(dist / g.pinch), w, h));
      }
      g.pinch = dist;
    }
  };

  const onPointerEnd = (e) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) g.pinch = 0;
    if (pointers.current.size === 0) {
      if (g.moved) g.suppressUntil = performance.now() + 250;
      g.moved = false;
      g.captured = false;
    }
    try {
      rootRef.current.releasePointerCapture(e.pointerId);
    } catch {
      /* đã nhả */
    }
  };

  const zoomBy = useCallback(
    (delta, px, py) => {
      // Bấm liên tiếp: tính từ đích của lần phóng đang chạy, không phải từ khung hình giữa chừng.
      const v = targetRef.current || viewRef.current;
      stopAnim();
      const { w, h } = sizeRef.current;
      animateTo(zoomAt(v, px ?? w / 2, py ?? h / 2, Math.round(v.zoom * 2) / 2 + delta, w, h), 220);
    },
    [animateTo, stopAnim]
  );

  const onDoubleClick = (e) => {
    if (e.target.closest && e.target.closest('[data-map-ui], [data-map-marker]')) return;
    const p = localPoint(e);
    zoomBy(1, p.x, p.y);
  };

  const onKeyDown = (e) => {
    if (e.target !== rootRef.current) return;
    const step = 90;
    const v = viewRef.current;
    let handled = true;
    if (e.key === 'ArrowLeft') setView(panBy(v, step, 0));
    else if (e.key === 'ArrowRight') setView(panBy(v, -step, 0));
    else if (e.key === 'ArrowUp') setView(panBy(v, 0, step));
    else if (e.key === 'ArrowDown') setView(panBy(v, 0, -step));
    else if (e.key === '+' || e.key === '=') zoomBy(1);
    else if (e.key === '-' || e.key === '_') zoomBy(-1);
    else handled = false;
    if (handled) {
      e.preventDefault();
      stopAnim();
    }
  };

  const { w, h } = size;
  const ready = w > 0 && h > 0;
  const tileZoom = Math.max(0, Math.min(19, Math.round(view.zoom)));

  const tiles = useMemo(() => {
    if (!ready) return [];
    const main = visibleTiles(view, w, h, tileZoom, tileUrlOf);
    const under = tileZoom >= 5 ? visibleTiles(view, w, h, tileZoom - 2, tileUrlOf) : [];
    return [...under.map((t) => ({ ...t, key: `u-${t.key}` })), ...main];
  }, [view, w, h, tileZoom, ready]);

  const clusters = useMemo(() => {
    if (!ready) return [];
    return clusterMarkers(markers, view, w, h, { radius: view.zoom >= 17.5 ? -1 : 30 });
  }, [markers, view, w, h, ready]);

  const onTileLoad = () => {
    tileStats.current.ok += 1;
    if (tileFail) setTileFail(false);
  };
  const onTileError = (e) => {
    e.currentTarget.style.visibility = 'hidden';
    tileStats.current.err += 1;
    if (tileStats.current.ok === 0 && tileStats.current.err >= 4) setTileFail(true);
  };

  const zoomToCluster = (items) => {
    const v = viewRef.current;
    const t = fitView(items, w, h, { pad: 90, maxZoom: Math.min(MAX_ZOOM, v.zoom + 5) });
    if (t) animateTo({ ...t, zoom: Math.max(t.zoom, Math.min(MAX_ZOOM, v.zoom + 1)) }, 320);
  };

  // Vòng khu vực hoạt động
  const circle = useMemo(() => {
    if (!ready || !radius) return null;
    const px = radius.meters / metersPerPixel(radius.lat, view.zoom);
    if (px < 28 || px > Math.max(w, h) * 2.2) return null;
    const c = toScreen(view, w, h, radius.lat, radius.lng);
    return { x: c.x, y: c.y, r: px };
  }, [radius, view, w, h, ready]);

  // Thanh tỉ lệ
  const scale = useMemo(() => {
    const mpp = metersPerPixel(view.lat, view.zoom);
    let pick = NICE_METERS[0];
    for (const m of NICE_METERS) if (m / mpp <= 110) pick = m;
    return { px: Math.max(24, Math.round(pick / mpp)), text: pick >= 1000 ? `${pick / 1000} km` : `${pick} m` };
  }, [view.lat, view.zoom]);

  const ordered = useMemo(() => [...clusters].sort((a, b) => a.y - b.y), [clusters]);
  const canZoomIn = view.zoom < MAX_ZOOM - 0.01;
  const canZoomOut = view.zoom > MIN_ZOOM + 0.01;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={ariaLabel || tr('Bản đồ các điểm thiện nguyện', 'Map of charity sites', '公益地点地图')}
      aria-roledescription={tr('bản đồ', 'map', '地图')}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
      data-testid="slippy-map"
      data-zoom={view.zoom.toFixed(2)}
      data-lat={view.lat.toFixed(5)}
      data-lng={view.lng.toFixed(5)}
      data-tiles={tiles.length}
      className={`relative overflow-hidden bg-[#e9e5dc] select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${className}`}
      style={{ touchAction: 'none', cursor: 'grab' }}
    >
      {ready && (
        <div className="absolute inset-0" aria-hidden="true">
          {tiles.map((t) => (
            <img
              key={t.key}
              src={t.src}
              alt=""
              draggable={false}
              decoding="async"
              onLoad={onTileLoad}
              onError={onTileError}
              className="pointer-events-none absolute max-w-none select-none"
              style={{ left: t.left, top: t.top, width: t.size, height: t.size }}
            />
          ))}
        </div>
      )}

      {circle && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <div
            className="absolute rounded-full border-2 border-dashed border-orange-700/60 bg-orange-500/10"
            style={{ left: circle.x - circle.r, top: circle.y - circle.r, width: circle.r * 2, height: circle.r * 2 }}
          />
          {radius?.label && (
            <span
              className="absolute -translate-x-1/2 rounded-full border border-orange-200 bg-white/95 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-orange-900"
              style={{ left: Math.min(Math.max(circle.x, 120), w - 120), top: Math.min(Math.max(circle.y - circle.r + 8, 8), h - 32) }}
            >
              {radius.label}
            </span>
          )}
        </div>
      )}

      {ready &&
        labels.map((l) => {
          if (l.minZoom != null && view.zoom < l.minZoom) return null;
          if (l.maxZoom != null && view.zoom > l.maxZoom) return null;
          const s = toScreen(view, w, h, l.lat, l.lng);
          if (s.x < -40 || s.y < -20 || s.x > w + 40 || s.y > h + 20) return null;
          return (
            <span
              key={l.id}
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-300 bg-white/90 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-slate-700"
              style={{ left: s.x, top: s.y }}
            >
              {l.text}
            </span>
          );
        })}

      <div className="absolute inset-0 z-20">
        {ordered.map((c) => {
          if (!c.single) {
            const count = c.items.length;
            const hasSelected = c.items.some((i) => i.id === selectedId);
            return (
              <button
                key={c.id}
                type="button"
                data-map-marker=""
                data-testid="map-cluster"
                data-count={count}
                data-has-selected={hasSelected ? 'true' : 'false'}
                onClick={() => {
                  if (performance.now() < gesture.current.suppressUntil) return;
                  zoomToCluster(c.items);
                }}
                aria-label={tr(`${count} địa điểm gần nhau, bấm để phóng vào`, `${count} nearby places, press to zoom in`, `${count} 个相邻地点，点击放大`)}
                className={`absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-slate-900 text-xs font-bold text-white shadow-md ${hasSelected ? 'ring-2 ring-orange-600 ring-offset-1' : ''} transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transform-none motion-reduce:transition-none`}
                style={{ left: c.x, top: c.y }}
              >
                {count}
              </button>
            );
          }
          const m = c.items[0];
          const sel = m.id === selectedId;
          const st = shapes[m.group] || shapes.default || { shape: 'circle', fill: '#1d4ed8', fillSelected: '#1e3a8a' };
          const showLabel = sel || view.zoom >= 14.5;
          return (
            <button
              key={m.id}
              type="button"
              data-map-marker=""
              data-testid="map-marker"
              data-id={m.id}
              data-group={m.group}
              data-selected={sel ? 'true' : 'false'}
              aria-label={m.label}
              aria-pressed={sel}
              onClick={() => {
                if (performance.now() < gesture.current.suppressUntil) return;
                onSelect?.(m.id);
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${sel ? 'z-30' : 'z-20 hover:z-30'}`}
              style={{ left: c.x, top: c.y }}
            >
              <ShapeGlyph shape={st.shape} fill={sel ? st.fillSelected || st.fill : st.fill} stroke="#ffffff" selected={sel} />
              {showLabel && (
                <span
                  className={`pointer-events-none absolute top-full left-1/2 mt-0.5 max-w-[190px] -translate-x-1/2 truncate rounded-md border px-1.5 py-0.5 text-[11px] leading-tight font-bold ${
                    sel ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white/95 text-slate-900'
                  }`}
                >
                  {m.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Điều khiển */}
      <div data-map-ui="" className="absolute top-3 right-3 z-30 flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white">
        <button
          type="button"
          data-testid="map-zoom-in"
          onClick={() => zoomBy(1)}
          disabled={!canZoomIn}
          aria-label={tr('Phóng to', 'Zoom in', '放大')}
          className="flex h-11 w-11 items-center justify-center text-slate-800 transition hover:bg-slate-100 disabled:text-slate-300"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="map-zoom-out"
          onClick={() => zoomBy(-1)}
          disabled={!canZoomOut}
          aria-label={tr('Thu nhỏ', 'Zoom out', '缩小')}
          className="flex h-11 w-11 items-center justify-center border-t border-slate-200 text-slate-800 transition hover:bg-slate-100 disabled:text-slate-300"
        >
          <Minus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {hint && (
        <div className="pointer-events-none absolute inset-x-0 top-4 z-40 flex justify-center px-14" role="status">
          <span className="rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-white">
            {tr('Giữ Ctrl (⌘ trên Mac) và cuộn để phóng bản đồ', 'Hold Ctrl (⌘ on Mac) and scroll to zoom the map', '按住 Ctrl（Mac 为 ⌘）并滚动以缩放地图')}
          </span>
        </div>
      )}

      {tileFail && (
        <div className="absolute inset-x-3 bottom-10 z-30 flex justify-center" role="status">
          <span className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            {tr(
              'Chưa tải được nền bản đồ. Bạn kiểm tra kết nối mạng nhé. Các ghim và danh sách bên cạnh vẫn dùng bình thường.',
              'The base map could not load. Please check your connection. The pins and the list still work.',
              '底图暂时无法加载，请检查网络。坐标点和列表仍可正常使用。'
            )}
          </span>
        </div>
      )}

      <div data-map-ui="" className="pointer-events-none absolute bottom-5 left-0 z-30 flex items-end gap-2 px-2 pb-1">
        <div className="flex flex-col items-start" aria-hidden="true">
          <span className="text-[10px] leading-none font-bold text-slate-700">{scale.text}</span>
          <span className="mt-0.5 block h-1.5 border-x-2 border-b-2 border-slate-700" style={{ width: scale.px }} />
        </div>
      </div>
      <a
        data-map-ui=""
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-0 left-0 z-30 rounded-tr-md bg-white/90 px-1.5 py-0.5 text-[10px] text-slate-700 hover:text-brand"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
