/*
 * /api/sync-social  —  tự kéo bài mới từ Facebook và TikTok về bảng `social_posts` để bảng tin luôn mới.
 *
 * Ai gọi: trang Bảng tin gọi một lần khi mở và 5 phút một lần khi tab đang mở (không cần đăng nhập, chỉ thêm
 *         bài CÓ THẬT của chính trang CLB, có giới hạn tần suất). Có thể gọi thêm từ cron bằng
 *         "Authorization: Bearer <CRON_SECRET>" để bỏ qua giới hạn.
 *
 * Nguồn bài (đặt trong Vercel, Settings, Environment Variables; chỉ ghi tên biến ở đây, không ghi giá trị):
 *   1) Facebook Graph API (đầy đủ chữ và ảnh, đáng tin nhất):  FB_PAGE_ID  +  FB_PAGE_TOKEN (mã truy cập Trang)
 *   2) Nguồn cấp RSS/Atom bất kỳ (RSS.app, RSSHub, Zapier...):   FACEBOOK_RSS_URL  và/hoặc  TIKTOK_RSS_URL
 *      TikTok không có cách đọc công khai chính thức, nên TikTok đi bằng RSS (tùy chọn TIKTOK_HANDLE, mặc định ignisia.ptnk_).
 *   Cần thêm để ghi vào cơ sở dữ liệu: SUPABASE_URL (hoặc VITE_SUPABASE_URL) và SUPABASE_SERVICE_ROLE_KEY.
 *   Ảnh chép sang Cloudinary (link ảnh Facebook hết hạn sau ít ngày) khi có VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET.
 *
 * Nguyên tắc:
 *   - Chỉ THÊM bài mới (theo link gốc). Bài đã có, kể cả bài quản trị viên đã sửa, không bao giờ bị ghi đè.
 *   - Không cấu hình nguồn nào thì trả { configured: false } ngay, trang web sẽ ngừng gọi trong phiên đó.
 *   - Một nguồn lỗi không làm hỏng nguồn khác. Phản hồi không chứa khóa, mã truy cập hay địa chỉ có mã.
 */
import crypto from 'node:crypto';
import { dedupePosts, duplicatesExisting } from '../src/lib/socialDedupe.js';

const THROTTLE_MS = 5 * 60 * 1000; // gọi dồn dập từ trang web chỉ chạy thật tối đa 5 phút một lần
const FORCE_MIN_MS = 30 * 1000; // gọi bằng CRON_SECRET: tối thiểu 30 giây giữa hai lần
const DEFAULT_BUDGET_MS = 8000; // hàm Vercel mặc định chỉ được chạy vài giây
const MAX_NEW_PER_RUN = 6; // mỗi lần chỉ thêm tối đa số bài này (đủ kịp chép ảnh); phần còn lại để lần sau
const MAX_IMAGES = 20; // một bài tối đa 20 ảnh: đủ cho album thật, không để một bài làm đầy bộ nhớ và hạn mức Cloudinary
const MAX_TEXT = 5000;
const GRAPH_LIMIT = 25;
const FETCH_TIMEOUT_MS = 6000;

/* ------------------------------------------------------------------ tiện ích dùng chung */

export function safeHttpUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function httpsUrl(value) {
  const href = safeHttpUrl(value);
  return href.startsWith('https://') ? href : '';
}

// PHẢI giống hệt normalizeSourceUrl trong src/lib/socialUtil.js (tests/socialSync.test.mjs kiểm tra điều này).
const KEEP_PARAMS = ['v', 'story_fbid', 'id', 'fbid', 'set'];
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

export function detectPlatform(url) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  const u = new URL(href);
  const host = u.hostname.toLowerCase();
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'tiktok';
  if (host === 'fb.watch') return 'facebook_video';
  if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com' || host.endsWith('.fb.com')) {
    const p = u.pathname.toLowerCase();
    if (/\/(videos?|reels?|watch)(\/|$)/.test(p) || u.searchParams.has('v')) return 'facebook_video';
    return 'facebook_post';
  }
  return null;
}

