// Lọc bài Facebook bị TRÙNG trên bảng tin. Cùng quy tắc với supabase/dot-14c-an-bai-trung.sql:
//   1. 45 ký tự chữ-số đầu của nội dung giống nhau (bỏ dấu câu, emoji, khoảng trắng; không phân biệt hoa thường), tối thiểu 20 ký tự;
//   2. độ dài nội dung chênh nhau không quá 12 ký tự;
//   3. ngày đăng chênh nhau không quá 60 ngày (ngày trong tệp JSON hay là ngày sửa cuối nên có thể lệch vài tuần).
// Chỉ so bài Facebook (post và video). TikTok không có chữ, bài "Tin từ CLB" do người viết thẳng trên web nên không bao giờ coi là trùng.
// Module thuần (không React, không DOM) để dùng được cả ở trình duyệt, ở api/sync-social.js và trong kiểm thử.

export const MIN_FINGERPRINT = 20;
export const MAX_LEN_DIFF = 12;
export const MAX_DAYS_APART = 60;
const FINGERPRINT_CHARS = 45;
const DAY_MS = 86400000;

/** Link giả do lần nhập từ tệp JSON tạo ra (không dẫn tới đúng bài), dạng https://www.facebook.com/<trang>#fb_<mã>. */
export function isSyntheticUrl(url) {
  return /#fb_[0-9a-f]+$/i.test(String(url ?? ''));
}

/** Dấu vân tay nội dung: chỉ giữ chữ và số, hạ chữ thường, lấy 45 ký tự đầu. */
export function contentFingerprint(text) {
  const kept = String(text ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
  return Array.from(kept).slice(0, FINGERPRINT_CHARS).join('');
}

function isFacebook(p) {
  return p && (p.platform === 'facebook_post' || p.platform === 'facebook_video');
}

function timeMs(p) {
  const t = Date.parse(p?.postedAt ?? p?.posted_at ?? '');
  return Number.isFinite(t) ? t : NaN;
}

function textOf(p) {
  return String(p?.content ?? '');
}

function imageCount(p) {
  return Array.isArray(p?.images) ? p.images.length : 0;
}

/** Hai bài (đã cùng dấu vân tay) có đủ giống để coi là một bài không? */
export function looksSamePost(a, b) {
  if (!isFacebook(a) || !isFacebook(b)) return false;
  const fa = contentFingerprint(textOf(a));
  if (fa.length < MIN_FINGERPRINT || fa !== contentFingerprint(textOf(b))) return false;
  if (Math.abs(Array.from(textOf(a)).length - Array.from(textOf(b)).length) > MAX_LEN_DIFF) return false;
  const ta = timeMs(a);
  const tb = timeMs(b);
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return false; // thiếu ngày thì không dám kết luận trùng
  return Math.abs(ta - tb) <= MAX_DAYS_APART * DAY_MS;
}

// Bản giữ lại: link thật hơn link giả, rồi nhiều ảnh hơn, rồi nhập sớm hơn, cuối cùng theo mã cho ổn định.
function compareKeep(a, b) {
  const sa = isSyntheticUrl(a.url ?? a.source_url) ? 1 : 0;
  const sb = isSyntheticUrl(b.url ?? b.source_url) ? 1 : 0;
  if (sa !== sb) return sa - sb;
  if (imageCount(a) !== imageCount(b)) return imageCount(b) - imageCount(a);
  const ca = Date.parse(a.createdAt ?? a.created_at ?? '') || 0;
  const cb = Date.parse(b.createdAt ?? b.created_at ?? '') || 0;
  if (ca !== cb) return ca - cb;
  return String(a.dbId ?? a.id ?? '').localeCompare(String(b.dbId ?? b.id ?? ''));
}

/**
 * Tách danh sách bài thành bài giữ lại và bài trùng (giữ nguyên thứ tự gốc của bài giữ lại).
 * Không sửa dữ liệu đầu vào. `dropped` là danh sách { post, keeper }.
 */
export function dedupePosts(posts) {
  const list = Array.isArray(posts) ? posts : [];
  const groups = new Map();
  list.forEach((p) => {
    if (!isFacebook(p)) return;
    const fp = contentFingerprint(textOf(p));
    if (fp.length < MIN_FINGERPRINT) return;
    if (!groups.has(fp)) groups.set(fp, []);
    groups.get(fp).push(p);
  });
  const drop = new Map(); // bài trùng -> bài giữ lại
  groups.forEach((members) => {
    if (members.length < 2) return;
    const sorted = [...members].sort(compareKeep);
    const keepers = [];
    sorted.forEach((p) => {
      const keeper = keepers.find((k) => looksSamePost(k, p));
      if (keeper) drop.set(p, keeper);
      else keepers.push(p);
    });
  });
  return {
    kept: list.filter((p) => !drop.has(p)),
    dropped: [...drop.entries()].map(([post, keeper]) => ({ post, keeper })),
  };
}

/** Bài sắp nhập (ví dụ từ Facebook Graph) có trùng bài nào đã có trong cơ sở dữ liệu không? */
export function duplicatesExisting(candidate, existing) {
  const list = Array.isArray(existing) ? existing : [];
  return list.some((e) => looksSamePost(candidate, e));
}
