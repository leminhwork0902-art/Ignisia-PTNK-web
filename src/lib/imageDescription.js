/*
 * "Mô tả ảnh": một hai câu chữ mô tả nội dung ảnh của bài đăng hoặc chiến dịch.
 * Dùng để (1) làm chữ thay thế (alt) cho người khiếm thị và khi ảnh không tải được, (2) giúp Bé Lửa trả lời được
 * câu hỏi về ảnh (máy chủ chỉ đọc chữ, không "nhìn" được ảnh trên Cloudinary).
 */
export const MAX_IMAGE_DESCRIPTION = 300;

/** Gộp khoảng trắng và xuống dòng, cắt còn tối đa MAX_IMAGE_DESCRIPTION ký tự. Không phải chữ thì trả về rỗng. */
export function cleanImageDescription(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, MAX_IMAGE_DESCRIPTION);
}
