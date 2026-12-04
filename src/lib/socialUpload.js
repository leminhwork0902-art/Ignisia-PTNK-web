import { uploadImageToCloudinary } from './cloudinary';

/** Lấy file ảnh từ sự kiện dán (Ctrl+V). Trả về File hoặc null. */
export function imageFromPasteEvent(e) {
  const items = e?.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (it.kind === 'file' && it.type.startsWith('image/')) {
      const f = it.getAsFile();
      if (f) return f;
    }
  }
  return null;
}

/** Tải một ảnh lên Cloudinary, trả về link https. Ném lỗi có chữ tiếng Việt để hiện cho người dùng. */
export async function uploadOneImage(file) {
  return uploadImageToCloudinary(file);
}

/** Tải nhiều ảnh lần lượt (tránh bị giới hạn tốc độ), bỏ qua ảnh lỗi nhưng báo số lượng lỗi. */
export async function uploadManyImages(files, onProgress) {
  const urls = [];
  let failed = 0;
  for (let i = 0; i < files.length; i += 1) {
    try {
      urls.push(await uploadImageToCloudinary(files[i]));
    } catch {
      failed += 1;
    }
    if (onProgress) onProgress(i + 1, files.length);
  }
  return { urls, failed };
}
