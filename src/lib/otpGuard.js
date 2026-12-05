/*
 * Giới hạn nhập sai / xin lại mã OTP ngay trên trình duyệt.
 *
 * - Nhập sai 5 lần: khóa 5 phút (cho cả email đó trên máy này).
 * - Xin lại mã: cách nhau tối thiểu 120 giây (nhớ qua cả khi tải lại trang), tối đa 5 mã mỗi giờ.
 * Lưu ở localStorage dưới dạng khóa băm (không lưu email thô). Đây là lớp chặn người dùng thao tác dồn dập;
 * kẻ gọi thẳng API Supabase không bị nó chặn. Phần chặn thật nằm ở giới hạn của Supabase và TOTP của Admin.
 */
const STORE_KEY = 'ignisia_otp_guard_v1';

export const OTP_MAX_FAILS = 5;
export const OTP_LOCK_SECONDS = 300;
export const OTP_RESEND_COOLDOWN_SECONDS = 120;
export const OTP_MAX_SENDS_PER_HOUR = 5;

const HOUR_MS = 3600 * 1000;
const KEEP_MS = 2 * HOUR_MS;

let memory = {};

function readAll() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === 'object') {
      memory = parsed;
      return parsed;
    }
  } catch {
    // localStorage bị chặn hoặc hỏng: dùng bản trong bộ nhớ
  }
  return memory;
}

function writeAll(all, now) {
  const pruned = {};
  Object.keys(all).forEach((k) => {
    const e = all[k];
    const last = Math.max(Number(e.lockUntil) || 0, Number(e.lastSendAt) || 0, Number(e.touched) || 0);
    if (now - last < KEEP_MS || (Number(e.lockUntil) || 0) > now) pruned[k] = e;
  });
  memory = pruned;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(pruned));
  } catch {
    // bỏ qua
  }
}

/** Khóa băm (FNV-1a) để không lưu email thô trong trình duyệt. */
export function guardKey(scope, id) {
  const s = `${scope}:${String(id || '').trim().toLowerCase()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${scope}_${h.toString(36)}`;
}

function entryOf(all, key) {
  const e = all[key] || {};
  return {
    fails: Number(e.fails) || 0,
    lockUntil: Number(e.lockUntil) || 0,
    lastSendAt: Number(e.lastSendAt) || 0,
    sends: Array.isArray(e.sends) ? e.sends.map(Number).filter((x) => Number.isFinite(x)) : [],
    touched: Number(e.touched) || 0,
  };
}

const secondsLeft = (untilMs, now) => Math.max(0, Math.ceil((untilMs - now) / 1000));

/** Số giây còn bị khóa do nhập sai (0 nếu không khóa). */
export function lockLeft(key, now = Date.now()) {
  return secondsLeft(entryOf(readAll(), key).lockUntil, now);
}

/** Số giây còn phải chờ mới được xin lại mã (0 nếu được phép). */
export function resendLeft(key, now = Date.now()) {
  const e = entryOf(readAll(), key);
  return secondsLeft(e.lastSendAt + OTP_RESEND_COOLDOWN_SECONDS * 1000, now);
}

/** Ghi nhận một lần nhập sai. Trả { locked, left, triesLeft }. */
export function recordFail(key, now = Date.now()) {
  const all = readAll();
  const e = entryOf(all, key);
  if (e.lockUntil > now) return { locked: true, left: secondsLeft(e.lockUntil, now), triesLeft: 0 };
  e.fails += 1;
  e.touched = now;
  let locked = false;
  if (e.fails >= OTP_MAX_FAILS) {
    e.lockUntil = now + OTP_LOCK_SECONDS * 1000;
    e.fails = 0;
    locked = true;
  }
  all[key] = e;
  writeAll(all, now);
  return {
    locked,
    left: locked ? OTP_LOCK_SECONDS : 0,
    triesLeft: locked ? 0 : OTP_MAX_FAILS - e.fails,
  };
}

/** Nhập đúng: xóa bộ đếm sai và khóa. */
export function recordSuccess(key, now = Date.now()) {
  const all = readAll();
  const e = entryOf(all, key);
  e.fails = 0;
  e.lockUntil = 0;
  e.touched = now;
  all[key] = e;
  writeAll(all, now);
}

/** Có được gửi mã mới lúc này không? { ok } hoặc { ok:false, reason, wait }. */
export function canSend(key, now = Date.now()) {
  const e = entryOf(readAll(), key);
  if (e.lockUntil > now) return { ok: false, reason: 'locked', wait: secondsLeft(e.lockUntil, now) };
  const cool = e.lastSendAt + OTP_RESEND_COOLDOWN_SECONDS * 1000;
  if (cool > now) return { ok: false, reason: 'cooldown', wait: secondsLeft(cool, now) };
  const recent = e.sends.filter((t) => now - t < HOUR_MS).sort((a, b) => a - b);
  if (recent.length >= OTP_MAX_SENDS_PER_HOUR) {
    return { ok: false, reason: 'hourly', wait: secondsLeft(recent[0] + HOUR_MS, now) };
  }
  return { ok: true };
}

/** Ghi nhận đã gửi mã thành công. */
export function recordSend(key, now = Date.now()) {
  const all = readAll();
  const e = entryOf(all, key);
  e.lastSendAt = now;
  e.sends = [...e.sends.filter((t) => now - t < HOUR_MS), now];
  e.touched = now;
  all[key] = e;
  writeAll(all, now);
}

export function formatMmSs(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}