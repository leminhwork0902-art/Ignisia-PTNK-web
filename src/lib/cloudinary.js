const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

/**
 * Tự động chèn hoặc cập nhật tham số nén Cloudinary theo đúng kích thước hiển thị
 * (VD: w_800 cho thẻ chiến dịch, w_300,h_300,c_fill,g_face cho ảnh đại diện).
 */
/**
 * Logo CLB nằm sẵn trong public/images (ảnh vuông 512px, nặng 60-75KB) nhưng hầu hết chỗ chỉ hiện 36-96px.
 * Có sẵn bản 160px (~9KB) và 320px (~25KB) cạnh file gốc, cùng tên + hậu tố -160 / -320.
 * Hàm này chọn bản đủ nét cho chiều rộng w_xxx trong `transform`; logo khác (Cloudinary, ảnh tự tải lên) giữ nguyên.
 */
const LOCAL_LOGO_VARIANTS = {
  '/images/logo-ignisia.jpg': '/images/logo-ignisia',
  '/images/xmas/logo-xmas.jpg': '/images/xmas/logo-xmas',
};

export function localLogoVariant(url, transform) {
  const base = LOCAL_LOGO_VARIANTS[url];
  if (!base) return url;
  const w = Number(/(?:^|,)w_(\d+)(?:,|$)/.exec(transform || '')?.[1]);
  if (!Number.isFinite(w) || w <= 0) return url;
  if (w <= 160) return `${base}-160.jpg`;
  if (w <= 320) return `${base}-320.jpg`;
  return url;
}

export function optimizeCloudinaryUrl(url, transform = 'f_auto,q_auto,w_800') {
  if (!url || typeof url !== 'string') return url;
  if (LOCAL_LOGO_VARIANTS[url]) return localLogoVariant(url, transform);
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

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
// Khi có thu nhỏ ảnh (ảnh đại diện) thì cho phép chọn ảnh gốc lớn hơn, vì ảnh gửi đi sẽ nhỏ hơn nhiều.
const MAX_ORIGINAL_BYTES = 30 * 1024 * 1024;

function uploadError(message, code, detail) {
  const err = new Error(message);
  err.code = code;
  if (detail) err.detail = String(detail).slice(0, 300);
  return err;
}

function loadBitmap(file) {
  if (typeof createImageBitmap !== 'function') return Promise.reject(new Error('no_bitmap'));
  // Trình duyệt cũ không hiểu tùy chọn imageOrientation thì thử lại không tùy chọn.
  return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
}

/**
 * Thu nhỏ ảnh về cạnh dài tối đa `maxSide` px rồi nén JPEG. Bất kỳ lỗi nào cũng trả lại ảnh gốc
 * để việc tải lên vẫn tiếp tục. GIF / SVG / định dạng lạ được giữ nguyên.
 */
async function shrinkImage(file, maxSide, quality) {
  if (!maxSide || !/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;
  try {
    const bitmap = await loadBitmap(file);
    const w = bitmap.width;
    const h = bitmap.height;
    if (!w || !h) {
      bitmap.close?.();
      return file;
    }
    const scale = Math.min(1, maxSide / Math.max(w, h));
    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) {
      bitmap.close?.();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality || 0.86));
    if (!blob || (scale === 1 && blob.size >= file.size)) return file;
    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } catch (e) {
    console.warn('[upload] Không thu nhỏ được ảnh, dùng ảnh gốc.', e?.message || e);
    return file;
  }
}

/**
 * Upload file ảnh trực tiếp từ trình duyệt lên Cloudinary (Unsigned Preset)
 * và trả về secure_url để lưu vào Supabase.
 * `opts.maxSide` (px) + `opts.quality` (0-1): thu nhỏ ảnh trước khi gửi (dùng cho ảnh đại diện).
 * Lỗi ném ra có thêm `.code` (no_file, not_image, too_large, not_configured, timeout, network, cloudinary)
 * và `.detail` (lời nhắn gốc của Cloudinary nếu có) để giao diện báo đúng nguyên nhân.
 */