/** Mã video TikTok là số snowflake: 32 bit cao là mốc giây Unix lúc đăng. */
export function tiktokIdToIso(url) {
  const m = /tiktok\.com\/@[^/?#]+\/video\/(\d{15,22})(?:[/?#]|$)/i.exec(String(url || ''));
  if (!m) return '';
  try {
    const ms = Number(BigInt(m[1]) >> 32n) * 1000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    return Number.isFinite(ms) && y >= 2016 && y <= 2100 ? d.toISOString() : '';
  } catch {
    return '';
  }
}

function isoOrEmpty(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? d.toISOString() : '';
}

function uniqueHttps(list, max = MAX_IMAGES) {
  const seen = new Set();
  const out = [];
  for (const v of list) {
    const u = httpsUrl(v);
    if (u && !seen.has(u)) {
      seen.add(u);
      out.push(u);
      if (out.length >= max) break;
    }
  }
  return out;
}

function clip(text, max = MAX_TEXT) {
  const t = String(text || '').replace(/\r\n?/g, '\n').trim();
  return t.length > max ? t.slice(0, max) : t;
}

function isValidSecret(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/* ------------------------------------------------------------------ Facebook Graph API */

/**
 * Một bài của /{page-id}/published_posts -> bài chuẩn của web. Trả null nếu bài không có chữ lẫn ảnh
 * (ví dụ thông báo đổi ảnh bìa) hoặc không có link.
 */
export function mapGraphPost(p) {
  if (!p || typeof p !== 'object') return null;
  const url = httpsUrl(p.permalink_url) || (p.id ? httpsUrl(`https://www.facebook.com/${encodeURIComponent(String(p.id))}`) : '');
  if (!url) return null;
  const att = p.attachments && Array.isArray(p.attachments.data) ? p.attachments.data[0] : null;
  const mediaType = String(att?.media_type || '').toLowerCase();
  const statusType = String(p.status_type || '').toLowerCase();
  const isVideo = mediaType === 'video' || statusType.includes('video') || detectPlatform(url) === 'facebook_video';

  const imgs = [];
  const subs = att?.subattachments?.data;
  if (Array.isArray(subs)) subs.forEach((s) => imgs.push(s?.media?.image?.src));
  if (att?.media?.image?.src) imgs.push(att.media.image.src);
  if (p.full_picture) imgs.push(p.full_picture);
  const images = uniqueHttps(imgs);

  const content = clip(p.message || p.story || '');
  if (!content && images.length === 0 && !isVideo) return null;
  return {
    platform: isVideo ? 'facebook_video' : 'facebook_post',
    url,
    title: '',
    content,
    images,
    postedAt: isoOrEmpty(p.created_time),
  };
}

async function fetchJson(fetchImpl, url, init = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, { ...init, signal: ctrl ? ctrl.signal : undefined });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, ok: res.ok, json, text };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchFacebookGraph(env, fetchImpl) {
  const pageId = String(env.FB_PAGE_ID || '').trim();
  const token = String(env.FB_PAGE_TOKEN || '').trim();
  if (!/^[A-Za-z0-9_.-]+$/.test(pageId)) return { items: [], status: 'bad_page_id' };
  const version = /^v\d+\.\d+$/.test(String(env.FB_GRAPH_VERSION || '')) ? env.FB_GRAPH_VERSION : 'v21.0';
  const fields = 'id,message,story,created_time,permalink_url,full_picture,status_type,attachments{media_type,media,url,subattachments{media,type,url}}';
  const qs = new URLSearchParams({ fields, limit: String(GRAPH_LIMIT), access_token: token });
  const r = await fetchJson(fetchImpl, `https://graph.facebook.com/${version}/${pageId}/published_posts?${qs.toString()}`);
  if (!r.ok || !r.json || r.json.error) {
    const code = r.json?.error?.code;
    return { items: [], status: code ? `graph_error_${code}` : `graph_http_${r.status}` };
  }
  const items = (Array.isArray(r.json.data) ? r.json.data : []).map(mapGraphPost).filter(Boolean);
  return { items, status: 'ok' };
}

/* ------------------------------------------------------------------ RSS / Atom */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decodeEntities(s) {
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g) => {
    const k = g.toLowerCase();
    if (k[0] === '#') {
      const code = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return m;
      try {
        return String.fromCodePoint(code);
      } catch {
        return m;
      }
    }
    return Object.prototype.hasOwnProperty.call(ENTITIES, k) ? ENTITIES[k] : m;
  });
}

