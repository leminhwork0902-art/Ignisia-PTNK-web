/*
 * Thẻ chiến dịch nhúng vào website khác bằng <iframe>. Địa chỉ có dạng /nhung/chien-dich/<mã>?lang=vi.
 * Thẻ chỉ có thông tin công khai của chiến dịch và một nút mở trang chiến dịch ở tab mới: không đăng nhập, không ủng hộ trong khung.
 * Muốn trang khác nhúng được thì máy chủ phải bỏ X-Frame-Options và nới frame-ancestors cho riêng /nhung/ (xem docs/THE_NHUNG.md).
 */
import { printOrigin, clip } from './printSheet.js';
import { campaignSlug } from './seoFeeds.js';

export const EMBED_PREFIX = '/nhung/chien-dich/';
export const EMBED_SIZE = { width: 360, height: 460 };
const LANGS = ['vi', 'en', 'zh'];

/** Trả về mã chiến dịch nếu đường dẫn là một thẻ nhúng, ngược lại null. */
export function parseEmbedPath(pathname) {
  const p = String(pathname || '').replace(/\/+$/, '');
  if (!p.toLowerCase().startsWith(EMBED_PREFIX)) return null;
  let slug = '';
  try {
    slug = decodeURIComponent(p.slice(EMBED_PREFIX.length)).trim().toLowerCase();
  } catch {
    return null;
  }
  return /^[a-z0-9][a-z0-9-_]{0,79}$/.test(slug) ? slug : null;
}

export const isEmbedPath = (pathname) => parseEmbedPath(pathname) !== null;

export function embedLang(search) {
  const v = new URLSearchParams(String(search || '')).get('lang');
  return LANGS.includes(v) ? v : null;
}

export function embedUrl(campaign, origin, lang = 'vi') {
  const slug = campaignSlug(campaign);
  const l = LANGS.includes(lang) ? lang : 'vi';
  return `${printOrigin(origin)}${EMBED_PREFIX}${slug}?lang=${l}`;
}

const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Đoạn HTML để dán vào website khác. */
export function embedSnippet(campaign, origin, lang = 'vi') {
  const { width, height } = EMBED_SIZE;
  const title = clip((campaign && campaign.title) || 'IGNISIA PTNK', 80);
  return `<iframe src="${attr(embedUrl(campaign, origin, lang))}" title="${attr(title)}" width="${width}" height="${height}" style="border:0;max-width:100%" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}

/** Link mở trang chiến dịch đầy đủ từ thẻ nhúng. `utm_source=embed` để biết lượt vào từ thẻ. */
export function embedTargetUrl(campaign, origin) {
  const slug = campaignSlug(campaign);
  return `${printOrigin(origin)}/chien-dich/${slug}?utm_source=embed`;
}