export async function uploadImageToCloudinary(file, opts = {}) {
  if (!file) {
    throw uploadError('Không tìm thấy tệp hình ảnh.', 'no_file');
  }
  if (!file.type || !file.type.startsWith('image/')) {
    throw uploadError('Vui lòng chọn đúng định dạng tệp hình ảnh (JPG, PNG, WebP).', 'not_image');
  }
  const limit = opts.maxSide ? MAX_ORIGINAL_BYTES : MAX_UPLOAD_BYTES;
  if (file.size > limit) {
    throw uploadError('Dung lượng ảnh tối đa là 10MB.', 'too_large');
  }
  if (!isCloudinaryConfigured) {
    throw uploadError(
      'Chưa cấu hình VITE_CLOUDINARY_CLOUD_NAME và VITE_CLOUDINARY_UPLOAD_PRESET. Bạn có thể dán trực tiếp link ảnh vào ô bên trái.',
      'not_configured'
    );
  }

  const toSend = await shrinkImage(file, opts.maxSide, opts.quality);
  if (toSend.size > MAX_UPLOAD_BYTES) {
    throw uploadError('Dung lượng ảnh tối đa là 10MB.', 'too_large');
  }

  const formData = new FormData();
  formData.append('file', toSend);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'ignisia-ptnk');

  // Quá 60 giây thì hủy để người dùng không phải chờ mãi
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = e?.name === 'AbortError';
    console.warn('[upload] Không gửi được ảnh tới Cloudinary:', aborted ? 'quá 60 giây' : e?.message || e);
    throw uploadError(
      'Tải ảnh lên Cloudinary thất bại.',
      aborted ? 'timeout' : 'network',
      e?.message
    );
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.secure_url) {
    const detail = data.error?.message || `HTTP ${response.status}`;
    console.warn('[upload] Cloudinary từ chối ảnh:', response.status, detail);
    throw uploadError(data.error?.message || 'Tải ảnh lên Cloudinary thất bại.', 'cloudinary', detail);
  }
  return data.secure_url;
}

/** Ảnh đã nằm trên Cloudinary của mình thì không cần tải lại. */
export function isCloudinaryHosted(url) {
  return /^https:\/\/res\.cloudinary\.com\//i.test(String(url || ''));
}

/**
 * Nhờ Cloudinary tự tải một ảnh từ đường link công khai (ví dụ ảnh Facebook, vốn hết hạn sau vài ngày)
 * rồi giữ lại bản lưu vĩnh viễn. Dùng cùng upload preset Unsigned như khi chọn tệp, không cần máy chủ riêng.
 * Ném lỗi có `.code` giống uploadImageToCloudinary (thêm `bad_url`).
 */
export async function uploadRemoteImageToCloudinary(imageUrl, opts = {}) {
  const href = String(imageUrl || '').trim();
  if (!/^https:\/\//i.test(href)) {
    throw uploadError('Link ảnh không hợp lệ (cần bắt đầu bằng https://).', 'bad_url');
  }
  if (!isCloudinaryConfigured) {
    throw uploadError('Chưa cấu hình VITE_CLOUDINARY_CLOUD_NAME và VITE_CLOUDINARY_UPLOAD_PRESET.', 'not_configured');
  }
  const formData = new FormData();
  formData.append('file', href);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'ignisia-ptnk/social');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs || 30000);
  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (e) {
    const aborted = e?.name === 'AbortError';
    throw uploadError('Tải ảnh lên Cloudinary thất bại.', aborted ? 'timeout' : 'network', e?.message);
  } finally {
    clearTimeout(timer);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.secure_url) {
    throw uploadError(data.error?.message || 'Cloudinary không lấy được ảnh từ link này.', 'cloudinary', data.error?.message || `HTTP ${response.status}`);
  }
  return data.secure_url;
}

/**
 * Câu báo lỗi tải ảnh theo đúng nguyên nhân, đủ 3 ngôn ngữ.
 * `tr` là hàm của useTr(): tr(vi, en, zh).
 */
