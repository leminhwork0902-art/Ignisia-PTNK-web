/*
 * Theo dõi "mùa lễ" của website theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy người dùng.
 * Ngày của từng mùa nằm trong bảng src/data/seasons.js (Noel: 1/12 đến hết 24/1; Tết: khai báo từng năm).
 * Ngoài mùa, website dùng logo và màu cam thường.
 *
 * Giao diện mùa lễ do public/theme-boot.js bật bằng thuộc tính data-season="xmas" | "tet" trên <html>
 * trước khi trang vẽ (để màn chờ cũng đã đúng tông). Code React chỉ ĐỌC thuộc tính đó, không tự đoán lại.
 * Xem thử ngoài mùa: thêm ?theme=xmas, ?theme=tet (hoặc ?theme=normal để tắt, ?theme=auto để bỏ lựa chọn)
 * vào địa chỉ web, trình duyệt nhớ trong tab đó.
 * Nếu đổi ngày mùa lễ, nhớ đổi cả 3 nơi (xem src/data/seasons.js).
 */
import { seasonIdAt, vnDateParts } from '../data/seasons';

export { vnDateParts };

/** Đang trong mùa Noel (theo ngày)? */
export function isNoelSeason(now = new Date()) {
  return seasonIdAt(now) === 'xmas';
}

/** Mã mùa mà theme-boot.js đã bật trên <html>: 'xmas', 'tet' hoặc '' (ngày thường). */
export function currentSeason() {
  try {
    if (typeof document === 'undefined') return '';
    return document.documentElement.getAttribute('data-season') || '';
  } catch {
    return '';
  }
}

/** Giao diện Giáng sinh đang bật? Đọc kết quả của theme-boot.js (đã tính ngày và ?theme=). */
export function isXmasTheme() {
  return currentSeason() === 'xmas';
}

/** Giao diện Tết đang bật? */
export function isTetTheme() {
  return currentSeason() === 'tet';
}

export const XMAS_LOGO_SRC = '/images/xmas/logo-xmas.jpg';
export const XMAS_BANNER_SRC = '/images/xmas/banner-springlebell.jpg';

/*
 * Ảnh riêng của từng mùa (logo + banner). Mùa nào chưa có ảnh riêng thì dùng logo và banner thường.
 * Muốn thêm ảnh Tết: chép vào public/images/tet/ rồi điền vào dòng `tet` dưới đây, ví dụ
 *   tet: { logo: '/images/tet/logo-tet.jpg', banner: '/images/tet/banner-tet.jpg' }
 * (nhớ thêm bản nhỏ logo-tet-160.jpg và logo-tet-320.jpg, và đăng ký trong LOCAL_LOGO_VARIANTS ở src/lib/cloudinary.js).
 */
const SEASON_ASSETS = {
  xmas: { logo: XMAS_LOGO_SRC, banner: XMAS_BANNER_SRC },
  tet: null,
};

function assetsForCurrentSeason() {
  return SEASON_ASSETS[currentSeason()] || null;
}

/** Logo đang dùng cho toàn site: ảnh của mùa lễ nếu có, ngoài mùa là logo thường. */
export function seasonLogo(normalLogo) {
  const a = assetsForCurrentSeason();
  return a && a.logo ? a.logo : normalLogo;
}

/**
 * Chỉ dùng để HIỂN THỊ: trong mùa lễ có ảnh riêng thì đổi logo và banner sang ảnh đó.
 * Không bao giờ lưu kết quả này lại vào cấu hình câu lạc bộ (App giữ bản gốc để lưu).
 */
export function applySeasonTheme(config) {
  const a = assetsForCurrentSeason();
  if (!config || !a) return config;
  return { ...config, ...(a.logo ? { logo: a.logo } : {}), ...(a.banner ? { banner: a.banner } : {}) };
}

/**
 * Linh vật chào mừng: 'noel' hoặc 'normal' (chỉ Noel có linh vật riêng).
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
