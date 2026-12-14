#!/usr/bin/env node
/**
 * scripts/sync-fb-cloudinary.mjs
 * Khớp 100% bảng public.social_posts & hỗ trợ cả Cloudinary Unsigned Preset (ml_default) lẫn Signed API Key.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const DEFAULT_TIME_VN = '09:31:00+07:00';
const CLOUDINARY_FOLDER = 'ignisia-ptnk/social';
const CACHE_FILE = path.join(ROOT, '.cloudinary-social-cache.json');

// ---------------- 1. ĐỌC .env & THAM SỐ CLI ----------------

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key] && val) process.env[key] = val;
  }
}

loadEnvFile(path.join(ROOT, '.env.local'));
loadEnvFile(path.join(ROOT, '.env'));

function parseArgs(argv) {
  const opts = {
    input: path.join(ROOT, 'fb-json'),
    outJson: path.join(ROOT, 'data', 'fb-posts-clean-205.json'),
    outSql: path.join(ROOT, 'supabase', 'dot-11-fb-social-sync.sql'),
    dryRun: false,
    noDb: false,
    concurrency: 4,
    retries: 3,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' && argv[i + 1]) opts.input = path.resolve(argv[++i]);
    else if (a === '--out-json' && argv[i + 1]) opts.outJson = path.resolve(argv[++i]);
    else if (a === '--out-sql' && argv[i + 1]) opts.outSql = path.resolve(argv[++i]);
    else if (a === '--concurrency' && argv[i + 1]) opts.concurrency = Math.max(1, Number(argv[++i]) || 4);
    else if (a === '--retries' && argv[i + 1]) opts.retries = Math.max(1, Number(argv[++i]) || 3);
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--no-db') opts.noDb = true;
  }
  return opts;
}

// ---------------- 2. ĐỌC & LỌC TRÙNG DỮ LIỆU FACEBOOK ----------------

function collectJsonFiles(inputPath) {
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) return [inputPath];
  const entries = fs.readdirSync(inputPath)
    .filter((f) => f.endsWith('.json') && /^FB_Interactive/i.test(f))
    .sort();
  if (entries.length === 0) {
    throw new Error(`Không tìm thấy tệp FB_Interactive*.json trong: ${inputPath}`);
  }
  return entries.map((f) => path.join(inputPath, f));
}

function normalizeTextForHash(text) {
  return String(text || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}

function extractFbImageKey(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const u = new URL(url);
    const base = path.basename(u.pathname).replace(/\.[a-z0-9]+$/i, '');
    if (base && /\d{6,}_\d{6,}/.test(base)) return base;
    return crypto.createHash('sha1').update(`${u.origin}${u.pathname}`).digest('hex').slice(0, 20);
  } catch {
    return crypto.createHash('sha1').update(url).digest('hex').slice(0, 20);
  }
}

function dedupeImages(urls) {
  const seen = new Set();
  const out = [];
  for (const raw of urls || []) {
    if (!raw || typeof raw !== 'string') continue;
    const url = raw.trim();
    if (!/^https?:\/\//i.test(url)) continue;
    const key = extractFbImageKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url);
  }
  return out;
}

function isUsablePermalink(link) {
  const s = String(link || '').trim();
  if (!/^https?:\/\/(www\.|m\.|mbasic\.)?facebook\.com\//i.test(s)) return false;
  if (/^https?:\/\/(www\.)?facebook\.com\/(photo|watch|reel|ignisiaptnk)\/?$/i.test(s)) return false;
  return true;
}

function buildPostFingerprint(post) {
  const content = normalizeTextForHash(post.noi_dung || post.noi_dung_bai_chia_se || '');
  const imgs = Array.isArray(post.danh_sach_anh) ? post.danh_sach_anh : [];
  const firstImgKey = imgs.length > 0 ? extractFbImageKey(imgs[0]) : '';
  const link = String(post.link_bai_viet || '').trim();

  if (content.length >= 24) {
    return 'txt:' + crypto.createHash('sha1').update(content.slice(0, 240)).digest('hex');
  }
  if (isUsablePermalink(link)) return 'url:' + link.split('?')[0];
  if (firstImgKey) return 'img:' + firstImgKey;
  return 'raw:' + crypto.createHash('sha1').update(JSON.stringify(post)).digest('hex');
}

function mergeDuplicatePosts(existing, incoming) {
  const mergedImages = dedupeImages([
    ...(existing.danh_sach_anh || []),
    ...(incoming.danh_sach_anh || []),
  ]);
  const pickDate = parseValidTimestamp(existing) ? existing : incoming;
  const pickContent = (incoming.noi_dung || '').length > (existing.noi_dung || '').length
    ? incoming.noi_dung
    : existing.noi_dung;
  const pickLink = isUsablePermalink(existing.link_bai_viet)
    ? existing.link_bai_viet
    : (isUsablePermalink(incoming.link_bai_viet) ? incoming.link_bai_viet : existing.link_bai_viet);
  const pickComments = (incoming.danh_sach_binh_luan || []).length > (existing.danh_sach_binh_luan || []).length
    ? incoming.danh_sach_binh_luan
    : existing.danh_sach_binh_luan;

  return {
    ...existing,
    ngay_dang: pickDate.ngay_dang,
    ngay_hien_thi: pickDate.ngay_hien_thi,
    unix_timestamp: pickDate.unix_timestamp ?? existing.unix_timestamp ?? incoming.unix_timestamp,
    link_bai_viet: pickLink,
    noi_dung: pickContent,
    danh_sach_anh: mergedImages,
    so_luong_anh: mergedImages.length,
    danh_sach_binh_luan: pickComments || [],
    video: {
      co_video: Boolean(existing.video?.co_video || incoming.video?.co_video),
      danh_sach_video: Array.from(new Set([
        ...(existing.video?.danh_sach_video || []),
        ...(incoming.video?.danh_sach_video || []),
      ])),
    },
  };
}

// ---------------- 3. CHUẨN HÓA NGÀY GIỜ & BÌNH LUẬN ----------------

function parseValidTimestamp(post) {
  if (typeof post.unix_timestamp === 'number' && post.unix_timestamp > 1672531200 && post.unix_timestamp < 1830297600) {
    return { ms: post.unix_timestamp * 1000, hasTime: true, estimated: false };
  }
  const s = String(post.ngay_dang || post.ngay_hien_thi || '').trim();
  if (!s || /^https?:\/\//i.test(s) || /^\+\d+$/.test(s) || /không rõ/i.test(s)) return null;

  let m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) {
    const [, hh, mi, ss = '00', dd, mm, yyyy] = m;
    const ms = Date.parse(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}T${hh.padStart(2, '0')}:${mi}:${ss}+07:00`);
    if (!Number.isNaN(ms)) return { ms, hasTime: true, estimated: false };
  }
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, dd, mm, yyyy] = m;
    const ms = Date.parse(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}T${DEFAULT_TIME_VN}`);
    if (!Number.isNaN(ms)) return { ms, hasTime: false, estimated: false };
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const ms = Date.parse(s.includes('T') ? s : `${m[1]}-${m[2]}-${m[3]}T${DEFAULT_TIME_VN}`);
    if (!Number.isNaN(ms)) return { ms, hasTime: s.includes('T'), estimated: false };
  }
  return null;
}

function toVnIso(ms, forceDefaultTime = false) {
  const vnDate = new Date(ms + 7 * 3600 * 1000);
  const y = vnDate.getUTCFullYear();
  const m = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vnDate.getUTCDate()).padStart(2, '0');
  if (forceDefaultTime) return `${y}-${m}-${d}T${DEFAULT_TIME_VN}`;
  const hh = String(vnDate.getUTCHours()).padStart(2, '0');
  const mi = String(vnDate.getUTCMinutes()).padStart(2, '0');
  const ss = String(vnDate.getUTCSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mi}:${ss}+07:00`;
}

function normalizeFbComments(rawList) {
  const out = [];
  for (const c of Array.isArray(rawList) ? rawList : []) {
    if (out.length >= 500) break;
    const name = String(c?.ten_nguoi_binh_luan || c?.name || c?.author || '').trim().slice(0, 120);
    const text = String(c?.noi_dung || c?.text || c?.content || '').trim().slice(0, 2000);
    if (!name && !text) continue;
    out.push({
      name: name || 'Thành viên Facebook',
      text,
      time: String(c?.thoi_gian || c?.time || '').trim().slice(0, 80),
      avatar: '',
      at: String(c?.at || '').trim().slice(0, 40),
    });
  }
  while (out.length > 0 && Buffer.byteLength(JSON.stringify(out), 'utf8') > 380000) out.pop();
  return out;
}

function interpolateMissingDates(posts) {
  const parsed = posts.map((p) => parseValidTimestamp(p));
  for (let i = 0; i < posts.length; i++) {
    if (parsed[i]) continue;
    let prevIdx = -1;
    for (let j = i - 1; j >= 0; j--) if (parsed[j]) { prevIdx = j; break; }
    let nextIdx = -1;
    for (let j = i + 1; j < posts.length; j++) if (parsed[j]) { nextIdx = j; break; }

    let estMs;
    if (prevIdx !== -1 && nextIdx !== -1) {
      const ratio = (i - prevIdx) / (nextIdx - prevIdx);
      estMs = parsed[prevIdx].ms + ratio * (parsed[nextIdx].ms - parsed[prevIdx].ms);
    } else if (nextIdx !== -1) {
      estMs = parsed[nextIdx].ms + 1.5 * (nextIdx - i) * 86400 * 1000;
      const capNow = Date.parse('2026-12-12T09:31:00+07:00');
      if (estMs > capNow) estMs = capNow - i * 3600 * 1000;
    } else if (prevIdx !== -1) {
      estMs = parsed[prevIdx].ms - (i - prevIdx) * 3 * 86400 * 1000;
    } else {
      estMs = Date.parse('2025-01-01T09:31:00+07:00');
    }
    parsed[i] = { ms: estMs, hasTime: false, estimated: true };
  }

  return posts.map((post, idx) => {
    const info = parsed[idx];
    const isVideo = Boolean(
      post.video?.co_video ||
      (post.video?.danh_sach_video && post.video.danh_sach_video.length > 0) ||
      /\/(reel|videos)\//i.test(String(post.link_bai_viet || ''))
    );
    return {
      ...post,
      posted_at: toVnIso(info.ms, !info.hasTime),
      posted_at_estimated: info.estimated,
      platform: isVideo ? 'facebook_video' : 'facebook_post',
      danh_sach_anh: dedupeImages(post.danh_sach_anh || []),
      fb_comments: normalizeFbComments(post.danh_sach_binh_luan),
    };
  });
}

// ---------------- 4. TẢI ẢNH LÊN CLOUDINARY (UNSIGNED PRESET HOẶC SIGNED) ----------------

function loadCache() {
  if (!fs.existsSync(CACHE_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { return {}; }
}

function saveCache(cache) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

async function fetchImageBlob(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} khi tải ảnh gốc`);
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  return new Blob([await res.arrayBuffer()], { type: contentType });
}

async function uploadOneToCloudinary(url, key, cfg, retries) {
  const publicId = `fb_${key}`;
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const form = new FormData();
      try {
        const blob = await fetchImageBlob(url);
        form.append('file', blob, `${publicId}.jpg`);
      } catch {
        form.append('file', url);
      }

      if (cfg.mode === 'signed') {
        const timestamp = Math.floor(Date.now() / 1000);
        const signParams = {
          folder: CLOUDINARY_FOLDER,
          overwrite: 'false',
          public_id: publicId,
          timestamp,
          unique_filename: 'false',
        };
        const signature = signCloudinaryParams(signParams, cfg.apiSecret);
        form.append('api_key', cfg.apiKey);
        form.append('timestamp', String(timestamp));
        form.append('folder', CLOUDINARY_FOLDER);
        form.append('public_id', publicId);
        form.append('overwrite', 'false');
        form.append('unique_filename', 'false');
        form.append('signature', signature);
      } else {
        // Chế độ Unsigned Upload Preset (giống hệt api/extract-social.js)
        form.append('upload_preset', cfg.uploadPreset);
        form.append('folder', CLOUDINARY_FOLDER);
      }

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.secure_url) {
        throw new Error(data?.error?.message || `Cloudinary HTTP ${res.status}`);
      }
      return data.secure_url;
    } catch (err) {
      lastErr = err;
      if (/whitelisted for unsigned/i.test(err.message || '')) {
        throw new Error(
          `Upload preset "${cfg.uploadPreset}" chưa bật chế độ Unsigned trên Cloudinary. ` +
          `Vào Cloudinary → Settings → Upload → Upload presets bật Unsigned cho "${cfg.uploadPreset}", ` +
          `hoặc điền CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET vào .env.local.`,
          { cause: err }
        );
      }
      if (attempt < retries) await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastErr;
}

function resolveCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

  if (!cloudName || /^YOUR_/i.test(cloudName)) {
    throw new Error('Thiếu CLOUDINARY_CLOUD_NAME (hoặc VITE_CLOUDINARY_CLOUD_NAME) trong .env.local');
  }
  if (apiKey && apiSecret) {
    return { mode: 'signed', cloudName, apiKey, apiSecret };
  }
  if (uploadPreset && !/^YOUR_/i.test(uploadPreset)) {
    return { mode: 'unsigned', cloudName, uploadPreset };
  }
  throw new Error('Thiếu VITE_CLOUDINARY_UPLOAD_PRESET (hoặc bộ CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET) trong .env.local');
}

async function syncAllImages(posts, opts) {
  const uniqueMap = new Map();
  for (const p of posts) {
    for (const u of p.danh_sach_anh || []) {
      if (u.includes('res.cloudinary.com')) continue;
      const key = extractFbImageKey(u);
      if (!uniqueMap.has(key)) uniqueMap.set(key, u);
    }
  }
  console.log(`→ Tổng số ảnh duy nhất cần đồng bộ Cloudinary: ${uniqueMap.size}`);
  if (opts.dryRun || uniqueMap.size === 0) return { uploaded: 0, cached: 0, failed: 0 };

  const cfg = resolveCloudinaryConfig();
  console.log(`→ Chế độ tải lên Cloudinary: ${cfg.mode === 'signed' ? 'Signed API Key' : `Unsigned Preset (${cfg.uploadPreset})`} | Cloud: ${cfg.cloudName}`);

  const cache = loadCache();
  const entries = Array.from(uniqueMap.entries());
  const urlMap = new Map();
  let uploaded = 0, cached = 0, failed = 0, cursor = 0;
  let fatalErr = null;

  async function worker() {
    while (cursor < entries.length && !fatalErr) {
      const [key, origUrl] = entries[cursor++];
      if (cache[key]) {
        urlMap.set(key, cache[key]);
        cached++;
        continue;
      }
      try {
        const secureUrl = await uploadOneToCloudinary(origUrl, key, cfg, opts.retries);
        cache[key] = secureUrl;
        urlMap.set(key, secureUrl);
        uploaded++;
        if (uploaded % 15 === 0) {
          saveCache(cache);
          console.log(`  [${uploaded + cached + failed}/${entries.length}] Tải mới: ${uploaded} | Cache: ${cached} | Lỗi: ${failed}`);
        }
      } catch (err) {
        if (/bật chế độ Unsigned/i.test(err.message || '')) {
          fatalErr = err;
          return;
        }
        failed++;
        console.warn(`  [LỖI ảnh ${key}] ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: opts.concurrency }, () => worker()));
  saveCache(cache);
  if (fatalErr) throw fatalErr;

  for (const p of posts) {
    p.danh_sach_anh = (p.danh_sach_anh || []).map((u) => urlMap.get(extractFbImageKey(u)) || u);
    p.so_luong_anh = p.danh_sach_anh.length;
  }
  return { uploaded, cached, failed };
}

// ---------------- 5. ÁNH XẠ ĐÚNG CỘT public.social_posts ----------------

function sqlStr(v) {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

function buildSocialPostRows(posts) {
  const usedUrls = new Set();
  return posts.map((post, idx) => {
    const firstLine = String(post.noi_dung || '').split('\n').find((l) => l.trim()) || `Bài viết Ignisia PTNK #${idx + 1}`;
    const title = firstLine.trim().slice(0, 140);
    const hash = crypto
      .createHash('sha1')
      .update(normalizeTextForHash(post.noi_dung || `${post.posted_at}_${idx}`).slice(0, 240))
      .digest('hex')
      .slice(0, 16);

    let sourceUrl = isUsablePermalink(post.link_bai_viet)
      ? String(post.link_bai_viet).trim()
      : `https://www.facebook.com/ignisiaptnk#fb_${hash}`;
    if (usedUrls.has(sourceUrl)) {
      sourceUrl = `${sourceUrl.split('#')[0]}#fb_${hash}_${idx}`;
    }
    usedUrls.add(sourceUrl);

    const images = post.danh_sach_anh || [];
    return {
      platform: post.platform,
      source_url: sourceUrl,
      title,
      content: post.noi_dung || '',
      images,
      thumbnail_url: images[0] || null,
      author_name: post.tac_gia || 'Ignisia PTNK',
      posted_at: post.posted_at,
      imported: true,
      status: 'published',
      fb_comments: post.fb_comments || [],
    };
  });
}

function writeBackupSql(rows, outSqlPath) {
  fs.mkdirSync(path.dirname(outSqlPath), { recursive: true });
  const chunks = [
    '-- Auto-generated by scripts/sync-fb-cloudinary.mjs',
    `-- Khop 100% bang public.social_posts (${rows.length} bai viet)`,
    'BEGIN;',
    '',
  ];
  for (const r of rows) {
    chunks.push(
      `INSERT INTO public.social_posts (platform, source_url, title, content, images, thumbnail_url, author_name, posted_at, imported, status, fb_comments)`,
      `VALUES (${sqlStr(r.platform)}, ${sqlStr(r.source_url)}, ${sqlStr(r.title)}, ${sqlStr(r.content)}, ${sqlStr(JSON.stringify(r.images))}::jsonb, ${sqlStr(r.thumbnail_url)}, ${sqlStr(r.author_name)}, ${sqlStr(r.posted_at)}, true, 'published', ${sqlStr(JSON.stringify(r.fb_comments))}::jsonb)`,
      `ON CONFLICT (source_url) DO UPDATE SET`,
      `  platform = EXCLUDED.platform,`,
      `  title = EXCLUDED.title,`,
      `  content = EXCLUDED.content,`,
      `  images = EXCLUDED.images,`,
      `  thumbnail_url = EXCLUDED.thumbnail_url,`,
      `  posted_at = COALESCE(public.social_posts.posted_at, EXCLUDED.posted_at),`,
      `  fb_comments = CASE WHEN jsonb_array_length(EXCLUDED.fb_comments) > jsonb_array_length(public.social_posts.fb_comments) THEN EXCLUDED.fb_comments ELSE public.social_posts.fb_comments END,`,
      `  updated_at = now();`,
      ''
    );
  }
  chunks.push('COMMIT;', '');
  fs.writeFileSync(outSqlPath, chunks.join('\n'), 'utf8');
}

async function upsertSupabase(rows) {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    console.log('→ Chưa có SUPABASE_SERVICE_ROLE_KEY nên không ghi thẳng DB. Hãy chạy tệp SQL dự phòng trên Supabase SQL Editor.');
    return;
  }
  const batchSize = 35;
  let total = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const res = await fetch(`${supabaseUrl}/rest/v1/social_posts?on_conflict=source_url`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Prefer': 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      throw new Error(`Supabase upsert lỗi (batch ${i}): HTTP ${res.status} - ${await res.text()}`);
    }
    total += batch.length;
  }
  console.log(`✓ Đã đồng bộ trực tiếp ${total} bài viết lên bảng public.social_posts.`);
}

// ---------------- 6. ĐIỂM CHẠY CHÍNH ----------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const files = collectJsonFiles(opts.input);
  console.log(`Tìm thấy ${files.length} tệp JSON Facebook nguồn.`);

  const rawAll = [];
  for (const file of files) {
    const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(arr)) {
      console.log(`  - ${path.basename(file)}: ${arr.length} bài thô`);
      rawAll.push(...arr);
    }
  }

  const dedupMap = new Map();
  for (const post of rawAll) {
    const fp = buildPostFingerprint(post);
    if (!dedupMap.has(fp)) {
      dedupMap.set(fp, { ...post, danh_sach_anh: dedupeImages(post.danh_sach_anh || []) });
    } else {
      dedupMap.set(fp, mergeDuplicatePosts(dedupMap.get(fp), post));
    }
  }

  const deduped = Array.from(dedupMap.values());
  console.log(`✓ Sau lọc trùng: ${rawAll.length} → ${deduped.length} bài viết (giữ 100% ảnh mỗi bài).`);

  const normalized = interpolateMissingDates(deduped);
  const imgStats = await syncAllImages(normalized, opts);
  console.log(`✓ Ảnh Cloudinary: tải mới ${imgStats.uploaded} | cache ${imgStats.cached} | lỗi ${imgStats.failed}.`);

  fs.mkdirSync(path.dirname(opts.outJson), { recursive: true });
  fs.writeFileSync(opts.outJson, JSON.stringify(normalized, null, 2), 'utf8');
  console.log(`✓ Đã xuất JSON sạch: ${opts.outJson}`);

  const dbRows = buildSocialPostRows(normalized);
  writeBackupSql(dbRows, opts.outSql);
  console.log(`✓ Đã xuất SQL dự phòng: ${opts.outSql}`);

  if (!opts.dryRun && !opts.noDb) {
    await upsertSupabase(dbRows);
  }
}

main().catch((err) => {
  console.error('✗ Lỗi thực thi sync-fb-cloudinary:', err.message);
  process.exit(1);
});