const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

/**
 * Tự động chèn hoặc cập nhật tham số nén Cloudinary theo đúng kích thước hiển thị
 * (VD: w_800 cho thẻ chiến dịch, w_300,h_300,c_fill,g_face cho ảnh đại diện).
 */
export function optimizeCloudinaryUrl(url, transform = 'f_auto,q_auto,w_800') {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/upload/');
  if (!rest) return url;

  const slashIdx = rest.indexOf('/');
  const firstSegment = slashIdx === -1 ? '' : rest.slice(0, slashIdx);

  if (
    firstSegment &&
    !firstSegment.startsWith('v') &&
    (firstSegment.includes('f_auto') ||
      firstSegment.includes('q_auto') ||
      firstSegment.includes('w_'))
  ) {
    return `${prefix}/upload/${transform}${rest.slice(slashIdx)}`;
  }

  return `${prefix}/upload/${transform}/${rest}`;
}

/**
 * Upload file ảnh trực tiếp từ trình duyệt lên Cloudinary (Unsigned Preset)
 * và trả về secure_url để lưu vào Supabase.
 */
export async function uploadImageToCloudinary(file) {
  if (!file) {
    throw new Error('Không tìm thấy tệp hình ảnh.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn đúng định dạng tệp hình ảnh (JPG, PNG, WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Dung lượng ảnh tối đa là 10MB.');
  }
  if (!isCloudinaryConfigured) {
    throw new Error(
      'Chưa cấu hình VITE_CLOUDINARY_CLOUD_NAME và VITE_CLOUDINARY_UPLOAD_PRESET. Bạn có thể dán trực tiếp link ảnh vào ô bên trái.'
    );
  }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'ignisia-ptnk');

  // Quá 60 giây thì hủy để người dùng không phải chờ mãi
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch {
    throw new Error('Tải ảnh lên Cloudinary thất bại.');
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || 'Tải ảnh lên Cloudinary thất bại.');
  }
  return data.secure_url;
}