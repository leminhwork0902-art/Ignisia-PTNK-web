// Gắn nhãn cho ô nhập: nhiều biểu mẫu trong website viết <label> đứng cạnh <input> mà không nối với nhau
// (không có htmlFor/id), nên trình đọc màn hình đọc ô nhập thành "ô trống". Hàm này nối nhãn đứng ngay trước
// với ô nhập bằng aria-labelledby. Chỉ nối khi chắc chắn (nhãn liền kề, trong cùng khối chỉ có 1 ô nhập).
// Không đổi giao diện, không đụng tới ô đã có nhãn.
let counter = 0;
let installed = false;

const CONTROLS = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea';

function alreadyNamed(el) {
  if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return true;
  if (el.closest('label')) return true;
  if (el.id) {
    try {
      if (document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return true;
    } catch {
      return true;
    }
  }
  return false;
}

function pickLabel(el) {
  const isLabel = (n) => n && n.tagName === 'LABEL' && !n.htmlFor && (n.textContent || '').trim();
  const prev = el.previousElementSibling;
  if (isLabel(prev)) return prev;
  const parent = el.parentElement;
  if (!parent) return null;
  const only = parent.querySelectorAll(CONTROLS).length === 1;
  if (only && isLabel(parent.firstElementChild)) return parent.firstElementChild;
  if (only && isLabel(parent.previousElementSibling)) return parent.previousElementSibling;
  return null;
}

export function labelControlsIn(root) {
  if (!root || !root.querySelectorAll) return;
  const list = root.matches && root.matches(CONTROLS) ? [root] : Array.from(root.querySelectorAll(CONTROLS));
  for (const el of list) {
    if (el.dataset.igLabeled === '1' || alreadyNamed(el)) continue;
    const label = pickLabel(el);
    if (!label) continue;
    if (!label.id) {
      counter += 1;
      label.id = `ig-lbl-${counter}`;
    }
    el.setAttribute('aria-labelledby', label.id);
    el.dataset.igLabeled = '1';
  }
}

export function installA11yForms() {
  if (installed || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  installed = true;
  let timer = 0;
  const pending = new Set();
  const flush = () => {
    timer = 0;
    pending.forEach((n) => {
      if (n.isConnected) labelControlsIn(n);
    });
    pending.clear();
  };
  const schedule = (n) => {
    pending.add(n);
    if (!timer) timer = window.setTimeout(flush, 120);
  };
  new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (n.nodeType === 1) schedule(n);
      });
    }
  }).observe(document.body, { childList: true, subtree: true });
  schedule(document.body);
}
