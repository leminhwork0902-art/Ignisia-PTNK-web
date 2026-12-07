import { isCloudinaryHosted, uploadImageToCloudinary, uploadRemoteImageToCloudinary } from './cloudinary';

/** Ảnh đăng bài: cạnh dài tối đa 1920px, nén JPEG. Ảnh điện thoại 8-10MB nhẹ đi rất nhiều, tải nhanh hơn và web đỡ nặng. */
export const POST_IMAGE_OPTS = { maxSide: 1920, quality: 0.86 };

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

/**
 * Tải nhiều ảnh lần lượt (tránh bị giới hạn tốc độ), bỏ qua ảnh lỗi nhưng báo số lượng lỗi.
 * `firstError` là lỗi đầu tiên (có .code) để giao diện báo đúng nguyên nhân.
 * `opts` đi thẳng vào uploadImageToCloudinary (maxSide, quality).
 */
export async function uploadManyImages(files, onProgress, opts) {
  const urls = [];
  let failed = 0;
  let firstError = null;
  for (let i = 0; i < files.length; i += 1) {
    try {
      urls.push(await uploadImageToCloudinary(files[i], opts));
    } catch (e) {
      failed += 1;
      if (!firstError) firstError = e;
    }
    if (onProgress) onProgress(i + 1, files.length);
  }
  return { urls, failed, firstError };
}

/**
 * Lưu lại các ảnh có link công khai (thường là link Facebook sẽ hết hạn) lên Cloudinary.
 * Ảnh đã ở Cloudinary giữ nguyên. Ảnh nào lỗi thì giữ link cũ (vẫn hiện được tạm thời) và đếm vào `failed`.
 * Chạy tối đa `concurrency` ảnh cùng lúc. `onProgress(done, total, urlsSoFar)` được gọi sau mỗi ảnh.
 */
export async function rehostImages(urls, { concurrency = 3, onProgress, upload = uploadRemoteImageToCloudinary } = {}) {
  const list = Array.isArray(urls) ? urls.slice() : [];
  const out = list.slice();
  const todo = list.map((u, i) => ({ u, i })).filter(({ u }) => !isCloudinaryHosted(u));
  let done = 0;
  let failed = 0;
  let firstError = null;
  let cursor = 0;
  const worker = async () => {
    while (cursor < todo.length) {
      const { u, i } = todo[cursor];
      cursor += 1;
      try {
        out[i] = await upload(u);
      } catch (e) {
        failed += 1;
        if (!firstError) firstError = e;
      }
      done += 1;
      if (onProgress) onProgress(done, todo.length, out.slice());
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));
  return { urls: out, failed, rehosted: todo.length - failed, total: todo.length, firstError };
}
