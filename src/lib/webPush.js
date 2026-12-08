/*
 * Gửi Web Push (RFC 8030 + RFC 8291 mã hóa aes128gcm + RFC 8292 VAPID) chỉ bằng module `crypto` có sẵn của Node.
 * CHỈ CHẠY TRÊN MÁY CHỦ (api/push-send.js). Khóa VAPID riêng tư chỉ nằm trong biến môi trường Vercel, không bao giờ vào mã nguồn.
 */
import crypto from 'node:crypto';

const b64u = {
  enc: (buf) => Buffer.from(buf).toString('base64url'),
  dec: (s) => Buffer.from(String(s || ''), 'base64url'),
};

/** Khóa công khai (65 byte, chuỗi base64url) → { x, y } dạng JWK. */
function pointToXY(pub) {
  const raw = b64u.dec(pub);
  if (raw.length !== 65 || raw[0] !== 4) throw new Error('Khóa công khai không hợp lệ');
  return { x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33, 65).toString('base64url') };
}

export function validVapid(v) {
  try {
    const pub = b64u.dec(v && v.publicKey);
    const priv = b64u.dec(v && v.privateKey);
    return pub.length === 65 && pub[0] === 4 && priv.length === 32 && /^(mailto:|https:\/\/)/.test(String((v && v.subject) || ''));
  } catch {
    return false;
  }
}

/** Tạo cặp khóa VAPID mới (dùng cho hướng dẫn / kiểm thử; chủ web tự tạo khóa thật rồi đặt vào Vercel). */
export function generateVapidKeys() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' });
  const pub = publicKey.export({ format: 'jwk' });
  const point = Buffer.concat([Buffer.from([4]), b64u.dec(pub.x), b64u.dec(pub.y)]);
  return { publicKey: b64u.enc(point), privateKey: jwk.d };
}

export function vapidAuthHeader(endpoint, vapid, now = Date.now()) {
  const aud = new URL(endpoint).origin;
  const header = b64u.enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64u.enc(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: vapid.subject }));
  const data = `${header}.${claims}`;
  const { x, y } = pointToXY(vapid.publicKey);
  const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: vapid.privateKey, x, y }, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${data}.${b64u.enc(sig)}, k=${vapid.publicKey}`;
}

/**
 * Mã hóa nội dung cho một thiết bị đăng ký (RFC 8291). `opts.asKeys` và `opts.salt` chỉ dùng để kiểm thử với vector của RFC.
 * @returns {Buffer} thân yêu cầu (salt | rs | idlen | khóa tạm | bản mã)
 */
export function encryptPayload(sub, plaintext, opts = {}) {
  const uaPublic = b64u.dec(sub.p256dh);
  const authSecret = b64u.dec(sub.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error('p256dh không hợp lệ');
  if (authSecret.length !== 16) throw new Error('auth không hợp lệ');

  const ecdh = crypto.createECDH('prime256v1');
  if (opts.asKeys) ecdh.setPrivateKey(b64u.dec(opts.asKeys.privateKey));
  else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPublic);

  const salt = opts.salt ? b64u.dec(opts.salt) : crypto.randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, authSecret, keyInfo, 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));

  const data = Buffer.concat([Buffer.from(plaintext), Buffer.from([2])]); // 0x02: bản ghi cuối
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([cipher.update(data), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

/** Giải mã (chỉ để kiểm thử vòng đi–về). */
export function decryptPayload(body, uaPrivate, uaPublic, authSecret) {
  const salt = body.subarray(0, 16);
  const idlen = body[20];
  const asPublic = body.subarray(21, 21 + idlen);
  const cipherAll = body.subarray(21 + idlen);
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(b64u.dec(uaPrivate));
  const shared = ecdh.computeSecret(asPublic);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), b64u.dec(uaPublic), asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, b64u.dec(authSecret), keyInfo, 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const tag = cipherAll.subarray(cipherAll.length - 16);
  const decipher = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(cipherAll.subarray(0, cipherAll.length - 16)), decipher.final()]);
  // bỏ phần đệm: byte cuối cùng khác 0 là 0x02
  let end = plain.length;
  while (end > 0 && plain[end - 1] === 0) end -= 1;
  return plain.subarray(0, end - 1).toString('utf8');
}

/**
 * Gửi một thông báo tới một thiết bị. Trả về { ok, status, gone }.
 * `gone` = true khi thiết bị đã hủy / hết hạn (404, 410) để người gọi xóa khỏi danh sách.
 */
export async function sendPush(sub, payload, vapid, { ttl = 86400, urgency = 'normal', fetchImpl = fetch, timeoutMs = 6000 } = {}) {
  try {
    const body = encryptPayload(sub, JSON.stringify(payload));
    const res = await fetchImpl(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: vapidAuthHeader(sub.endpoint, vapid),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(ttl),
        Urgency: urgency,
      },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    return { ok: res.status >= 200 && res.status < 300, status: res.status, gone: res.status === 404 || res.status === 410 };
  } catch {
    return { ok: false, status: 0, gone: false };
  }
}
