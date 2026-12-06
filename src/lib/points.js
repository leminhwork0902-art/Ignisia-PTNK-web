/*
 * Điểm đóng góp: gọi các hàm RPC của supabase/dot-3.sql, dựng lịch hoạt động (heatmap) 53 tuần x 7 ngày.
 *
 * - Đăng nhập: 1 điểm mỗi ngày (giờ Việt Nam). Ủng hộ: 1 điểm / 10.000đ khi có mã IGN trong nội dung
 *   chuyển khoản. Mọi phép cộng điểm đều do máy chủ tính, trình duyệt không tự cộng được.
 * - Chưa chạy dot-3.sql thì mọi lệnh gọi lỗi êm: website vẫn chạy như cũ.
 */
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isMissingSchemaError } from './profileApi';
import { getTodayVn } from './time';

export const POINTS_CHANGED_EVENT = 'ignisia:points-changed';
export const VND_PER_POINT = 10000;
export const MAX_POINTS_PER_DONATION = 100; // phải khớp max_pts trong supabase/dot-3.sql
export const HEATMAP_WEEKS = 53;
const DAY_MARK_KEY = 'ignisia_pts_day';
const DAY_MS = 86400000;

function need() {
  if (!isSupabaseConfigured || !supabase) throw new Error('supabase_not_configured');
  return supabase;
}

let loginInFlight = '';

/** Điểm danh đăng nhập. Mỗi tab chỉ gọi một lần mỗi ngày; máy chủ vẫn tự chặn cộng trùng. */
export async function recordDailyLogin(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const mark = `${userId}:${getTodayVn()}`;
  if (loginInFlight === mark) return null; // đang gọi dở: không gửi thêm lần nữa
  try {
    if (sessionStorage.getItem(DAY_MARK_KEY) === mark) return null;
  } catch {
    // bỏ qua
  }
  loginInFlight = mark;
  try {
    const { data, error } = await supabase.rpc('record_daily_login');
    if (error) return null; // chưa chạy dot-3.sql hoặc đang mất mạng: lặng lẽ bỏ qua
    try {
      sessionStorage.setItem(DAY_MARK_KEY, mark);
    } catch {
      // bỏ qua
    }
    if (data?.awarded && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(POINTS_CHANGED_EVENT));
    }
    return data;
  } catch {
    return null;
  } finally {
    loginInFlight = '';
  }
}

export async function fetchMyPoints() {
  const { data, error } = await need().rpc('my_points');
  if (error) throw error;
  return data || {};
}

export async function fetchPublicPoints(userId) {
  const { data, error } = await need().rpc('public_points', { p_user: userId });
  if (error) throw error;
  return data || { hidden: true };
}

export async function fetchLeaderboard(period = 'week', limit = 50) {
  const { data, error } = await need().rpc('leaderboard', { p_period: period, p_limit: limit });
  if (error) throw error;
  return data || { rows: [] };
}

export async function setPointsPublic(value) {
  const { data, error } = await need().rpc('set_points_public', { p_public: Boolean(value) });
  if (error) throw error;
  return Boolean(data);
}

export async function adminAwardPoints(target, points, note) {
  const { data, error } = await need().rpc('admin_award_points', {
    p_target: String(target || '').trim(),
    p_points: Number(points),
    p_note: note ? String(note) : null,
  });
  if (error) throw error;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(POINTS_CHANGED_EVENT));
  return data;
}

export async function adminRecentPoints(limit = 30) {
  const { data, error } = await need().rpc('admin_recent_points', { p_limit: limit });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminDeletePoints(id) {
  const { data, error } = await need().rpc('admin_delete_points', { p_id: id });
  if (error) throw error;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(POINTS_CHANGED_EVENT));
  return Boolean(data);
}

export async function adminRescanDonations() {
  const { data, error } = await need().rpc('admin_rescan_donations');
  if (error) throw error;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(POINTS_CHANGED_EVENT));
  return Number(data) || 0;
}

