/*
 * Phần thuần của việc bật cho phép nhúng thẻ chiến dịch (/nhung/...) vào website khác.
 * Mặc định mọi trang của web gửi `X-Frame-Options: SAMEORIGIN` và `frame-ancestors 'self'` nên không trang nào khác nhúng được.
 * Bật nhúng = tách riêng đường dẫn /nhung/ khỏi hai tiêu đề đó, còn mọi trang khác giữ nguyên như cũ.
 * Không đụng tới rewrites, crons, functions hay các nhóm tiêu đề khác.
 */

export const MAIN_SOURCE = '/(.*)';
export const MAIN_SOURCE_WITHOUT_EMBED = '/((?!nhung/).*)';
export const EMBED_SOURCE = '/nhung/(.*)';
export const DEFAULT_ANCESTORS = ["'self'", 'https:'];

const clone = (o) => JSON.parse(JSON.stringify(o));
const hasKey = (list, key) => list.some((h) => String(h.key).toLowerCase() === key.toLowerCase());

/** Chỉ nhận các giá trị an toàn cho frame-ancestors: 'self', https:, https://tên-miền, https://*.tên-miền. Không nhận *, http:, chữ thừa. */
export function validateAncestors(list) {
  const out = [];
  for (const raw of list) {
    const v = String(raw).trim();
    if (!v) continue;
    const ok = v === "'self'" || v === 'https:' || /^https:\/\/(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{1,5})?$/i.test(v);
    if (!ok) throw new Error(`Giá trị không hợp lệ cho frame-ancestors: "${v}". Chỉ dùng 'self', https: hoặc https://ten-mien (có thể https://*.ten-mien).`);
    if (!out.includes(v)) out.push(v);
  }
  if (out.length === 0) throw new Error('Cần ít nhất một giá trị cho frame-ancestors.');
  return out;
}

function withAncestors(csp, ancestors) {
  const value = `frame-ancestors ${ancestors.join(' ')}`;
  if (/frame-ancestors[^;]*/i.test(csp)) return csp.replace(/frame-ancestors[^;]*/i, value);
  return `${csp.replace(/;\s*$/, '')}; ${value}`;
}

/** Trạng thái hiện tại: đã tách /nhung/ chưa, và đang cho những nơi nào nhúng. */
export function embedStatus(config) {
  const blocks = Array.isArray(config && config.headers) ? config.headers : [];
  const main = blocks.find((b) => b.source === MAIN_SOURCE_WITHOUT_EMBED || b.source === MAIN_SOURCE);
  const embed = blocks.find((b) => b.source === EMBED_SOURCE);
  const csp = embed && embed.headers.find((h) => String(h.key).toLowerCase() === 'content-security-policy');
  const m = csp && /frame-ancestors\s+([^;]*)/i.exec(csp.value);
  return {
    enabled: Boolean(embed) && Boolean(main) && main.source === MAIN_SOURCE_WITHOUT_EMBED,
    ancestors: m ? m[1].trim().split(/\s+/) : [],
  };
}

/** Trả về bản cấu hình đã bật nhúng (không sửa bản gốc). Chạy lại nhiều lần cho cùng kết quả. */
export function applyEmbedHeaders(config, { ancestors = DEFAULT_ANCESTORS } = {}) {
  const list = validateAncestors(ancestors);
  const next = clone(config);
  if (!Array.isArray(next.headers)) throw new Error('vercel.json không có mục "headers".');
  const mainIdx = next.headers.findIndex((b) => b.source === MAIN_SOURCE_WITHOUT_EMBED || b.source === MAIN_SOURCE);
  if (mainIdx < 0) throw new Error('Không thấy nhóm tiêu đề áp cho mọi trang ("/(.*)") trong vercel.json.');
  const main = next.headers[mainIdx];
  if (!hasKey(main.headers, 'Content-Security-Policy')) throw new Error('Nhóm tiêu đề chung chưa có Content-Security-Policy, nên chưa biết nới frame-ancestors từ đâu.');

  const embedHeaders = clone(main.headers)
    .filter((h) => String(h.key).toLowerCase() !== 'x-frame-options')
    .map((h) => (String(h.key).toLowerCase() === 'content-security-policy' ? { ...h, value: withAncestors(h.value, list) } : h));

  main.source = MAIN_SOURCE_WITHOUT_EMBED;
  const embedIdx = next.headers.findIndex((b) => b.source === EMBED_SOURCE);
  const block = { source: EMBED_SOURCE, headers: embedHeaders };
  if (embedIdx >= 0) next.headers[embedIdx] = block;
  else next.headers.splice(mainIdx + 1, 0, block);
  return next;
}

/** Hoàn tác: bỏ nhóm /nhung/ và trả nhóm chung về "/(.*)". */
export function removeEmbedHeaders(config) {
  const next = clone(config);
  if (!Array.isArray(next.headers)) return next;
  next.headers = next.headers.filter((b) => b.source !== EMBED_SOURCE);
  const main = next.headers.find((b) => b.source === MAIN_SOURCE_WITHOUT_EMBED);
  if (main) main.source = MAIN_SOURCE;
  return next;
}

/** Tiêu đề mà một đường dẫn nhận được theo cấu hình (mô phỏng: mọi nhóm có `source` khớp thì cộng dồn). Dùng để kiểm thử. */
export function headersForPath(config, pathname) {
  const out = {};
  for (const b of config.headers || []) {
    const re = new RegExp(`^${b.source.replace(/\/\(\.\*\)$/, '/(.*)')}$`);
    if (re.test(pathname)) for (const h of b.headers) out[String(h.key).toLowerCase()] = h.value;
  }
  return out;
}
