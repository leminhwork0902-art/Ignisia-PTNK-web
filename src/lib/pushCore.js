/*
 * Bật / tắt thông báo đẩy ở trình duyệt. Khóa công khai VAPID (VITE_VAPID_PUBLIC_KEY) là khóa CÔNG KHAI, được phép nằm trong
 * biến môi trường của bản build; khóa riêng tư thì chỉ ở máy chủ. Chưa có khóa → tính năng ẩn đi, chuông trong web vẫn chạy.
 */

export function urlBase64ToUint8Array(b64) {
  const pad = '='.repeat((4 - (String(b64).length % 4)) % 4);
  const raw = atob((String(b64) + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function validPublicKey(key) {
  try {
    const arr = urlBase64ToUint8Array(String(key || '').trim());
    return arr.length === 65 && arr[0] === 4;
  } catch {
    return false;
  }
}

/** 'unconfigured' | 'unsupported' | 'denied' | 'on' | 'off' */
export async function getPushState({ vapidKey, env }) {
  const e = env || (typeof window !== 'undefined' ? window : {});
  if (!validPublicKey(vapidKey)) return 'unconfigured';
  const nav = e.navigator;
  if (!nav || !('serviceWorker' in nav) || !('PushManager' in e) || !('Notification' in e)) return 'unsupported';
  if (e.Notification.permission === 'denied') return 'denied';
  try {
    const reg = await nav.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    return sub && e.Notification.permission === 'granted' ? 'on' : 'off';
  } catch {
    return 'off';
  }
}

/** Dòng lưu vào bảng push_subscriptions từ một PushSubscription (toJSON). */
export function subscriptionRow(subJson) {
  const j = subJson || {};
  const keys = j.keys || {};
  if (!j.endpoint || !String(j.endpoint).startsWith('https://') || !keys.p256dh || !keys.auth) return null;
  return { endpoint: String(j.endpoint), p256dh: String(keys.p256dh), auth_key: String(keys.auth), topics: ['all'] };
}

export async function enablePush({ client, vapidKey, env, onStat }) {
  const e = env || window;
  if (!validPublicKey(vapidKey)) return { ok: false, reason: 'unconfigured' };
  if (!e.navigator || !('serviceWorker' in e.navigator) || !('PushManager' in e) || !('Notification' in e)) return { ok: false, reason: 'unsupported' };
  const perm = e.Notification.permission === 'granted' ? 'granted' : await e.Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, reason: perm === 'denied' ? 'denied' : 'dismissed' };
  try {
    const reg = (await e.navigator.serviceWorker.getRegistration()) || (await e.navigator.serviceWorker.ready);
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
    }
    const row = subscriptionRow(sub.toJSON ? sub.toJSON() : sub);
    if (!row) return { ok: false, reason: 'error' };
    if (client) {
      const { error } = await client.from('push_subscriptions').insert(row);
      // 23505: thiết bị này đã đăng ký từ trước, coi như thành công.
      if (error && error.code !== '23505') return { ok: false, reason: 'save', error };
    }
    if (onStat) onStat('push_on');
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: 'error', error: err };
  }
}

export async function disablePush({ client, env }) {
  const e = env || window;
  try {
    const reg = await e.navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      if (client) await client.rpc('push_unsubscribe', { p_endpoint: endpoint });
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}
