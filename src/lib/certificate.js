/*
 * Giấy xác nhận tham gia thiện nguyện (in ra A4 / lưu PDF). Chỉ gồm những hoạt động Ban Điều hành ĐÃ xác nhận trên hệ thống
 * và chỉ do chính người đó tải về từ trang cá nhân của mình.
 * "Mã tham chiếu" chỉ để Ban Điều hành tra lại hồ sơ cho nhanh, không phải chữ ký số. Giá trị của giấy nằm ở chữ ký và dấu của Ban Điều hành.
 */
import { clip } from './printSheet.js';

const MAX_ROWS = 12;

/** Ngày theo giờ Việt Nam (UTC+7) dạng YYYY-MM-DD từ một mốc thời gian ISO. Không hợp lệ thì trả ''. */
export function isoDateVn(iso) {
  const t = Date.parse(String(iso || ''));
  if (!Number.isFinite(t)) return '';
  return new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function fnv1a(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Mã dạng IGN-202612-3FA9C20B. Cùng danh sách xác nhận thì cùng mã; thêm hoặc bớt một hoạt động thì mã đổi. */
export function referenceCode(name, rows, issuedIso) {
  const key = `${String(name || '').trim().toLowerCase()}|${rows.map((r) => `${r.campaignId}@${r.date}`).join(',')}`;
  const hex = (n) => n.toString(16).toUpperCase().padStart(8, '0');
  const ym = String(issuedIso || '').slice(0, 7).replace('-', '') || '000000';
  return `IGN-${ym}-${hex(fnv1a(key, 0x811c9dc5))}`;
}

/**
 * @param {{name:string, rows:{campaign_id:string, campaign_title?:string, confirmed_at:string}[], issuedAt:string}} p  issuedAt dạng YYYY-MM-DD
 */
export function buildCertificateModel({ name, rows, issuedAt }) {
  const list = (Array.isArray(rows) ? rows : [])
    .map((r) => ({
      campaignId: String((r && r.campaign_id) || '').trim(),
      title: clip((r && (r.campaign_title || r.campaign_id)) || '', 96),
      date: isoDateVn(r && r.confirmed_at),
    }))
    .filter((r) => r.campaignId && r.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.campaignId.localeCompare(b.campaignId));
  const shown = list.slice(0, MAX_ROWS);
  return {
    name: clip(name, 80),
    count: list.length,
    rows: shown,
    hidden: Math.max(0, list.length - shown.length),
    firstDate: list.length ? list[0].date : '',
    lastDate: list.length ? list[list.length - 1].date : '',
    issuedAt,
    code: referenceCode(name, list, issuedAt),
  };
}
