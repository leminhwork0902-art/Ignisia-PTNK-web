/* Hàm dùng chung cho bài đăng mạng xã hội: nhận diện link, chuẩn hóa link, tạo khóa cố định. */

export function safeHttpUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

/** Ảnh chỉ nhận https (CSP của site: img-src https:). */
export function safeImageUrl(value) {
  const href = safeHttpUrl(value);
  return href.startsWith('https://') ? href : '';
}

export function detectPlatform(url) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  const u = new URL(href);
  const host = u.hostname.toLowerCase();
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'tiktok';
  if (host === 'fb.watch') return 'facebook_video';
  if (
    host === 'facebook.com' ||
    host.endsWith('.facebook.com') ||
    host === 'fb.com' ||
    host.endsWith('.fb.com')
  ) {
    const p = u.pathname.toLowerCase();
    if (/\/(videos?|reels?|watch)(\/|$)/.test(p) || u.searchParams.has('v')) return 'facebook_video';
    return 'facebook_post';
  }
  return null;
}

const KEEP_PARAMS = ['v', 'story_fbid', 'id', 'fbid', 'set'];

/** Cùng một bài nhưng link khác kiểu (m.facebook.com, www, fbclid...) phải ra cùng một chuỗi. */
export function normalizeSourceUrl(url) {
  const href = safeHttpUrl(url);
  if (!href) return '';
  const u = new URL(href);
  let host = u.hostname.toLowerCase().replace(/^(www|m|web|mbasic|touch)\./, '');
  if (host === 'fb.com') host = 'facebook.com';
  const keep = new URLSearchParams();
  if (host === 'facebook.com') {
    KEEP_PARAMS.forEach((k) => {
      if (u.searchParams.has(k)) keep.set(k, u.searchParams.get(k));
    });
  }
  const qs = keep.toString();
  const path = u.pathname.replace(/\/+$/, '') || '/';
  // Link giả của lần nhập từ tệp JSON (#fb_<mã>) PHẢI giữ phần mã, nếu không mọi bài như vậy cùng một khóa và chung tim, bình luận.
  const marker = /^#fb_[0-9a-f]+$/i.test(u.hash) ? u.hash.toLowerCase() : '';
  return `https://${host}${path}${qs ? `?${qs}` : ''}${marker}`;
}

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Khóa gắn bình luận / tim vào bài. Có link gốc thì khóa theo link, để chuyển từ nhúng cũ sang bài mới không mất tương tác. */
export function socialPostKey(post) {
  const norm = normalizeSourceUrl(post?.source_url || post?.url || '');
  if (norm) return `u${fnv1a(norm)}`;
  return String(post?.id || '');
}

export function legacyKeyForUrl(url) {
  const norm = normalizeSourceUrl(url);
  return norm ? `u${fnv1a(norm)}` : '';
}

/**
 * Mã video Facebook trong link /<trang>/videos/<mã>, /reel/<mã> hoặc /watch?v=<mã>; không phải link video thì trả ''.
 * Chỉ dùng để nhận ra một video có hai kiểu link (link nhúng cũ /videos/ và bài đã nhập /reel/), KHÔNG dùng để tính khóa tim và bình luận.
 */
export function facebookVideoId(url) {
  const norm = normalizeSourceUrl(url);
  const m = norm.match(/^https:\/\/facebook\.com\/(?:(?:[^/?#]+\/videos|reel)\/(\d{6,})|watch\?v=(\d{6,}))$/);
  return m ? m[1] || m[2] : '';
}

/** Bài do quản trị viên viết thẳng trên web (không có link gốc bên Facebook / TikTok). */
export const NATIVE_PLATFORM = 'native';

/** Mục (tab) của trang Mạng xã hội mà một bài thuộc về. */
export function socialTabForPlatform(platform) {
  if (platform === NATIVE_PLATFORM) return 'club';
  if (platform === 'facebook_video') return 'fb_videos';
  if (platform === 'tiktok') return 'tiktok';
  return 'fb_posts';
}

export function platformLabel(platform, tr) {
  if (platform === NATIVE_PLATFORM) return tr('Bài viết của CLB', 'Club post', '社团帖子');
  if (platform === 'tiktok') return 'TikTok';
  if (platform === 'facebook_video') return tr('Video Facebook', 'Facebook video', 'Facebook 视频');
  return tr('Bài viết Facebook', 'Facebook post', 'Facebook 帖子');
}

/** Mã UUID v4 tạo ngay trên trình duyệt, để biết trước khóa bài sau khi lưu (không cần đọc lại từ máy chủ). */
export function newUuid() {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i += 1) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0'));
  return `${h.slice(0, 4).join('')}-${h.slice(4, 6).join('')}-${h.slice(6, 8).join('')}-${h.slice(8, 10).join('')}-${h.slice(10).join('')}`;
}