/** Câu báo lỗi theo đúng nguyên nhân, đủ 3 ngôn ngữ. */
export function pointsErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (isMissingSchemaError(err)) {
    return tr(
      'Tính năng điểm đóng góp chưa được bật. Ban Dev cần chạy supabase/dot-3.sql trước.',
      'Contribution points are not enabled yet. The web team needs to run supabase/dot-3.sql first.',
      '贡献积分功能尚未启用，需要网站组先运行 supabase/dot-3.sql。'
    );
  }
  if (msg.includes('forbidden')) {
    return tr(
      'Chỉ Quản trị viên mới làm được việc này. Nếu bạn là Quản trị viên và đã bật mã ứng dụng (TOTP), hãy đăng nhập lại và nhập mã.',
      'Only administrators can do this. If you are an administrator with an authenticator app turned on, sign in again and enter your code.',
      '只有管理员可以执行此操作。如果您是已开启验证器应用的管理员，请重新登录并输入验证码。'
    );
  }
  if (msg.includes('invalid_points')) {
    return tr(
      'Số điểm phải khác 0 và nằm trong khoảng từ -1000 đến 1000.',
      'Points must not be 0 and must be between -1000 and 1000.',
      '积分不能为 0，且须在 -1000 到 1000 之间。'
    );
  }
  if (msg.includes('target_not_found')) {
    return tr(
      'Không tìm thấy ai có mã hoặc tên người dùng này.',
      'No one was found with this code or username.',
      '未找到该捐赠码或用户名对应的用户。'
    );
  }
  if (msg.includes('not_authenticated')) {
    return tr('Bạn cần đăng nhập lại.', 'Please sign in again.', '请重新登录。');
  }
  return tr('Có lỗi xảy ra, bạn thử lại nhé.', 'Something went wrong, please try again.', '出错了，请重试。');
}

/* ------------------------------------------------------------------ lịch hoạt động (heatmap) */

/** 5 mức màu: 0 = không có điểm, 1 = 1 điểm, 2 = 2-3, 3 = 4-9, 4 = từ 10 điểm trở lên. */
export function pointsLevel(points) {
  const n = Number(points) || 0;
  if (n <= 0) return 0;
  if (n === 1) return 1;
  if (n <= 3) return 2;
  if (n <= 9) return 3;
  return 4;
}

function isoToUtcMs(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function utcMsToIso(ms) {
  const d = new Date(ms);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${d.getUTCFullYear()}-${mm}-${dd}`;
}

/**
 * Dựng lưới 53 cột (tuần, bắt đầu từ thứ Hai) x 7 hàng (thứ Hai đến Chủ nhật), cột cuối là tuần hiện tại.
 * `days` = [{ d: 'YYYY-MM-DD', p: số điểm }]. Ô sau hôm nay là null.
 */
export function buildHeatmap(days, todayIso) {
  const byDay = new Map();
  for (const row of Array.isArray(days) ? days : []) {
    if (row && typeof row.d === 'string') byDay.set(row.d.slice(0, 10), Number(row.p) || 0);
  }
  const today = isoToUtcMs(todayIso);
  const weekday = (new Date(today).getUTCDay() + 6) % 7; // thứ Hai = 0
  const start = today - weekday * DAY_MS - (HEATMAP_WEEKS - 1) * 7 * DAY_MS;

  const weeks = [];
  let rangeTotal = 0;
  let rangeActive = 0;
  for (let c = 0; c < HEATMAP_WEEKS; c += 1) {
    const col = [];
    for (let r = 0; r < 7; r += 1) {
      const ms = start + (c * 7 + r) * DAY_MS;
      if (ms > today) {
        col.push(null);
        continue;
      }
      const iso = utcMsToIso(ms);
      const p = byDay.get(iso) || 0;
      if (p > 0) {
        rangeTotal += p;
        rangeActive += 1;
      }
      col.push({ d: iso, p, level: pointsLevel(p), today: ms === today });
    }
    weeks.push(col);
  }

  const months = [];
  let prev = -1;
  for (let c = 0; c < HEATMAP_WEEKS; c += 1) {
    const m = new Date(start + c * 7 * DAY_MS).getUTCMonth();
    if (m !== prev) {
      months.push({ col: c, month: m });
      prev = m;
    }
  }
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();

  return { weeks, months, rangeTotal, rangeActive };
}

export function localeOf(tr) {
  return tr.lang === 'en' ? 'en-GB' : tr.lang === 'zh' ? 'zh-CN' : 'vi-VN';
}

/** "Thứ Bảy, 05/12/2026" theo ngôn ngữ đang bật. */
export function formatDayLong(iso, tr) {
  if (!iso) return '';
  return new Date(isoToUtcMs(iso)).toLocaleDateString(localeOf(tr), {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDayShort(iso, tr) {
  if (!iso) return '';
  return new Date(isoToUtcMs(iso)).toLocaleDateString(localeOf(tr), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Tên tháng ngắn ("thg 12", "Dec", "12月") cho nhãn trục của lịch. */
export function monthLabel(month, tr) {
  return new Date(Date.UTC(2024, month, 1)).toLocaleDateString(localeOf(tr), { month: 'short', timeZone: 'UTC' });
}

/** Tên thứ ngắn cho nhãn hàng: row 0 = thứ Hai. */
export function weekdayLabel(row, tr) {
  return new Date(Date.UTC(2024, 0, 1 + row)).toLocaleDateString(localeOf(tr), { weekday: 'short', timeZone: 'UTC' });
}