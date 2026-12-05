/*
 * Theo dõi "mùa lễ" của website theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy người dùng.
 * Mùa Noel: từ 1/12 đến hết 6/1 năm sau. Ngoài khoảng này website dùng logo thường.
 */

/** Ngày hiện tại theo giờ Việt Nam: { y, m, d } (m = 1..12). */
export function vnDateParts(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  return { y: vn.getUTCFullYear(), m: vn.getUTCMonth() + 1, d: vn.getUTCDate() };
}

export function isNoelSeason(now = new Date()) {
  const { m, d } = vnDateParts(now);
  return m === 12 || (m === 1 && d <= 6);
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