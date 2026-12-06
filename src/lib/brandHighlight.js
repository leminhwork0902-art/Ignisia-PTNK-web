// Tô xanh đậm chữ "PTNK" ở MỌI nơi trên trang mà không đụng vào DOM của React.
// Dùng CSS Custom Highlight API: ::highlight(ignisia-ptnk) { color: ... } (index.css).
// Trình duyệt chưa hỗ trợ thì bỏ qua êm, tên thương hiệu trên thanh trên cùng vẫn có màu riêng.
const NAME = 'ignisia-ptnk';
const RE = /\bPTNK\b/g;

function parseRgb(value) {
  const m = String(value || '').match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}

// Chữ trắng / rất sáng thường nằm trên nền cam hoặc nền tối, nên giữ nguyên để không bị chìm.
function shouldSkip(el, cache) {
  if (cache.has(el)) return cache.get(el);
  let skip = false;
  if (!el || el.closest('script,style,textarea,input,select,[data-no-brand]')) skip = true;
  else {
    const cs = window.getComputedStyle(el);
    const c = parseRgb(cs.color);
    const clipped = (cs.webkitBackgroundClip || cs.backgroundClip) === 'text';
    if (clipped || !c || c.a < 0.5) skip = true;
    else {
      const lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
      if (lum > 0.78) skip = true;
    }
  }
  cache.set(el, skip);
  return skip;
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
  const highlight = new window.Highlight();
  window.CSS.highlights.set(NAME, highlight);
  let timer = null;
  let idle = null;

  const scan = () => {
    timer = null;
    idle = null;
    highlight.clear();
    const cache = new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.indexOf('PTNK') !== -1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    let node = walker.nextNode();
    while (node) {
      if (!shouldSkip(node.parentElement, cache)) {
        RE.lastIndex = 0;
        let m = RE.exec(node.nodeValue);
        while (m) {
          const range = new Range();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + 4);
          highlight.add(range);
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
    highlight.clear();
    window.CSS.highlights.delete(NAME);
  };
}
