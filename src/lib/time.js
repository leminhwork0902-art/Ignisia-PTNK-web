import { useEffect, useState } from 'react';

// Mọi phép tính ngày của website đều theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ
// của trình duyệt hay của máy chủ Vercel (UTC).
export const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: VN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function getVnParts(date = new Date()) {
  const out = {};
  partsFormatter.formatToParts(date).forEach((p) => {
    if (p.type !== 'literal') out[p.type] = p.value;
  });
  return out;
}

/** Ngày hiện tại ở Việt Nam, dạng YYYY-MM-DD. */
export function getTodayVn(date = new Date()) {
  const p = getVnParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Năm hiện tại ở Việt Nam. */
export function getVnYear(date = new Date()) {
  return Number(getVnParts(date).year);
}

/** Giờ:phút theo giờ Việt Nam, ví dụ "09:05". */
export function formatVnHm(date = new Date()) {
  const p = getVnParts(date);
  return `${p.hour}:${p.minute}`;
}

/** Giờ đầy đủ theo giờ Việt Nam, ví dụ "09:05:33". Dùng cho nhãn "cập nhật lúc". */
export function formatVnTime(date = new Date()) {
  return date.toLocaleTimeString('vi-VN', { timeZone: VN_TIME_ZONE });
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isoToUtcDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

/**
 * Số ngày còn lại tính cả ngày kết thúc: hôm nay là ngày kết thúc thì còn 1 ngày,
 * qua ngày hôm sau là 0 (đã kết thúc). Không bao giờ âm.
 */
export function getDaysLeftFromEndDate(endDate, now = new Date()) {
  if (!isValidIsoDate(endDate)) return 0;
  const diff = isoToUtcDay(endDate) - isoToUtcDay(getTodayVn(now));
  return Math.max(0, diff + 1);
}

/** Chiến dịch có endDate thì tính theo ngày thật, không có thì dùng daysLeft đã lưu như cũ. */
export function getCampaignDaysLeft(campaign, now = new Date()) {
  if (campaign && isValidIsoDate(campaign.endDate)) {
    return getDaysLeftFromEndDate(campaign.endDate, now);
  }
  const stored = Number(campaign?.daysLeft);
  return Number.isFinite(stored) ? stored : 0;
}

/** Ngày Việt Nam hiện tại, tự cập nhật khi qua nửa đêm để các số "còn bao nhiêu ngày" không bị cũ. */
export function useVnToday() {
  const [today, setToday] = useState(() => getTodayVn());
  useEffect(() => {
    const id = setInterval(() => {
      const next = getTodayVn();
      setToday((prev) => (prev === next ? prev : next));
    }, 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return today;
}
