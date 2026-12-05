import { isValidIsoDate } from './time';

/**
 * Sắp xếp theo thời gian cho chiến dịch / workshop, thời khóa biểu, thông báo nội bộ và bài mạng xã hội.
 * Mọi hàm đều không sửa mảng gốc và giữ nguyên thứ tự cũ khi hai mục bằng nhau (ổn định).
 */

const MS_VN_OFFSET = 7 * 60 * 60 * 1000;

function createdAtMs(item) {
  const t = Date.parse(item?.createdAt || '');
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Chiến dịch + workshop:
 *  - Nhóm 0: có "Ngày diễn ra" từ hôm nay trở đi, ngày gần nhất lên trước.
 *  - Nhóm 1: không có ngày diễn ra (chiến dịch thường, ấn phẩm), mới đăng lên trước.
 *  - Nhóm 2: đã diễn ra, mới nhất lên trước.
 */
export function sortCampaignsByTime(list, todayIso) {
  if (!Array.isArray(list)) return [];
  const today = isValidIsoDate(todayIso) ? todayIso : '';
  const rows = list.map((item, index) => {
    const ev = item && isValidIsoDate(item.eventDate) ? item.eventDate : '';
    let group = 1;
    if (ev) group = today && ev < today ? 2 : 0;
    return { item, index, ev, group, created: createdAtMs(item) };
  });
  rows.sort((a, b) => {
    if (a.group !== b.group) return a.group - b.group;
    if (a.group === 0 && a.ev !== b.ev) return a.ev < b.ev ? -1 : 1;
    if (a.group === 2 && a.ev !== b.ev) return a.ev < b.ev ? 1 : -1;
    if (a.created !== b.created) return b.created - a.created;
    return a.index - b.index;
  });
  return rows.map((r) => r.item);
}

/** Thời khóa biểu CLB: ngày sớm lên trước, cùng ngày thì theo giờ bắt đầu. */
export function sortScheduleItems(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const da = a.item?.date || '';
      const db = b.item?.date || '';
      if (da !== db) return da < db ? -1 : 1;
      const ta = a.item?.startTime || '';
      const tb = b.item?.startTime || '';
      if (ta !== tb) return ta < tb ? -1 : 1;
      return a.index - b.index;
    })
    .map((r) => r.item);
}

/**
 * Thời điểm của một thông báo nội bộ, tính bằng mili giây (0 nếu không đọc được).
 * Ưu tiên mã `ann-<mili giây>`, sau đó là "YYYY-MM-DD • HH:mm" (giờ Việt Nam) hoặc "dd/mm/yyyy".
 */
export function postTimeValue(post) {
  if (!post) return 0;
  const idMatch = /^ann-(\d{10,})$/.exec(String(post.id || ''));
  if (idMatch) return Number(idMatch[1]);
  const raw = String(post.createdAt || '').trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:\s*[•·]\s*(\d{1,2}):(\d{2}))?/.exec(raw);
  if (iso) {
    const [, y, m, d, hh = '0', mm = '0'] = iso;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)) - MS_VN_OFFSET;
  }
  const vn = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*[•·]?\s*(\d{1,2}):(\d{2}))?/.exec(raw);
  if (vn) {
    const [, d, m, y, hh = '0', mm = '0'] = vn;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)) - MS_VN_OFFSET;
  }
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** Thông báo nội bộ: ghim lên đầu, còn lại mới nhất lên trước. */
export function sortAnnouncements(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item, index) => ({ item, index, t: postTimeValue(item) }))
    .sort((a, b) => {
      const pa = a.item?.pinned ? 1 : 0;
      const pb = b.item?.pinned ? 1 : 0;
      if (pa !== pb) return pb - pa;
      if (a.t !== b.t) return b.t - a.t;
      return a.index - b.index;
    })
    .map((r) => r.item);
}

/** So sánh bài mạng xã hội: ngày đăng gốc (nếu có) hoặc ngày tạo, mới nhất lên trước. */
export function byPostedDesc(a, b) {
  const ta = Date.parse(a?.postedAt || a?.createdAt || '');
  const tb = Date.parse(b?.postedAt || b?.createdAt || '');
  const va = Number.isNaN(ta) ? 0 : ta;
  const vb = Number.isNaN(tb) ? 0 : tb;
  return vb - va;
}

/** "2026-12-24" -> "24/12/2026". Chuỗi không hợp lệ trả về chuỗi rỗng. */
export function formatIsoDateVn(iso) {
  if (!isValidIsoDate(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}