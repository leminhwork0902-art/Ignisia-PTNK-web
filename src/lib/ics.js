// "Thêm vào lịch": tạo tệp .ics (mở được bằng Google Calendar, Apple Calendar, Outlook) và liên kết Google Calendar.
// Giờ trong website là giờ Việt Nam (UTC+7, không đổi giờ mùa hè) nên đổi sang UTC bằng cách trừ 7 giờ.
import { isValidIsoDate } from './time';
import { parseTimeRange } from './workshopStatus';

const VN_OFFSET_MIN = 7 * 60;

function pad(n) {
  return String(n).padStart(2, '0');
}

function parseHm(value) {
  const m = String(value || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return { h, mi };
}

function resolveStartEnd(ev) {
  const ranged = parseTimeRange(ev?.startTime, ev?.endTime);
  const start = parseHm(ranged.startTime || ev?.startTime);
  const end = parseHm(ranged.endTime || ev?.endTime);
  return { start, end };
}

function utcStamp(dateIso, hm) {
  const [y, mo, d] = dateIso.split('-').map(Number);
  const ms = Date.UTC(y, mo - 1, d, hm.h, hm.mi) - VN_OFFSET_MIN * 60000;
  const dt = new Date(ms);
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00Z`;
}

function dayStamp(dateIso, plusDays = 0) {
  const [y, mo, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d + plusDays));
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}`;
}

function escapeText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\u005C;')
    .replace(/,/g, '\\,');
}

// Mỗi dòng .ics tối đa 75 byte; dòng dài cắt và nối tiếp bằng dấu cách đầu dòng.
function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let curBytes = 0;
  Array.from(line).forEach((ch) => {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (curBytes + b > limit) {
      out.push(cur);
      cur = ch;
      curBytes = b;
    } else {
      cur += ch;
      curBytes += b;
    }
  });
  out.push(cur);
  return out.join('\r\n ');
}

/**
 * @param {{ uid?:string, title:string, date:string, startTime?:string, endTime?:string, location?:string, description?:string, url?:string }} ev
 * @returns {string|null} nội dung .ics, hoặc null nếu thiếu ngày hợp lệ
 */
export function buildIcs(ev, now = new Date()) {
  if (!ev || !isValidIsoDate(ev.date)) return null;
  const { start, end } = resolveStartEnd(ev);
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IGNISIA PTNK//Website//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT'];
  lines.push(`UID:${(ev.uid || `${ev.date}-${ev.title}`).replace(/[^A-Za-z0-9_.-]+/g, '-')}@ignisia-ptnk-web.vercel.app`);
  lines.push(`DTSTAMP:${stamp}`);
  if (start) {
    lines.push(`DTSTART:${utcStamp(ev.date, start)}`);
    // Không có giờ kết thúc (hoặc kết thúc sớm hơn giờ bắt đầu) thì mặc định kéo dài 2 giờ.
    const endOk = end && (end.h > start.h || (end.h === start.h && end.mi > start.mi));
    const endHm = endOk ? end : { h: Math.min(23, start.h + 2), mi: start.h + 2 > 23 ? 59 : start.mi };
    lines.push(`DTEND:${utcStamp(ev.date, endHm)}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${dayStamp(ev.date)}`);
    lines.push(`DTEND;VALUE=DATE:${dayStamp(ev.date, 1)}`);
  }
  if (ev.recurrence === 'MONTHLY') lines.push('RRULE:FREQ=MONTHLY');
  if (ev.tentative) lines.push('STATUS:TENTATIVE');
  lines.push(`SUMMARY:${escapeText(ev.title || 'IGNISIA PTNK')}`);
  if (ev.location) lines.push(`LOCATION:${escapeText(ev.location)}`);
  const desc = [ev.description, ev.url].filter(Boolean).join('\n\n');
  if (desc) lines.push(`DESCRIPTION:${escapeText(desc)}`);
  if (ev.url) lines.push(`URL:${ev.url}`);
  const alarmText = escapeText(ev.title || 'IGNISIA PTNK');
  // Nhắc trước 1 ngày, và trước 1 giờ nếu sự kiện có giờ cụ thể.
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${alarmText}`, 'TRIGGER:-P1D', 'END:VALARM');
  if (start) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${alarmText}`, 'TRIGGER:-PT1H', 'END:VALARM');
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function googleCalendarUrl(ev) {
  if (!ev || !isValidIsoDate(ev.date)) return '';
  const { start, end } = resolveStartEnd(ev);
  let dates;
  if (start) {
    const endOk = end && (end.h > start.h || (end.h === start.h && end.mi > start.mi));
    const endHm = endOk ? end : { h: Math.min(23, start.h + 2), mi: start.h + 2 > 23 ? 59 : start.mi };
    dates = `${utcStamp(ev.date, start)}/${utcStamp(ev.date, endHm)}`;
  } else {
    dates = `${dayStamp(ev.date)}/${dayStamp(ev.date, 1)}`;
  }
  const q = new URLSearchParams({ action: 'TEMPLATE', text: ev.title || 'IGNISIA PTNK', dates, ctz: 'Asia/Ho_Chi_Minh' });
  if (ev.location) q.set('location', ev.location);
  if (ev.recurrence === 'MONTHLY') q.set('recur', 'RRULE:FREQ=MONTHLY');
  const details = [ev.description, ev.url].filter(Boolean).join('\n\n');
  if (details) q.set('details', details);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

/** Tải tệp .ics về máy. Trả về false nếu không tạo được (thiếu ngày). */
export function downloadIcs(ev, filename = 'ignisia-su-kien') {
  const text = buildIcs(ev);
  if (!text) return false;
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${String(filename).replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'ignisia-su-kien'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}