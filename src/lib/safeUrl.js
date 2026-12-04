// Chỉ cho phép liên kết http, https, mailto, tel. Chặn javascript:, data:, vbscript:...
// Liên kết nội bộ (bắt đầu bằng /) vẫn dùng được.
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function safeUrl(value, fallback = '#') {
  if (typeof value !== 'string') return fallback;
  const raw = value.trim();
  if (!raw) return fallback;
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(raw, base);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? raw : fallback;
  } catch {
    return fallback;
  }
}

/** Dùng cho src của iframe: chỉ nhận https. */
export function safeEmbedUrl(value, fallback = 'about:blank') {
  if (typeof value !== 'string') return fallback;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}
