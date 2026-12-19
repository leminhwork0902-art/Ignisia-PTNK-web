/*
 * Phân trang đánh số dùng chung (danh sách ủng hộ, danh sách sự kiện...). Hàm thuần, có kiểm thử ở tests/supportTools.test.mjs.
 */
const toInt = (v, fallback) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? n : fallback;
};

/** Cắt một trang. Số trang ngoài phạm vi được kéo về trang gần nhất, nên lọc bớt dữ liệu không làm trang trống. */
export function paginate(items, page = 1, size = 10) {
  const list = Array.isArray(items) ? items : [];
  const per = Math.max(1, toInt(size, 10));
  const pages = Math.max(1, Math.ceil(list.length / per));
  const current = Math.min(pages, Math.max(1, toInt(page, 1)));
  const start = (current - 1) * per;
  const rows = list.slice(start, start + per);
  return { rows, page: current, pages, total: list.length, from: rows.length ? start + 1 : 0, to: start + rows.length };
}

/** Các nút số trang: luôn có trang đầu, trang cuối và quanh trang hiện tại; chỗ bỏ qua là 'gap'. */
export function pageButtons(page, pages) {
  const last = Math.max(1, toInt(pages, 1));
  const cur = Math.min(last, Math.max(1, toInt(page, 1)));
  if (last <= 5) return Array.from({ length: last }, (_, i) => i + 1);
  const keep = [...new Set([1, cur - 1, cur, cur + 1, last])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const out = [];
  keep.forEach((n, i) => {
    const gap = i ? n - keep[i - 1] : 1;
    if (gap === 2) out.push(n - 1);
    else if (gap > 2) out.push('gap');
    out.push(n);
  });
  return out;
}
