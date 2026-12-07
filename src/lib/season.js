/*
 * Theo dõi "mùa lễ" của website theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy người dùng.
 * Mùa Noel: từ 1/12 đến hết 24/1 năm sau (trường đi Đà Lạt 25/1). Ngoài khoảng này website dùng logo và màu cam thường.
 *
 * Giao diện hồng Giáng sinh do public/theme-boot.js bật bằng thuộc tính data-season="xmas" trên <html>
 * trước khi trang vẽ (để màn chờ cũng đã hồng). Code React chỉ ĐỌC thuộc tính đó (isXmasTheme), không tự đoán lại.
 * Xem thử ngoài mùa: thêm ?theme=xmas (hoặc ?theme=normal để tắt) vào địa chỉ web, trình duyệt nhớ trong tab đó.
 * Nếu đổi ngày mùa lễ, nhớ đổi cả 3 nơi: file này, public/theme-boot.js và api/og.js.
 */

/** Ngày hiện tại theo giờ Việt Nam: { y, m, d } (m = 1..12). */
export function vnDateParts(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  return { y: vn.getUTCFullYear(), m: vn.getUTCMonth() + 1, d: vn.getUTCDate() };
}

export function isNoelSeason(now = new Date()) {
  const { m, d } = vnDateParts(now);
  return m === 12 || (m === 1 && d <= 24);
}

/** Giao diện Giáng sinh đang bật? Đọc kết quả của theme-boot.js (đã tính ngày và ?theme=). */
export function isXmasTheme() {
  try {
    return typeof document !== 'undefined' && document.documentElement.getAttribute('data-season') === 'xmas';
  } catch {
    return false;
  }
}

export const XMAS_LOGO_SRC = '/images/xmas/logo-xmas.jpg';
export const XMAS_BANNER_SRC = '/images/xmas/banner-springlebell.jpg';

/** Logo đang dùng cho toàn site: ảnh Giáng sinh trong mùa lễ, ngoài mùa là logo thường. */
export function seasonLogo(normalLogo) {
  return isXmasTheme() ? XMAS_LOGO_SRC : normalLogo;
}

/**
 * Chỉ dùng để HIỂN THỊ: trong mùa Noel đổi logo và banner sang ảnh Giáng sinh.
 * Không bao giờ lưu kết quả này lại vào cấu hình câu lạc bộ (App giữ bản gốc để lưu).
 */
export function applySeasonTheme(config) {
  if (!config || !isXmasTheme()) return config;
  return { ...config, logo: XMAS_LOGO_SRC, banner: XMAS_BANNER_SRC };
}

/**
 * Linh vật chào mừng: 'noel' hoặc 'normal'.
 * Để xem thử ngoài mùa: thêm ?mascot=noel hoặc ?mascot=normal vào địa chỉ web.
 */
export function welcomeMascotKind(now = new Date(), search = '') {
  try {
    const forced = new URLSearchParams(search).get('mascot');
    if (forced === 'noel' || forced === 'normal') return forced;
  } catch {
    // bỏ qua
  }
  return isNoelSeason(now) ? 'noel' : 'normal';
}

export const MASCOT_NOEL_SRC = '/images/mascot-noel.webp';