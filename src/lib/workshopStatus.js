/*
 * Trạng thái tự động & đếm ngược cho Workshop / Ấn phẩm & Merch theo giờ Việt Nam (UTC+7).
 * Thuần JS để dùng chung giữa UpcomingEvents, CampaignSection, CampaignDetailModal và dễ kiểm thử.
 */
import { getTodayVn, isValidIsoDate } from './time';

const VN_OFFSET_MS = 7 * 3600000;

function pad(n) {
  return String(n).padStart(2, '0');
}

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

/**
 * Tách chuỗi giờ đơn hoặc khoảng giờ ("08:00 - 11:30", "08:00–11:30", "8h30 - 11h", "09:30")
 * thành { startTime: '08:00', endTime: '11:30' } để AddToCalendar / ics.js tạo lịch chính xác.
 */
export function parseTimeRange(rawStart = '', rawEnd = '') {
  const cleanStart = String(rawStart || '').trim();
  const cleanEnd = String(rawEnd || '').trim();

  const matches = [];
  const re = /(\d{1,2})\s*(?::|h|g)\s*(\d{2})?/gi;
  let m;
  while ((m = re.exec(cleanStart)) !== null) {
    const h = Number(m[1]);
    const mi = m[2] ? Number(m[2]) : 0;
    if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) {
      matches.push(`${pad(h)}:${pad(mi)}`);
    }
  }

  let endFromArg = '';
  if (cleanEnd) {
    const em = /(\d{1,2})\s*(?::|h|g)\s*(\d{2})?/i.exec(cleanEnd);
    if (em) {
      const h = Number(em[1]);
      const mi = em[2] ? Number(em[2]) : 0;
      if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) {
        endFromArg = `${pad(h)}:${pad(mi)}`;
      }
    }
  }

  return {
    startTime: matches[0] || '',
    endTime: endFromArg || matches[1] || '',
  };
}

/**
 * Tách nhiều ca trong một chuỗi giờ, ví dụ "Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30".
 * Mỗi ca là một cặp giờ liên tiếp; giờ lẻ cuối chuỗi tạo ca chỉ có giờ bắt đầu.
 * Trả về [{ label, startTime, endTime }]; label lấy từ "Ca 1", "Ca 2"... nếu có.
 */
export function parseTimeRanges(text = '') {
  const clean = String(text || '');
  const re = /(\d{1,2})\s*(?::|h|g)\s*(\d{2})?/gi;
  const times = [];
  let m;
  while ((m = re.exec(clean)) !== null) {
    const h = Number(m[1]);
    const mi = m[2] ? Number(m[2]) : 0;
    if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) times.push(`${pad(h)}:${pad(mi)}`);
  }
  const labels = [...clean.matchAll(/\bCa\s*(\d)\b/gi)].map((x) => `Ca ${x[1]}`);
  const out = [];
  for (let i = 0; i < times.length; i += 2) {
    out.push({ label: labels[out.length] || '', startTime: times[i], endTime: times[i + 1] || '' });
  }
  return out;
}

/** Chuỗi giờ có ghi "dự kiến" (chưa chốt). */
export function isTentativeTime(text = '') {
  return /d[ựu]\s*ki[ếe]n|tentative|expected|预计|暂定/i.test(String(text || ''));
}

/**
 * Tính đếm ngược đến thời điểm diễn ra sự kiện (theo giờ Việt Nam UTC+7).
 * Trả về null nếu chưa có ngày hợp lệ.
 */
export function getEventCountdown(eventDate, eventTime = '', now = new Date()) {
  if (!isValidIsoDate(eventDate)) return null;
  const { startTime } = parseTimeRange(eventTime);
  const [y, mo, d] = eventDate.split('-').map(Number);
  const [h, mi] = startTime ? startTime.split(':').map(Number) : [8, 0];

  const targetUtcMs = Date.UTC(y, mo - 1, d, h, mi) - VN_OFFSET_MS;
  const nowMs = now.getTime();
  const diffMs = targetUtcMs - nowMs;
  const todayVn = getTodayVn(now);

  if (eventDate < todayVn) {
    return { status: 'past', isPast: true, isToday: false, days: 0, hours: 0, minutes: 0, totalMinutes: 0 };
  }
  if (diffMs <= 0) {
    return { status: 'today', isPast: false, isToday: true, days: 0, hours: 0, minutes: 0, totalMinutes: 0 };
  }

  const totalMinutes = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  return {
    status: eventDate === todayVn ? 'today' : 'upcoming',
    isPast: false,
    isToday: eventDate === todayVn,
    days,
    hours,
    minutes,
    totalMinutes,
  };
}

