/*
 * Lõi thuần (không phụ thuộc React hay Supabase) của "nội dung động".
 *
 * Nội dung gốc nằm trong mã nguồn (src/data/*.js). Ban Điều hành / Ban Dev sửa trên web thì bản sửa được lưu ở bảng
 * site_content (khóa dạng 'intro.lead'). Khi hiển thị: có bản sửa HỢP LỆ thì dùng bản sửa, không thì dùng bản gốc,
 * nên web không bao giờ trống hay vỡ dù bảng chưa tạo, bị lỗi mạng, hoặc ai đó lưu nhầm một giá trị sai kiểu.
 */

export const LANGS = ['vi', 'en', 'zh'];

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Giá trị dạng {vi, en, zh}: object chỉ chứa các khóa ngôn ngữ, mỗi khóa là chuỗi. */
export function isTriple(v) {
  if (!isPlain(v)) return false;
  const keys = Object.keys(v);
  if (!keys.length) return false;
  return keys.every((k) => LANGS.includes(k) && typeof v[k] === 'string') && typeof v.vi === 'string';
}

/** Chọn chữ theo ngôn ngữ; thiếu thì lùi về EN rồi VI (giống useTr). */
export function pickText(v, lang = 'vi') {
  if (typeof v === 'string') return v;
  if (!isPlain(v)) return '';
  if (lang === 'zh') return v.zh || v.en || v.vi || '';
  if (lang === 'en') return v.en || v.vi || '';
  return v.vi || '';
}

export function deepClone(v) {
  if (v === undefined) return undefined;
  return JSON.parse(JSON.stringify(v));
}

/** Cấu trúc rỗng cùng "hình dạng" với v: dùng khi bấm "Thêm mục" trong trình sửa. */
export function blankLike(v) {
  if (typeof v === 'string') return '';
  if (typeof v === 'number') return 0;
  if (typeof v === 'boolean') return false;
  if (Array.isArray(v)) return [];
  if (isTriple(v)) return { vi: '', en: '', zh: '' };
  if (isPlain(v)) {
    const out = {};
    Object.keys(v).forEach((k) => {
      out[k] = blankLike(v[k]);
    });
    return out;
  }
  return '';
}

/**
 * Bản sửa `next` có cùng "kiểu" với bản gốc `base` không? Ngăn việc lưu nhầm làm vỡ trang
 * (ví dụ mảng đổi thành chuỗi, hay mục trong mảng mất trường bắt buộc).
 */
export function sameShape(base, next, depth = 0) {
  if (depth > 8) return true;
  if (base === undefined || base === null) return next !== undefined;
  if (typeof base === 'string') return typeof next === 'string';
  if (typeof base === 'number') return typeof next === 'number' && Number.isFinite(next);
  if (typeof base === 'boolean') return typeof next === 'boolean';
  if (Array.isArray(base)) {
    if (!Array.isArray(next)) return false;
    if (!base.length) return true;
    const tpl = base[0];
    return next.every((it) => sameShape(tpl, it, depth + 1));
  }
  if (isTriple(base)) return isTriple(next);
  if (isPlain(base)) {
    if (!isPlain(next)) return false;
    return Object.keys(base).every((k) => !(k in next) || sameShape(base[k], next[k], depth + 1));
  }
  return true;
}

/** Dùng bản sửa nếu hợp lệ, không thì dùng bản gốc. */
export function safeSection(base, override) {
  if (override === undefined || override === null) return base;
  return sameShape(base, override) ? override : base;
}

/**
 * Ghép các bản sửa theo phần: rows['intro.departments'] thay thế TOÀN BỘ phần base.departments.
 * Các phần không có bản sửa giữ nguyên bản gốc.
 */
export function mergeSections(base, rows, prefix) {
  const out = { ...base };
  Object.keys(base).forEach((section) => {
    const k = `${prefix}${section}`;
    if (rows && Object.prototype.hasOwnProperty.call(rows, k)) {
      out[section] = safeSection(base[section], rows[k]);
    }
  });
  return out;
}

/** Đọc / ghi theo đường dẫn ['departments', 2, 'name'] (bất biến: trả về bản sao). */
export function getAtPath(root, path) {
  return path.reduce((acc, k) => (acc === undefined || acc === null ? undefined : acc[k]), root);
}

export function setAtPath(root, path, value) {
  if (!path.length) return value;
  const [head, ...rest] = path;
  const copy = Array.isArray(root) ? root.slice() : { ...(root || {}) };
  copy[head] = setAtPath(copy[head], rest, value);
  return copy;
}

export function removeAtPath(root, path) {
  const parentPath = path.slice(0, -1);
  const last = path[path.length - 1];
  const parent = getAtPath(root, parentPath);
  if (Array.isArray(parent)) {
    return setAtPath(root, parentPath, parent.filter((_, i) => i !== last));
  }
  if (isPlain(parent)) {
    const next = { ...parent };
    delete next[last];
    return setAtPath(root, parentPath, next);
  }
  return root;
}

export function moveInArray(root, path, from, to) {
  const arr = getAtPath(root, path);
  if (!Array.isArray(arr) || to < 0 || to >= arr.length || from === to) return root;
  const next = arr.slice();
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return setAtPath(root, path, next);
}

/** Danh sách đường dẫn tới mọi ô chữ dạng {vi,en,zh} còn thiếu bản dịch (dùng cho nhắc "còn thiếu EN/ZH"). */
export function missingTranslations(v, path = []) {
  const out = [];
  if (isTriple(v)) {
    const miss = LANGS.filter((l) => l !== 'vi' && !String(v[l] || '').trim());
    if (String(v.vi || '').trim() && miss.length) out.push({ path, missing: miss });
    return out;
  }
  if (Array.isArray(v)) {
    v.forEach((it, i) => out.push(...missingTranslations(it, [...path, i])));
  } else if (isPlain(v)) {
    Object.keys(v).forEach((k) => out.push(...missingTranslations(v[k], [...path, k])));
  }
  return out;
}

/** Liệt kê mọi chuỗi vi cần dịch trong cây (để gọi dịch gợi ý một lượt). */
export function collectTriples(v, path = []) {
  const out = [];
  if (isTriple(v)) {
    out.push({ path, vi: v.vi, en: v.en || '', zh: v.zh || '' });
    return out;
  }
  if (Array.isArray(v)) v.forEach((it, i) => out.push(...collectTriples(it, [...path, i])));
  else if (isPlain(v)) Object.keys(v).forEach((k) => out.push(...collectTriples(v[k], [...path, k])));
  return out;
}

/** Chỉ cho phép https:// hoặc đường dẫn nội bộ bắt đầu bằng "/" (ảnh trong public/images/...). */
export function safeContentUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

/**
 * Che số điện thoại và email cá nhân trong một đoạn chữ (dùng cho Bé Lửa, phản hồi, nhật ký).
 * `keepEmails`: các email chính thức của CLB cần giữ nguyên (không che).
 */
export function redactPersonal(text, keepEmails = []) {
  const keep = new Set((keepEmails || []).map((e) => String(e).toLowerCase()));
  return String(text ?? '')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => (keep.has(m.toLowerCase()) ? m : '[email đã ẩn]'))
    .replace(/(?<![\d.,])(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)/g, '[số điện thoại đã ẩn]');
}