function unwrapCdata(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

/** Nội dung có thể là HTML thật hoặc HTML bị mã hóa thành &lt;p&gt; (RSS thường làm vậy). */
function normalizeHtml(raw) {
  let t = unwrapCdata(raw);
  if (!/<[a-z!/]/i.test(t) && /&lt;/i.test(t)) t = decodeEntities(t);
  return t;
}

function htmlToText(raw) {
  const html = normalizeHtml(raw)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(html)
    .replace(/[ \t\u00a0]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function tagText(block, name) {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(block);
  return m ? m[1] : '';
}

function attrValues(block, tag, attr) {
  const out = [];
  const re = new RegExp(`<${tag}\\b[^>]*?\\b${attr}=["']([^"']+)["']`, 'gi');
  let m;
  while ((m = re.exec(block))) out.push(decodeEntities(m[1]));
  return out;
}

function feedLink(block) {
  const plain = decodeEntities(unwrapCdata(tagText(block, 'link'))).trim();
  if (/^https?:\/\//i.test(plain)) return plain;
  // Atom: <link rel="alternate" href="..."/>
  const links = [...block.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const alt = links.find((l) => !/\brel=["'](?!alternate)/i.test(l) && /\bhref=/i.test(l)) || links.find((l) => /\bhref=/i.test(l));
  if (alt) {
    const h = /\bhref=["']([^"']+)["']/i.exec(alt);
    if (h) return decodeEntities(h[1]);
  }
  const guid = decodeEntities(unwrapCdata(tagText(block, 'guid'))).trim();
  return /^https?:\/\//i.test(guid) ? guid : '';
}

/**
 * Đọc RSS 2.0 hoặc Atom. `accept(platform, url)` quyết định giữ mục nào (trả true để giữ).
 * Mục nào không đọc được thì bỏ qua, không làm hỏng cả nguồn.
 */
export function parseFeedXml(xml, accept = () => true) {
  const text = String(xml || '');
  const blocks = [...text.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]).slice(0, 60);
  const out = [];
  for (const block of blocks) {
    try {
      const link = feedLink(block);
      const url = httpsUrl(link);
      const platform = detectPlatform(url);
      if (!url || !platform || !accept(platform, url)) continue;

      const title = htmlToText(tagText(block, 'title'));
      const descRaw =
        tagText(block, 'content:encoded') || tagText(block, 'description') || tagText(block, 'content') || tagText(block, 'summary');
      const body = htmlToText(descRaw);
      const content = clip(body || title);

      const html = normalizeHtml(descRaw);
      const imgs = [
        ...attrValues(block, 'media:content', 'url'),
        ...attrValues(block, 'media:thumbnail', 'url'),
        ...attrValues(block, 'enclosure', 'url'),
        ...attrValues(html, 'img', 'src'),
      ];
      const images = uniqueHttps(imgs);

      const when =
        isoOrEmpty(decodeEntities(unwrapCdata(tagText(block, 'pubDate'))).trim()) ||
        isoOrEmpty(decodeEntities(unwrapCdata(tagText(block, 'published'))).trim()) ||
        isoOrEmpty(decodeEntities(unwrapCdata(tagText(block, 'dc:date'))).trim()) ||
        isoOrEmpty(decodeEntities(unwrapCdata(tagText(block, 'updated'))).trim()) ||
        (platform === 'tiktok' ? tiktokIdToIso(url) : '');
      if (!content && images.length === 0 && platform === 'facebook_post') continue;
      out.push({ platform, url, title: '', content, images, postedAt: when });
    } catch {
      /* bỏ qua mục lỗi */
    }
  }
  return out;
}

async function fetchRss(env, fetchImpl, which) {
  const raw = which === 'tiktok' ? env.TIKTOK_RSS_URL : env.FACEBOOK_RSS_URL;
  const feedUrl = httpsUrl(String(raw || '').trim());
  if (!feedUrl) return { items: [], status: 'bad_feed_url' };
  const handle = String(env.TIKTOK_HANDLE || 'ignisia.ptnk_').replace(/^@/, '').toLowerCase();
  const accept =
    which === 'tiktok'
      ? (platform, url) => platform === 'tiktok' && url.toLowerCase().includes(`/@${handle}/video/`)
      : (platform) => platform === 'facebook_post' || platform === 'facebook_video';
  const r = await fetchJson(fetchImpl, feedUrl, { headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' } });
  if (!r.ok || !r.text) return { items: [], status: `feed_http_${r.status}` };
  return { items: parseFeedXml(r.text, accept), status: 'ok' };
}

/* ------------------------------------------------------------------ Cloudinary + Supabase */

/** Nhờ Cloudinary tự tải ảnh từ link (không phải qua máy chủ này). Lỗi thì giữ link gốc. */
async function rehostImage(env, fetchImpl, url, deadline) {
  const cloud = String(env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const preset = String(env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (!cloud || !preset || /res\.cloudinary\.com/i.test(url)) return url;
  const left = deadline - Date.now();
  if (left < 1500) return url;
  try {
    const body = new URLSearchParams({ file: url, upload_preset: preset, folder: 'ignisia-ptnk/social' });
    const r = await fetchJson(
      fetchImpl,
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() },
      Math.min(6000, left)
    );
    const out = httpsUrl(r.json?.secure_url);
    return r.ok && out ? out : url;
  } catch {
    return url;
  }
}

async function rehostAll(env, fetchImpl, urls, deadline) {
  const out = new Array(urls.length);
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const i = next;
      next += 1;
      // eslint-disable-next-line no-await-in-loop
      out[i] = await rehostImage(env, fetchImpl, urls[i], deadline);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, urls.length) }, worker));
  return out;
}

function supabaseConfig(env) {
  const url = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return url && key ? { url, key } : null;
}

function sbHeaders(cfg, extra = {}) {
  return { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json', ...extra };
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

async function existingUrls(cfg, fetchImpl, urls) {
  const have = new Set();
  for (const part of chunk(urls, 40)) {
    const list = part.map((u) => `"${u.replace(/(["\\])/g, '\\$1')}"`).join(',');
    const qs = new URLSearchParams({ select: 'source_url', source_url: `in.(${list})` });
    // eslint-disable-next-line no-await-in-loop
    const r = await fetchJson(fetchImpl, `${cfg.url}/rest/v1/social_posts?${qs.toString()}`, { headers: sbHeaders(cfg) });
    if (!r.ok || !Array.isArray(r.json)) throw new Error(`db_read_${r.status}`);
    r.json.forEach((row) => row?.source_url && have.add(row.source_url));
  }
  return have;
}

// Bài Facebook đã có trong cơ sở dữ liệu (cả bài đang ẩn, vì khóa service role bỏ qua RLS) để so trùng nội dung.
// Lỗi đọc thì trả rỗng: thà thêm một bài có thể trùng còn hơn chặn cả đợt nhập (trùng sẽ được lọc ở bảng tin và dot-14c).
async function recentFacebookPosts(cfg, fetchImpl) {
  try {
    const qs = new URLSearchParams({
      select: 'platform,content,posted_at,images,source_url',
      platform: 'in.(facebook_post,facebook_video)',
      order: 'posted_at.desc.nullslast',
      limit: '600',
    });
    const r = await fetchJson(fetchImpl, `${cfg.url}/rest/v1/social_posts?${qs.toString()}`, { headers: sbHeaders(cfg) });
    return r.ok && Array.isArray(r.json) ? r.json : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ luồng chính */

const state = { lastRun: 0, lastResult: null, running: null };
export function __resetForTests() {
  state.lastRun = 0;
  state.lastResult = null;
  state.running = null;
}

export function configuredSources(env) {
  const list = [];
  if (String(env.FB_PAGE_ID || '').trim() && String(env.FB_PAGE_TOKEN || '').trim()) list.push('facebook_graph');
  if (String(env.FACEBOOK_RSS_URL || '').trim()) list.push('facebook_rss');
  if (String(env.TIKTOK_RSS_URL || '').trim()) list.push('tiktok_rss');
  return list;
}

async function doSync(env, fetchImpl) {
  const sources = configuredSources(env);
  if (sources.length === 0) return { ok: true, configured: false, inserted: 0 };
  const cfg = supabaseConfig(env);
  if (!cfg) return { ok: false, configured: true, inserted: 0, error: 'missing_supabase_env' };

  const budget = Number(env.SOCIAL_SYNC_BUDGET_MS) > 0 ? Number(env.SOCIAL_SYNC_BUDGET_MS) : DEFAULT_BUDGET_MS;
  const deadline = Date.now() + budget;

  const jobs = {
    facebook_graph: () => fetchFacebookGraph(env, fetchImpl),
    facebook_rss: () => fetchRss(env, fetchImpl, 'facebook'),
    tiktok_rss: () => fetchRss(env, fetchImpl, 'tiktok'),
  };
  const settled = await Promise.allSettled(sources.map((s) => jobs[s]()));
  const report = {};
  const byUrl = new Map();
  settled.forEach((res, i) => {
    const name = sources[i];
    if (res.status !== 'fulfilled') {
      report[name] = 'error';
      return;
    }
    report[name] = res.value.status;
    for (const item of res.value.items) {
      const norm = normalizeSourceUrl(item.url);
      if (norm && !byUrl.has(norm)) byUrl.set(norm, { ...item, url: norm });
    }
  });

  const all = [...byUrl.values()];
  if (all.length === 0) return { ok: true, configured: true, inserted: 0, checked: 0, sources: report };

  let have;
  try {
    have = await existingUrls(cfg, fetchImpl, all.map((x) => x.url));
  } catch (e) {
    return { ok: false, configured: true, inserted: 0, checked: all.length, sources: report, error: String(e?.message || 'db_read_error').slice(0, 40) };
  }
  const notYet = all.filter((x) => !have.has(x.url));
  // Bỏ bài trùng NỘI DUNG với bài đã có (cùng một bài nhưng link khác dạng, ví dụ link giả #fb_ của lần nhập từ tệp JSON)
  // và bài trùng nhau ngay trong đợt này.
  const stored = notYet.some((x) => x.platform === 'facebook_post' || x.platform === 'facebook_video')
    ? await recentFacebookPosts(cfg, fetchImpl)
    : [];
  const unique = dedupePosts(notYet).kept.filter((x) => !duplicatesExisting(x, stored));
  const skippedDuplicates = notYet.length - unique.length;
  const fresh = unique
    .sort((a, b) => (Date.parse(b.postedAt) || 0) - (Date.parse(a.postedAt) || 0))
    .slice(0, MAX_NEW_PER_RUN);
  if (fresh.length === 0) return { ok: true, configured: true, inserted: 0, checked: all.length, skippedDuplicates, sources: report };

  const cloudOn = Boolean(String(env.VITE_CLOUDINARY_CLOUD_NAME || '').trim() && String(env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim());
  const rows = [];
  let postponed = 0;
  for (const item of fresh) {
    // Có Cloudinary mà hết thời gian chép ảnh thì hoãn bài này sang lần sau (để ảnh được chép đúng), đừng lưu link ảnh sắp hết hạn.
    if (cloudOn && item.images.length > 0 && deadline - Date.now() < 2500) {
      postponed += 1;
      continue;
    }
    // eslint-disable-next-line no-await-in-loop
    const images = item.images.length ? await rehostAll(env, fetchImpl, item.images, deadline) : [];
    rows.push({
      platform: item.platform,
      source_url: item.url,
      title: item.title || null,
      content: item.content || null,
      images,
      thumbnail_url: images[0] || null,
      author_name: 'Ignisia PTNK',
      posted_at: item.postedAt || null,
      imported: Boolean(item.content || images.length),
    });
  }
  if (rows.length === 0) return { ok: true, configured: true, inserted: 0, checked: all.length, postponed, sources: report };

  const qs = new URLSearchParams({ on_conflict: 'source_url', select: 'id' });
  const ins = await fetchJson(fetchImpl, `${cfg.url}/rest/v1/social_posts?${qs.toString()}`, {
    method: 'POST',
    headers: sbHeaders(cfg, { Prefer: 'resolution=ignore-duplicates,return=representation' }),
    body: JSON.stringify(rows),
  });
  if (!ins.ok) {
    return { ok: false, configured: true, inserted: 0, checked: all.length, sources: report, error: `db_write_${ins.status}` };
  }
  const inserted = Array.isArray(ins.json) ? ins.json.length : rows.length;
  return { ok: true, configured: true, inserted, checked: all.length, postponed, sources: report };
}

/**
 * Chạy một lượt đồng bộ. `force` (gọi bằng CRON_SECRET) chỉ bị giới hạn 30 giây; còn lại 5 phút.
 * Nhiều lời gọi cùng lúc dùng chung một lượt chạy.
 */
export async function runSync({ env = process.env, fetchImpl = globalThis.fetch, now = Date.now(), force = false } = {}) {
  if (state.running) return state.running;
  const gap = force ? FORCE_MIN_MS : THROTTLE_MS;
  if (state.lastResult && now - state.lastRun < gap) {
    return { ...state.lastResult, inserted: 0, skipped: 'throttled' };
  }
  state.running = (async () => {
    try {
      const result = await doSync(env, fetchImpl);
      // Chưa cấu hình thì không cần nhớ lâu; còn lại nhớ để giới hạn tần suất.
      state.lastRun = now;
      state.lastResult = result;
      return result;
    } catch {
      const result = { ok: false, configured: true, inserted: 0, error: 'sync_failed' };
      state.lastRun = now;
      state.lastResult = result;
      return result;
    } finally {
      state.running = null;
    }
  })();
  return state.running;
}

/**
 * Chỉ nhận lời gọi từ chính trang web (cùng tên miền, hoặc tên miền khai trong ALLOWED_ORIGINS).
 * Lời gọi mang đúng CRON_SECRET (cron, GitHub Actions) được bỏ qua bước này.
 */
export function isAllowedOrigin(req, env = process.env) {
  const headers = req?.headers || {};
  const host = String(headers.host || '').toLowerCase();
  const origin = String(headers.origin || '').toLowerCase();
  const referer = String(headers.referer || '').toLowerCase();
  const extra = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().toLowerCase())
    .filter(Boolean);
  const matches = (rawUrl) => {
    if (!rawUrl) return false;
    try {
      const parsed = new URL(rawUrl);
      if (host && parsed.host.toLowerCase() === host) return true;
      return extra.includes(parsed.origin.toLowerCase());
    } catch {
      return false;
    }
  };
  if (origin) return matches(origin);
  if (referer) return matches(referer);
  return false;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }
  const authHeader = String(req.headers?.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const force = isValidSecret(bearer, String(process.env.CRON_SECRET || '').trim());
  if (!force && !isAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, error: 'Truy cập không hợp lệ.' });
  }
  const result = await runSync({ force });
  return res.status(200).json(result);
}
