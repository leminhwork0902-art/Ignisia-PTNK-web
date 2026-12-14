// Ảnh đầu trang chủ: ảnh thật của câu lạc bộ, phủ kín chiều ngang.
// Muốn đổi ảnh: sửa HERO_PHOTO_INDEX (0, 1 hoặc 2), hoặc thay `src` bằng ảnh khác trong public/images/intro/.
// Ảnh nên rộng từ 1600px trở lên và có người ở nửa trên khung hình (khung hero bị cắt theo chiều dọc).
export const HERO_PHOTOS = [
  {
    src: '/images/intro/benignity-1.jpg',
    position: 'center 66%',
    alt: {
      vi: 'Thành viên câu lạc bộ chụp ảnh chung bên những thùng quà và phần ăn chuẩn bị mang đi phát',
      en: 'Club members posing together beside boxes of meals and gifts ready to be handed out',
      zh: '社团成员在待发放的餐食和礼品箱旁合影',
    },
  },
  {
    src: '/images/intro/benignity-3.jpg',
    position: 'center 45%',
    alt: {
      vi: 'Các bạn trong câu lạc bộ ngồi quanh bàn chuẩn bị phần ăn cho chuyến phát cơm',
      en: 'Club members sitting around a table preparing meals for a food distribution trip',
      zh: '社团成员围坐在桌旁，为送餐活动准备餐食',
    },
  },
  {
    src: '/images/intro/benignity-2.jpg',
    position: 'center 40%',
    alt: {
      vi: 'Học sinh PTNK mặc đồng phục đứng cạnh hộp quyên góp tại gian hàng của câu lạc bộ',
      en: 'PTNK students in school uniform standing beside a donation box at the club booth',
      zh: '身穿校服的 PTNK 学生站在社团展位的捐款箱旁',
    },
  },
];

export const HERO_PHOTO_INDEX = 0;

export function getHeroPhoto(index = HERO_PHOTO_INDEX) {
  const i = Number.isInteger(index) && index >= 0 && index < HERO_PHOTOS.length ? index : 0;
  return HERO_PHOTOS[i];
}
