/*
 * Sắp xếp bảng tin mạng xã hội theo thời gian (mới nhất lên trước), dùng chung cho mọi mục.
 *
 * - Bài lưu trong cơ sở dữ liệu: thời gian = ngày đăng gốc (`postedAt`), không có thì ngày tạo.
 * - Video TikTok: mã video là số "snowflake", 32 bit cao chính là mốc giây Unix lúc đăng. Nhờ vậy cả
 *   những video cũ chỉ có link (chưa nhập vào web) vẫn xếp đúng thứ tự mà không cần gọi TikTok.
 * - Bài Facebook chỉ có link `pfbid...` thì không suy ra được ngày: xếp sau các bài có ngày, giữ nguyên
 *   thứ tự trong danh sách gốc.
 */

const MIN_YEAR = 2016; // TikTok chưa có trước năm này
const MAX_YEAR = 2100;

/** Lấy mã video TikTok từ link dạng https://www.tiktok.com/@ten/video/123456789. */
export function tiktokVideoId(url) {
  const m = /tiktok\.com\/@[^/?#]+\/video\/(\d{15,22})(?:[/?#]|$)/i.exec(String(url || ''));
  return m ? m[1] : '';
}

/** Mã video TikTok -> thời điểm đăng (ISO). Link không phải TikTok hoặc mã lạ thì trả '' */
export function tiktokIdToIso(urlOrId) {
  const s = String(urlOrId || '');
  const id = /^\d{15,22}$/.test(s) ? s : tiktokVideoId(s);
  if (!id) return '';
  try {
    const seconds = Number(BigInt(id) >> 32n);
    const ms = seconds * 1000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    if (!Number.isFinite(ms) || y < MIN_YEAR || y > MAX_YEAR) return '';
    return d.toISOString();
  } catch {
    return '';
  }
}

/** Mốc thời gian (ms) của một bài; NaN nếu không biết. */
export function postTimeMs(post) {
  if (!post) return NaN;
  const raw = post.postedAt || post.createdAt || '';
  const t = raw ? new Date(raw).getTime() : NaN;
  if (Number.isFinite(t)) return t;
  if (post.platform === 'tiktok') {
    const iso = tiktokIdToIso(post.url);
    if (iso) return new Date(iso).getTime();
  }
  return NaN;
}

/**
 * Sắp xếp mới nhất lên trước. Bài không có mốc thời gian xếp cuối, giữ thứ tự ban đầu.
 * Không đổi mảng gốc.
 */
export function sortTimelineDesc(posts) {
  return (posts || [])
    .map((p, i) => ({ p, i, t: postTimeMs(p) }))
    .sort((a, b) => {
      const an = Number.isFinite(a.t);
      const bn = Number.isFinite(b.t);
      if (an && bn) return b.t - a.t || a.i - b.i;
      if (an) return -1;
      if (bn) return 1;
      return a.i - b.i;
    })
    .map((x) => x.p);
}

/** Điền `postedAt` suy ra từ mã video cho bài TikTok chưa có ngày (không ghi đè ngày có sẵn). */
export function withDerivedTime(post) {
  if (post && !post.postedAt && post.platform === 'tiktok') {
    const iso = tiktokIdToIso(post.url);
    if (iso) return { ...post, postedAt: iso, postedAtDerived: true };
  }
  return post;
}

/** Chuỗi nhận diện danh sách bài (id + lần sửa cuối), để biết lần tải mới có khác lần trước không. */
export function rowsSignature(rows) {
  return (rows || []).map((r) => `${r?.id || ''}:${r?.updated_at || r?.created_at || ''}:${r?.status || ''}`).join('|');
}
