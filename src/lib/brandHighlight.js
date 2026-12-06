// Tô màu thương hiệu ở MỌI nơi trên trang mà không đụng vào DOM của React:
//   - chữ "PTNK" xanh đậm (nền sáng) hoặc xanh nhạt hơn (nền tối, để vẫn đọc được);
//   - chữ "Ignisia" đứng ngay trước PTNK (Ignisia PTNK, IGNISIA PTNK, Ignisia.ptnk) màu cam.
// Dùng CSS Custom Highlight API: ::highlight(...) { color: ... } (xem index.css).
// Trình duyệt chưa hỗ trợ thì bỏ qua êm, tên thương hiệu trên thanh trên cùng vẫn có màu riêng.
const NAME_LIGHT = 'ignisia-ptnk';
const NAME_DARK = 'ignisia-ptnk-dark';
const NAME_ORANGE = 'ignisia-orange';
// Nhóm 1 = "Ignisia" (nếu có), nhóm 2 = dấu chấm/khoảng trắng nối, nhóm 3 = "PTNK".
// "ptnk" viết thường đứng lẻ (email, tên miền như ptnk.edu.vn) KHÔNG bị tô.
const RE = /(?:(\bIGNISIA)([.\s]{1,2}))?(\bPTNK\b)/gi;

// Đọc màu bất kỳ mà trình duyệt trả về (rgb, oklch, lab, color(...)): rgb() đọc thẳng, kiểu khác nhờ canvas 1x1 quy đổi.
let colorCtx = null;
const colorCache = new Map();
function parseColor(value) {
  const v = String(value || '').trim();
  if (!v) return null;
  if (colorCache.has(v)) return colorCache.get(v);
  let out = null;
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    out = { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  } else {
    try {
      if (!colorCtx) {
        const cv = document.createElement('canvas');
        cv.width = 1;
        cv.height = 1;
        colorCtx = cv.getContext('2d', { willReadFrequently: true });
      }
      if (colorCtx) {
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillStyle = '#010203';
        colorCtx.fillStyle = v;
        if (colorCtx.fillStyle !== '#010203') {
          colorCtx.fillRect(0, 0, 1, 1);
          const d = colorCtx.getImageData(0, 0, 1, 1).data;
          out = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
        }
      }
    } catch (e) {
      out = null;
    }
  }
  if (colorCache.size > 400) colorCache.clear();
  colorCache.set(v, out);
  return out;
}

// Độ sáng của nền thực tế phía sau phần tử (đi ngược lên cha tới khi gặp nền đặc). Không thấy nền thì coi như nền trắng.
function backgroundLuminance(el, cache) {
  let node = el;
  const path = [];
  let lum = 1;
  while (node && node.nodeType === 1) {
    if (cache.has(node)) {
      lum = cache.get(node);
      break;
    }
    path.push(node);
    const c = parseColor(window.getComputedStyle(node).backgroundColor);
    if (c && c.a >= 0.6) {
      lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
      break;
    }
    node = node.parentElement;
  }
  path.forEach((n) => cache.set(n, lum));
  return lum;
}

// Trả về 'skip' (giữ nguyên màu: chữ trắng / rất sáng thường nằm trên nền cam hoặc ảnh),
// 'dark' (chữ trên nền tối như chân trang: dùng xanh nhạt) hoặc 'light' (nền sáng: xanh đậm).
function classify(el, cache, bgCache) {
  if (cache.has(el)) return cache.get(el);
  let mode = 'light';
  if (!el || el.closest('script,style,textarea,input,select,[data-no-brand]')) mode = 'skip';
  else {
    const cs = window.getComputedStyle(el);
    const c = parseColor(cs.color);
    const clipped = (cs.webkitBackgroundClip || cs.backgroundClip) === 'text';
    if (clipped || !c || c.a < 0.5) mode = 'skip';
    else {
      const lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
      if (lum > 0.78) mode = 'skip';
      else if (backgroundLuminance(el, bgCache) < 0.45) mode = 'dark';
    }
  }
  cache.set(el, mode);
  return mode;
}

export function startBrandHighlight(root) {
  if (
    typeof window === 'undefined' ||
    !root ||
    !window.CSS?.highlights ||
    typeof window.Highlight === 'undefined'
  ) {
    return () => {};
  }
  const light = new window.Highlight();
  const dark = new window.Highlight();
  const orange = new window.Highlight();
  window.CSS.highlights.set(NAME_LIGHT, light);
  window.CSS.highlights.set(NAME_DARK, dark);
  window.CSS.highlights.set(NAME_ORANGE, orange);
  let timer = null;
  let idle = null;

  const scan = () => {
    timer = null;
    idle = null;
    light.clear();
    dark.clear();
    orange.clear();
    const cache = new Map();
    const bgCache = new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && /ptnk/i.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    let node = walker.nextNode();
    while (node) {
      const mode = classify(node.parentElement, cache, bgCache);
      if (mode !== 'skip') {
        const blue = mode === 'dark' ? dark : light;
        RE.lastIndex = 0;
        let m = RE.exec(node.nodeValue);
        while (m) {
          const brand = m[1] || '';
          // "ptnk" viết thường đứng lẻ (email, tên miền) giữ nguyên; chỉ PTNK in hoa hoặc đi sau Ignisia mới tô.
          if (brand || m[3] === 'PTNK') {
            const ptnkStart = m.index + brand.length + (m[2] ? m[2].length : 0);
            const ptnkRange = new Range();
            ptnkRange.setStart(node, ptnkStart);
            ptnkRange.setEnd(node, ptnkStart + 4);
            blue.add(ptnkRange);
            if (brand) {
              const nameRange = new Range();
              nameRange.setStart(node, m.index);
              nameRange.setEnd(node, m.index + brand.length);
              orange.add(nameRange);
            }
          }
          m = RE.exec(node.nodeValue);
        }
      }
      node = walker.nextNode();
    }
  };

  const schedule = () => {
    if (timer) return;
    timer = setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(scan, { timeout: 600 });
      else scan();
    }, 120);
  };

  const observer = new MutationObserver(schedule);
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  schedule();

  return () => {
    observer.disconnect();
    if (timer) clearTimeout(timer);
    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
    light.clear();
    dark.clear();
    orange.clear();
    window.CSS.highlights.delete(NAME_LIGHT);
    window.CSS.highlights.delete(NAME_DARK);
    window.CSS.highlights.delete(NAME_ORANGE);
  };
}
