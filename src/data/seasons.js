/*
 * BẢNG MÙA LỄ của website. Ngày tính theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy người dùng.
 *
 *   - Mùa lặp lại mỗi năm:  from: [tháng, ngày],        to: [tháng, ngày]   (được phép vắt qua năm mới)
 *   - Mùa của một năm cụ thể: from: [năm, tháng, ngày],  to: [năm, tháng, ngày]
 *
 * Noel lặp lại mỗi năm. Tết đổi ngày theo lịch âm nên khai báo từng năm. Mỗi năm thêm một dòng "tet":
 *   Tết Đinh Mùi 2027: mùng 1 = 6/2/2027, Rằm tháng Giêng = 20/2/2027  ->  25/1 đến hết 21/2/2027.
 *   Tết Mậu Thân 2028: mùng 1 = 26/1/2028, Rằm tháng Giêng = 9/2/2028  ->  25/1 đến hết 10/2/2028 (mở từ 25/1 vì Noel hết ngày 24/1).
 *   Tết Kỷ Dậu 2029: mùng 1 = 13/2/2029, chưa khai báo (tra lịch âm rồi thêm một dòng trước cuối năm 2028).
 * Hai mùa không được chồng ngày lên nhau (test sẽ báo). Hết mùa, website tự về màu cam thường.
 *
 * ĐỔI NGÀY THÌ SỬA ĐỒNG THỜI 3 NƠI (khối nằm giữa hai dòng SEASONS-TABLE phải giống hệt nhau):
 *   1. src/data/seasons.js   (file này)
 *   2. public/theme-boot.js  (bật giao diện trước khi trang vẽ)
 *   3. api/og.js             (ảnh xem trước khi chia sẻ link)
 * Chạy `npm test`: bài kiểm tra seasons.test.mjs sẽ báo nếu ba nơi bị lệch nhau.
 */

export const SEASONS =
  // SEASONS-TABLE-BEGIN
  [
    { id: 'xmas', from: [12, 1], to: [1, 24] },
    { id: 'tet', from: [2027, 1, 25], to: [2027, 2, 21] },
    { id: 'tet', from: [2028, 1, 25], to: [2028, 2, 10] },
  ];
// SEASONS-TABLE-END

/** Ngày hiện tại theo giờ Việt Nam: { y, m, d } (m = 1..12). */
export function vnDateParts(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  return { y: vn.getUTCFullYear(), m: vn.getUTCMonth() + 1, d: vn.getUTCDate() };
}

/** Ngày (y, m, d) có nằm trong một dòng của bảng mùa không (xuất ra để kiểm thử đếm chồng ngày theo từng dòng). */
export function inSeason(s, y, m, d) {
  const f = s.from;
  const t = s.to;
  if (f.length === 3) {
    const k = y * 10000 + m * 100 + d;
    return k >= f[0] * 10000 + f[1] * 100 + f[2] && k <= t[0] * 10000 + t[1] * 100 + t[2];
  }
  const md = m * 100 + d;
  const a = f[0] * 100 + f[1];
  const b = t[0] * 100 + t[1];
  return a <= b ? md >= a && md <= b : md >= a || md <= b;
}

/** Mã mùa đang diễn ra theo ngày (y, m, d) giờ Việt Nam: 'xmas', 'tet'... hoặc '' nếu là ngày thường. */
export function seasonIdOn(y, m, d) {
  for (let i = 0; i < SEASONS.length; i += 1) {
    if (inSeason(SEASONS[i], y, m, d)) return SEASONS[i].id;
  }
  return '';
}

/** Mã mùa tại thời điểm `now` (giờ Việt Nam). */
export function seasonIdAt(now = new Date()) {
  const { y, m, d } = vnDateParts(now);
  return seasonIdOn(y, m, d);
}