export function uploadErrorMessage(err, tr) {
  const code = err?.code || '';
  const detail = String(err?.detail || err?.message || '');
  const low = detail.toLowerCase();

  if (code === 'no_file') return tr('Không tìm thấy tệp hình ảnh.', 'No image file was found.', '未找到图片文件。');
  if (code === 'not_image') {
    return tr(
      'Vui lòng chọn đúng định dạng tệp hình ảnh (JPG, PNG, WebP).',
      'Please choose an image file (JPG, PNG or WebP).',
      '请选择图片文件（JPG、PNG 或 WebP）。'
    );
  }
  if (code === 'too_large') {
    return tr(
      'Dung lượng ảnh tối đa là 10MB. Hãy chọn ảnh nhỏ hơn.',
      'The image must be 10 MB or smaller. Please choose a smaller one.',
      '图片不能超过 10MB，请选择更小的图片。'
    );
  }
  if (code === 'not_configured') {
    return tr(
      'Chức năng tải ảnh chưa được cấu hình trên website. Vui lòng báo quản trị viên.',
      'Image upload is not configured on this website yet. Please tell an administrator.',
      '网站尚未配置图片上传功能，请联系管理员。'
    );
  }
  if (code === 'timeout') {
    return tr(
      'Tải ảnh quá 60 giây nên đã dừng. Hãy kiểm tra mạng hoặc chọn ảnh nhỏ hơn rồi thử lại.',
      'The upload took over 60 seconds and was stopped. Check your connection or pick a smaller image, then try again.',
      '上传超过 60 秒已中止。请检查网络或选择更小的图片后重试。'
    );
  }
  if (code === 'network') {
    return tr(
      'Không kết nối được tới Cloudinary. Hãy kiểm tra mạng, tắt trình chặn quảng cáo hoặc VPN rồi thử lại.',
      'Could not reach Cloudinary. Check your connection, turn off any ad blocker or VPN, and try again.',
      '无法连接 Cloudinary。请检查网络，关闭广告拦截器或 VPN 后重试。'
    );
  }
  if (code === 'cloudinary') {
    if (/whitelisted|unsigned|signed upload|signature/.test(low)) {
      return tr(
        'Upload preset trên Cloudinary chưa ở chế độ Unsigned. Quản trị viên vào Cloudinary > Settings > Upload > Upload presets, đặt Signing Mode = Unsigned.',
        'The Cloudinary upload preset is not set to Unsigned. An administrator should open Cloudinary > Settings > Upload > Upload presets and set Signing Mode to Unsigned.',
        'Cloudinary 的上传预设未设为 Unsigned。管理员请在 Cloudinary > Settings > Upload > Upload presets 中把 Signing Mode 设为 Unsigned。'
      );
    }
    if (/preset/.test(low) && /(not found|invalid|disabled|unknown)/.test(low)) {
      return tr(
        'Không tìm thấy upload preset trên Cloudinary. Quản trị viên kiểm tra lại giá trị VITE_CLOUDINARY_UPLOAD_PRESET.',
        'The Cloudinary upload preset was not found. An administrator should check VITE_CLOUDINARY_UPLOAD_PRESET.',
        '在 Cloudinary 中找不到该上传预设。管理员请检查 VITE_CLOUDINARY_UPLOAD_PRESET。'
      );
    }
    if (/cloud[_ ]?name/.test(low)) {
      return tr(
        'Tên cloud Cloudinary không đúng. Quản trị viên kiểm tra lại VITE_CLOUDINARY_CLOUD_NAME.',
        'The Cloudinary cloud name is wrong. An administrator should check VITE_CLOUDINARY_CLOUD_NAME.',
        'Cloudinary 的 cloud name 不正确。管理员请检查 VITE_CLOUDINARY_CLOUD_NAME。'
      );
    }
    if (/format|not allowed|unsupported|invalid image|corrupt/.test(low)) {
      return tr(
        'Cloudinary không nhận định dạng ảnh này. Hãy dùng ảnh JPG, PNG hoặc WebP.',
        'Cloudinary does not accept this image format. Please use a JPG, PNG or WebP image.',
        'Cloudinary 不接受该图片格式，请使用 JPG、PNG 或 WebP 图片。'
      );
    }
    if (/file size|too large|maximum/.test(low)) {
      return tr(
        'Ảnh quá lớn so với giới hạn của Cloudinary. Hãy chọn ảnh nhỏ hơn.',
        'The image is larger than Cloudinary allows. Please choose a smaller one.',
        '图片超过 Cloudinary 的大小限制，请选择更小的图片。'
      );
    }
    return tr(
      `Cloudinary từ chối ảnh: ${detail}`,
      `Cloudinary rejected the image: ${detail}`,
      `Cloudinary 拒绝了该图片：${detail}`
    );
  }
  return tr(
    'Không tải được ảnh lên. Vui lòng thử lại.',
    'Could not upload the image. Please try again.',
    '图片上传失败，请重试。'
  );
}