// Chuẩn hóa chữ để tìm kiếm: không phân biệt hoa thường và dấu tiếng Việt ("nguyen" khớp "Nguyễn").
export function foldText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}
