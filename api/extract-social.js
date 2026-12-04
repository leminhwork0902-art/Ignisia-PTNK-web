/*
 * /api/extract-social  —  dành cho quản trị viên.
 * Nhận link bài Facebook / video Facebook / TikTok, đọc phần xem trước công khai (Open Graph, oEmbed),
 * tải ảnh lên Cloudinary (vì link ảnh Facebook hết hạn sau ít ngày) rồi trả dữ liệu để web tạo bài đăng gốc.
 *
 * Gọi:  POST /api/extract-social   Header  Authorization: Bearer <access_token của quản trị viên>   Body {"url": "..."}
 * Dùng các biến môi trường đã có: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET.
 *
 * Lưu ý: Facebook đôi khi chặn đọc tự động từ máy chủ. Khi đó API trả partial: true và web hướng dẫn dán nội dung + ảnh (Ctrl+V).
 */

const ALLOWED_HOSTS = [
  /(^|\.)facebook\.com$/i,
  /^fb\.watch$/i,
  /(^|\.)fb\.com$/i,
  /(^|\.)tiktok\.com$/i,
];
const MAX_HTML = 1_500_000;
const MAX_IMAGES = 8;
const FETCH_TIMEOUT_MS = 8000;

function hostAllowed(hostname) {
  return ALLOWED_HOSTS.some((re) => re.test(hostname));
}

function parseAllowedUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:') return null;
    if (!hostAllowed(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

function detectPlatform(u) {
  const host = u.hostname.toLowerCase();
  if (host.endsWith('tiktok.com')) return 'tiktok';
  if (host === 'fb.watch') return 'facebook_video';
  const p = u.pathname.toLowerCase();
  if (/\/(videos?|reels?|watch)(\/|$)/.test(p) || u.searchParams.has('v')) return 'facebook_video';
  return 'facebook_post';
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function timedFetch(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Theo chuyển hướng thủ công để mỗi bước vẫn nằm trong danh sách host được phép (chống SSRF). */
async function fetchFollowingSafely(startUrl, headers) {
  let current = startUrl;
  for (let hop = 0; hop < 5; hop += 1) {
    const res = await timedFetch(current.toString(), { headers, redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error('redirect_without_location');
      const next = parseAllowedUrl(new URL(loc, current).toString());
      if (!next) throw new Error('redirect_not_allowed');
      current = next;
      continue;
    }
    return { res, finalUrl: current };
  }
  throw new Error('too_many_redirects');
}

function metaContent(html, key) {
  const out = [];
  const tagRe = /<meta\s+[^>]*>/gi;
  let m;
  while ((m = tagRe.exec(html))) {
    const tag = m[0];
    const k = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (!k || k[1].toLowerCase() !== key) continue;
    const c = /content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i.exec(tag);
    if (c) out.push(decodeEntities(c[1] ?? c[2]));
  }
  return out;
}

async function uploadRemoteToCloudinary(imageUrl) {
  const cloud = (process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const preset = (process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (!cloud || !preset) return null;
  const form = new FormData();
  form.append('file', imageUrl);
  form.append('upload_preset', preset);
  form.append('folder', 'ignisia-ptnk/social');
  try {
    const res = await timedFetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && data.secure_url ? data.secure_url : null;
  } catch {
    return null;
  }
}

async function verifyAdmin(req) {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return false;
  const supaUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!supaUrl || !anon) return false;
  try {
    const r = await timedFetch(`${supaUrl}/rest/v1/rpc/is_club_admin`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!r.ok) return false;
    return (await r.json()) === true;
  } catch {
    return false;
  }
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

async function extractTikTok(u) {
  const out = { title: '', content: '', images: [], thumbnail: '', author: '', postedAt: '' };
  try {
    const r = await timedFetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(u.toString())}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IgnisiaBot/1.0)' },
    });
    if (r.ok) {
      const j = await r.json();
      out.content = String(j.title || '').trim();
      out.author = String(j.author_name || '').trim();
      out.thumbnail = String(j.thumbnail_url || '').trim();
    }
  } catch {
    // dùng nốt cách đọc thẻ meta bên dưới
  }
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!(await verifyAdmin(req))) {
    return res.status(403).json({ ok: false, error: 'admin_only' });
  }

  const body = await readBody(req);
  const target = parseAllowedUrl(body.url);
  if (!target) {
    return res.status(400).json({ ok: false, error: 'unsupported_url' });
  }
  const platform = detectPlatform(target);

  let title = '';
  let content = '';
  let images = [];
  let thumbnail = '';
  let author = '';
  let postedAt = '';
  let finalUrl = target;

  try {
    if (platform === 'tiktok') {
      const t = await extractTikTok(target);
      title = t.title;
      content = t.content;
      author = t.author;
      thumbnail = t.thumbnail;
    }

    const ua =
      platform === 'tiktok'
        ? 'Mozilla/5.0 (compatible; IgnisiaBot/1.0)'
        : 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
    const { res: pageRes, finalUrl: landed } = await fetchFollowingSafely(target, {
      'User-Agent': ua,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.7',
    });
    finalUrl = landed;
    if (pageRes.ok) {
      const html = (await pageRes.text()).slice(0, MAX_HTML);
      const ogTitle = metaContent(html, 'og:title')[0] || '';
      const ogDesc = metaContent(html, 'og:description')[0] || metaContent(html, 'description')[0] || '';
      const ogImages = [
        ...metaContent(html, 'og:image'),
        ...metaContent(html, 'og:image:url'),
        ...metaContent(html, 'twitter:image'),
      ];
      const published = metaContent(html, 'article:published_time')[0] || '';
      if (!content) content = ogDesc.trim();
      if (!title && ogTitle && ogTitle.trim() !== content.slice(0, ogTitle.trim().length)) {
        title = ogTitle.trim();
      }
      if (!author) author = ogTitle.split(' - ')[0].trim();
      if (published) postedAt = published;
      images = ogImages;
    }
  } catch {
    // trả kết quả rỗng bên dưới, web sẽ hướng dẫn nhập tay
  }

  // Bỏ trùng, chỉ nhận https, giới hạn số ảnh. Thêm ảnh bìa video nếu có.
  const rawImages = [...new Set([...(images || []), thumbnail].filter((x) => /^https:\/\//i.test(x || '')))]
    .slice(0, MAX_IMAGES);

  const uploaded = await Promise.all(rawImages.map((src) => uploadRemoteToCloudinary(src)));
  const finalImages = rawImages.map((src, i) => uploaded[i] || src);
  const reuploaded = uploaded.some(Boolean);

  const partial = !content && finalImages.length === 0;
  return res.status(200).json({
    ok: true,
    platform,
    sourceUrl: finalUrl.toString(),
    title,
    content,
    author,
    postedAt,
    images: finalImages,
    thumbnail: finalImages[0] || '',
    reuploaded,
    partial,
  });
}
