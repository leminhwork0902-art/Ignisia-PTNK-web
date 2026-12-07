/*
 * Phía trình duyệt của việc tự cập nhật bảng tin mạng xã hội.
 * Máy chủ (/api/sync-social) kéo bài mới từ Facebook / TikTok về cơ sở dữ liệu; trình duyệt chỉ "nhờ" và đọc lại danh sách.
 */

export const AUTO_REFRESH_MS = 5 * 60 * 1000;
export const SYNC_OFF_KEY = 'ignisia_social_sync_off';

/**
 * Trả true nếu máy chủ vừa thêm bài mới, false nếu không có gì mới.
 * Máy chủ chưa cấu hình, chưa triển khai hay chạy `npm run dev` (không có /api) thì ghi nhớ trong tab này để khỏi gọi lại;
 * lỗi mạng thoáng qua thì thử lại ở lần sau.
 */
export async function requestSocialSync(fetchImpl) {
  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return false;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SYNC_OFF_KEY) === '1') return false;
  } catch {
    /* sessionStorage bị chặn: cứ thử */
  }
  const turnOff = () => {
    try {
      sessionStorage.setItem(SYNC_OFF_KEY, '1');
    } catch {
      /* bỏ qua */
    }
    return false;
  };
  let timer;
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (ctrl) timer = setTimeout(() => ctrl.abort(), 25000);
    const res = await doFetch('/api/sync-social', { method: 'POST', signal: ctrl ? ctrl.signal : undefined });
    if (res.status === 404 || res.status === 405) return turnOff();
    const json = await res.json().catch(() => null);
    if (!json || typeof json !== 'object') return turnOff();
    if (json.configured === false) return turnOff();
    return Number(json.inserted) > 0;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
