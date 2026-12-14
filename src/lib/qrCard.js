/*
 * Tải ảnh mã QR nhận quỹ về máy để người ủng hộ quét từ ứng dụng ngân hàng ngay trên điện thoại (chọn ảnh từ thư viện).
 * Mã QR gốc (`clubConfig.qrImage`) KHÔNG bị sửa: ảnh chỉ được vẽ nguyên vẹn vào một tấm thẻ trắng có tên quỹ để dễ nhận ra.
 * Vẽ bằng canvas ngay trong trình duyệt. Nếu canvas không xuất được (ảnh khác nguồn chặn CORS) thì tải thẳng ảnh gốc.
 */
import { downloadBlob, wrapLines } from './thankYou.js';

export function qrFileName(clubName = 'IGNISIA PTNK') {
  const slug = String(clubName || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `ma-qr-${slug || 'ignisia'}.png`;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** @returns {Promise<Blob|null>} ảnh PNG 900x1100, hoặc null nếu trình duyệt không vẽ / không xuất được. */
export async function renderQrCard({ src, title = '', caption = '', account = '' } = {}) {
  if (typeof document === 'undefined' || !src) return null;
  const img = await loadImage(src);
  if (!img) return null;
  const W = 900;
  const H = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 44px system-ui, sans-serif';
  wrapLines(title, 780, (t) => ctx.measureText(t).width, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, 88 + i * 54));
  // Giữ đúng tỉ lệ ảnh QR, không kéo giãn.
  const box = 700;
  const ratio = img.width && img.height ? Math.min(box / img.width, box / img.height) : 1;
  const w = Math.round(img.width * ratio);
  const h = Math.round(img.height * ratio);
  const x = Math.round((W - w) / 2);
  const y = 190;
  ctx.drawImage(img, x, y, w, h);
  ctx.fillStyle = '#475569';
  ctx.font = '600 30px system-ui, sans-serif';
  if (account) ctx.fillText(account, W / 2, y + h + 64);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 26px system-ui, sans-serif';
  wrapLines(caption, 780, (t) => ctx.measureText(t).width, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, y + h + 112 + i * 34));
  return new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), 'image/png');
    } catch {
      resolve(null); // canvas bị "nhiễm" vì ảnh khác nguồn
    }
  });
}

/** Tải thẻ QR về. Trả 'card' (đã vẽ thẻ), 'original' (tải thẳng ảnh gốc) hoặc 'failed'. */
export async function downloadQrCard({ src, clubName, title, caption, account }) {
  const file = qrFileName(clubName);
  try {
    const blob = await renderQrCard({ src, title, caption, account });
    if (blob) {
      downloadBlob(blob, file);
      return 'card';
    }
  } catch {
    // rơi xuống tải ảnh gốc
  }
  if (typeof document === 'undefined' || !src) return 'failed';
  try {
    const a = document.createElement('a');
    a.href = src;
    a.download = file.replace(/\.png$/, '') + (/\.(jpe?g|png|webp)(\?|$)/i.exec(src)?.[1] ? `.${/\.(jpe?g|png|webp)(\?|$)/i.exec(src)[1].toLowerCase()}` : '.png');
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return 'original';
  } catch {
    return 'failed';
  }
}
