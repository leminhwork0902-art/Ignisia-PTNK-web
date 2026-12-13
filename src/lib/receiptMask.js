/*
 * Che thông tin nhạy cảm trên ảnh hóa đơn TRƯỚC khi đưa lên mạng. Ảnh gốc không bao giờ rời khỏi máy:
 * trình duyệt vẽ ảnh lên canvas, phủ các ô đen đặc lên vùng đã chọn, rồi xuất lại thành JPEG mới (mất luôn dữ liệu EXIF/vị trí).
 * Ô đen nằm ngay trong điểm ảnh của tệp tải lên nên không ai gỡ lại được.
 * Phần này chỉ tính toán (không đụng tới DOM) để kiểm thử bằng Node.
 */

export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.82;
export const MIN_RECT_PX = 8;
export const MAX_FILE_BYTES = 12 * 1024 * 1024;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];

/** Mã lỗi nếu tệp không dùng được, '' nếu ổn. */
export function validateReceiptFile(file) {
  if (!file) return 'no_file';
  if (!ACCEPT.includes(String(file.type || '').toLowerCase())) return 'not_image';
  if (Number(file.size) > MAX_FILE_BYTES) return 'too_large';
  return '';
}

/** Thu nhỏ để cạnh dài nhất không quá `max`; không phóng to. */
export function fitSize(w, h, max = MAX_SIDE) {
  const W = Math.max(1, Math.round(Number(w) || 0));
  const H = Math.max(1, Math.round(Number(h) || 0));
  const scale = Math.min(1, max / Math.max(W, H));
  return { w: Math.max(1, Math.round(W * scale)), h: Math.max(1, Math.round(H * scale)), scale };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Ô chữ nhật từ hai điểm kéo chuột, cắt cho nằm trong ảnh. Quá nhỏ (bấm nhầm) thì trả null. */
export function normalizeRect(a, b, bounds, minPx = MIN_RECT_PX) {
  if (!a || !b || !bounds) return null;
  const x0 = clamp(Math.min(a.x, b.x), 0, bounds.w);
  const y0 = clamp(Math.min(a.y, b.y), 0, bounds.h);
  const x1 = clamp(Math.max(a.x, b.x), 0, bounds.w);
  const y1 = clamp(Math.max(a.y, b.y), 0, bounds.h);
  const rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  return rect.w < minPx || rect.h < minPx ? null : rect;
}

/** Đổi ô từ hệ tọa độ này sang hệ khác (khung xem trước → ảnh xuất). Làm tròn RA NGOÀI để ô đen luôn phủ kín vùng đã chọn. */
export function scaleRects(rects, from, to) {
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  return (rects || []).map((r) => {
    const x = Math.max(0, Math.floor(r.x * sx));
    const y = Math.max(0, Math.floor(r.y * sy));
    const right = Math.min(to.w, Math.ceil((r.x + r.w) * sx));
    const bottom = Math.min(to.h, Math.ceil((r.y + r.h) * sy));
    return { x, y, w: right - x, h: bottom - y };
  });
}

/** Kế hoạch xuất: kích thước ảnh ra và các ô đen theo tọa độ ảnh ra. */
export function maskPlan({ natural, display, rects, max = MAX_SIDE }) {
  const out = fitSize(natural.w, natural.h, max);
  return { out: { w: out.w, h: out.h }, rects: scaleRects(rects, display, out) };
}

/** Phần trăm diện tích ảnh đã che (chỉ để hiện cho người dùng thấy). Các ô chồng nhau không bị tính hai lần. */
export function coveredPercent(rects, size) {
  const W = Math.max(1, Math.round(size.w));
  const H = Math.max(1, Math.round(size.h));
  const step = Math.max(1, Math.round(Math.max(W, H) / 200));
  let hit = 0;
  let total = 0;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      total += 1;
      if ((rects || []).some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) hit += 1;
    }
  }
  return total ? Math.round((hit / total) * 100) : 0;
}

/** Được tải lên chưa? Phải có ảnh và người che đã tự xác nhận. Không có ô đen nào thì vẫn cho (hóa đơn có thể không có gì nhạy cảm) nhưng phải xác nhận. */
export function canUploadMasked({ hasImage, confirmed, busy = false }) {
  if (busy) return { ok: false, reason: 'busy' };
  if (!hasImage) return { ok: false, reason: 'no_image' };
  if (!confirmed) return { ok: false, reason: 'not_confirmed' };
  return { ok: true, reason: '' };
}

/** Khoản chi trong bảng kê: giữ ngày (YYYY-MM-DD, có thật) và ảnh hóa đơn (https). */
export function cleanExpenseExtras(item) {
  const date = String((item && item.date) || '').trim();
  const okDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  const receipt = String((item && item.receiptUrl) || '').trim();
  const okReceipt = /^https:\/\//i.test(receipt) && receipt.length <= 600;
  return { ...(okDate ? { date } : {}), ...(okReceipt ? { receiptUrl: receipt } : {}) };
}
