/*
 * Giới hạn tốc độ dùng chung giữa các bản chạy serverless (hàm SQL rate_limit_hit trong supabase/dot-12e-rate-limit.sql).
 * Chạy được cả trong Node lẫn bài kiểm tra, chỉ import bằng đuôi .js.
 *   - hitRateLimit: gọi hàm SQL bằng khóa anon (kèm token người dùng nếu có), giống takeQuota. KHÔNG dùng service_role.
 *     Trả { allowed, count, limit, retryAfter } hoặc null nếu không hỏi được (chưa cài hàm, thiếu khóa, lỗi mạng).
 *   - createMemoryLimiter: bộ đếm tạm trong bộ nhớ, dùng làm lớp lọc nhanh và làm phương án dự phòng khi hitRateLimit trả null.
 */
const KEY_OK = /^(chat|translate):[A-Za-z0-9_.:-]{1,80}$/;

export function isValidBucket(bucket) {
  return typeof bucket === 'string' && KEY_OK.test(bucket);
}

export async function hitRateLimit({ url, anonKey, token = '', bucket, limit = 15, windowSeconds = 60, fetchImpl = globalThis.fetch, timeoutMs = 2500 } = {}) {
  const base = String(url || '').trim().replace(/\/+$/, '');
  const key = String(anonKey || '').trim();
  if (!base || !key || !isValidBucket(bucket) || typeof fetchImpl !== 'function') return null;
  try {
    const res = await fetchImpl(`${base}/rest/v1/rpc/rate_limit_hit`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${token || key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || typeof d !== 'object' || typeof d.allowed !== 'boolean') return null;
    return { allowed: d.allowed, count: Number(d.count) || 0, limit: Number(d.limit) || limit, retryAfter: Math.max(1, Number(d.retry_after) || windowSeconds) };
  } catch {
    return null;
  }
}

/** Bộ đếm cửa sổ trượt trong bộ nhớ. `now` truyền vào để kiểm thử. */
export function createMemoryLimiter({ windowMs = 60000, max = 15, maxKeys = 500 } = {}) {
  const log = new Map();
  return function limited(key, now = Date.now()) {
    const arr = (log.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) {
      log.set(key, arr);
      return true;
    }
    arr.push(now);
    log.set(key, arr);
    if (log.size > maxKeys) {
      for (const [k, list] of log.entries()) {
        if (!list.length || now - list[list.length - 1] >= windowMs) log.delete(k);
      }
    }
    return false;
  };
}

/**
 * Kiểm tra một yêu cầu: lớp bộ nhớ trước (rẻ, chặn người gửi dồn dập), rồi tới Supabase nếu cấu hình đủ.
 * Trả true nếu phải chặn (429).
 */
export async function shouldBlock({ memory, memoryKey, bucket, limit, windowSeconds, url, anonKey, token, fetchImpl }) {
  if (memory(memoryKey)) return true;
  const r = await hitRateLimit({ url, anonKey, token, bucket, limit, windowSeconds, fetchImpl });
  return r ? !r.allowed : false;
}