/** Chuỗi đếm ngược ngắn gọn theo ngôn ngữ (vi / en / zh). */
export function formatCountdownLabel(countdown, lang = 'vi') {
  if (!countdown || countdown.isPast) return '';
  if (countdown.isToday && countdown.totalMinutes <= 0) {
    if (lang === 'en') return 'Happening today';
    if (lang === 'zh') return '今天举行';
    return 'Diễn ra hôm nay';
  }
  if (countdown.days >= 1) {
    if (lang === 'en') return countdown.hours > 0 ? `In ${countdown.days}d ${countdown.hours}h` : `In ${countdown.days} days`;
    if (lang === 'zh') return countdown.hours > 0 ? `还有 ${countdown.days} 天 ${countdown.hours} 小时` : `还有 ${countdown.days} 天`;
    return countdown.hours > 0 ? `Còn ${countdown.days} ngày ${countdown.hours} giờ` : `Còn ${countdown.days} ngày`;
  }
  if (countdown.hours >= 1) {
    if (lang === 'en') return countdown.minutes > 0 ? `In ${countdown.hours}h ${countdown.minutes}m` : `In ${countdown.hours} hrs`;
    if (lang === 'zh') return countdown.minutes > 0 ? `还有 ${countdown.hours} 小时 ${countdown.minutes} 分钟` : `还有 ${countdown.hours} 小时`;
    return countdown.minutes > 0 ? `Còn ${countdown.hours} giờ ${countdown.minutes} phút` : `Còn ${countdown.hours} giờ`;
  }
  if (lang === 'en') return `In ${Math.max(1, countdown.minutes)} mins`;
  if (lang === 'zh') return `还有 ${Math.max(1, countdown.minutes)} 分钟`;
  return `Còn ${Math.max(1, countdown.minutes)} phút`;
}

/**
 * Tự động xác định nhãn trạng thái cho Workshop & Ấn phẩm / Merch:
 * - sold_out   : Hết hàng / Hết vé (nhận diện cờ soldOut hoặc từ khóa [SOLD OUT] / hết hàng)
 * - closed     : Đã đóng / Đã diễn ra (daysLeft <= 0 hoặc quá hạn endDate / eventDate)
 * - early_bird : Đang mở Early Bird (trong hạn earlyBirdEndDate hoặc nội dung ghi mở Early Bird và chưa sold out)
 * - regular    : Đang mở Regular (workshop đang mở đăng ký thường)
 * - open       : Đang mở (merch / chiến dịch đang nhận đơn hoặc ủng hộ)
 */
export function getWorkshopMerchStatus(campaign, todayIso = getTodayVn()) {
  if (!campaign) return null;
  const text = norm(`${campaign.title || ''} ${campaign.statusLabel || ''} ${campaign.summary || ''}`);
  const isWorkshop =
    campaign.itemType === 'merch_workshop' && norm(`${campaign.category || ''} ${campaign.title || ''}`).includes('workshop');
  const isMerch =
    campaign.itemType === 'merch_workshop' ||
    /\b(merch|an pham|wrapped in wonder|photobooth|vong tay)\b/.test(norm(`${campaign.category || ''} ${campaign.title || ''}`));

  const explicitSoldOut =
    Boolean(campaign.soldOut) ||
    campaign.ticketPhase === 'sold_out' ||
    /\b(sold out|het hang|het ve)\b/.test(norm(`${campaign.title || ''} ${campaign.statusLabel || ''}`));

  // Tránh nhầm trường hợp "Early Bird [SOLD OUT]" nhưng vẫn đang mở Regular
  const earlyBirdSoldOutButRegularOpen =
    !campaign.soldOut &&
    /early bird[^.!?\n]{0,40}(sold out|het ve)/.test(text) &&
    /\bregular\b/.test(text);

  if (explicitSoldOut && !earlyBirdSoldOutButRegularOpen) {
    return {
      code: 'sold_out',
      canRegister: false,
      label: isWorkshop
        ? { vi: 'Hết vé', en: 'Sold out', zh: '已售罄' }
        : { vi: 'Hết hàng', en: 'Sold out', zh: '已售罄' },
      badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      dotClass: 'bg-rose-500',
    };
  }

  const endPassed = isValidIsoDate(campaign.endDate) && campaign.endDate < todayIso;
  const eventPassed = isValidIsoDate(campaign.eventDate) && campaign.eventDate < todayIso;
  const daysNum = Number(campaign.daysLeft);
  const noDaysLeft = Number.isFinite(daysNum) && daysNum <= 0 && !isValidIsoDate(campaign.endDate);

  if (campaign.isCompleted || endPassed || (isWorkshop && eventPassed) || noDaysLeft) {
    return {
      code: 'closed',
      canRegister: false,
      label: { vi: 'Đã đóng', en: 'Closed', zh: '已结束' },
      badgeClass: 'border-slate-200 bg-slate-100 text-slate-600',
      dotClass: 'bg-slate-400',
    };
  }

  const inEarlyBirdWindow =
    campaign.ticketPhase === 'early_bird' ||
    (isValidIsoDate(campaign.earlyBirdEndDate) && todayIso <= campaign.earlyBirdEndDate) ||
    (!earlyBirdSoldOutButRegularOpen && /\bearly bird\b/.test(text) && !/\bregular\b/.test(text));

  if (inEarlyBirdWindow) {
    return {
      code: 'early_bird',
      canRegister: true,
      label: { vi: 'Early Bird', en: 'Early Bird', zh: '早鸟票' },
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      dotClass: 'bg-amber-500',
    };
  }

  if (isWorkshop || campaign.ticketPhase === 'regular' || earlyBirdSoldOutButRegularOpen || /\bregular\b/.test(text)) {
    return {
      code: 'regular',
      canRegister: true,
      label: { vi: 'Đang mở Regular', en: 'Regular open', zh: '常规报名中' },
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      dotClass: 'bg-emerald-500',
    };
  }

  if (isMerch) {
    return {
      code: 'open',
      canRegister: true,
      label: { vi: 'Đang mở Pre-order', en: 'Pre-order open', zh: '预购开放中' },
      badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
      dotClass: 'bg-orange-500',
    };
  }

  return {
    code: 'open',
    canRegister: true,
    label: { vi: 'Đang mở', en: 'Open', zh: '进行中' },
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  };
}