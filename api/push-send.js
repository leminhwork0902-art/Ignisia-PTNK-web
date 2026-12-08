// Gửi thông báo đẩy (Web Push) tới những thiết bị đã bật thông báo. CHỈ Ban Điều hành / Ban Dev đã đăng nhập dùng được:
// máy chủ hỏi Supabase (bằng chính token của người gửi) xem họ có đúng quyền không, và danh sách thiết bị chỉ đọc được
// với quyền quản trị (RLS). Khóa VAPID riêng tư chỉ nằm trong biến môi trường Vercel:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:… hoặc https://…)
// Chưa đặt các biến này thì trả về 503 MISSING_VAPID và web vẫn chạy bình thường (chuông trong web không phụ thuộc vào đây).

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 6;
const MAX_SUBS = 2000;
const BATCH = 25;
const DEADLINE_MS = 8000;
const userLog = new Map();

function limited(key) {
  const now = Date.now();
  const arr = (userLog.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) {
    userLog.set(key, arr);
    return true;
  }
  arr.push(now);
  userLog.set(key, arr);
  if (userLog.size > 200) userLog.clear();
  return false;
}

function isAllowedOrigin(req) {
  const host = String(req.headers.host || '').toLowerCase();
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim().toLowerCase()).filter(Boolean);
  const raw = String(req.headers.origin || req.headers.referer || '').toLowerCase();
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.host.toLowerCase() === host || extra.includes(u.origin.toLowerCase());
  } catch {
    return false;
  }
}

function supabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return { url, anon };
}

async function verifyEditor(token) {
  const { url, anon } = supabaseEnv();
  if (!url || !anon || !token) return null;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/my_edit_scope`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return null;
    const scope = await r.json();
    if (!scope || !(scope.org_editor === true || scope.legacy === true)) return null;
    let sub = 'u';
    try {
      sub = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).sub || 'u';
    } catch {
      // bỏ qua
    }
    return { sub: String(sub) };
  } catch {
    return null;
  }
}

async function listSubscriptions(token) {
  const { url, anon } = supabaseEnv();
  const r = await fetch(`${url}/rest/v1/push_subscriptions?select=endpoint,p256dh,auth_key&limit=${MAX_SUBS}`, {
    headers: { apikey: anon, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

async function dropSubscription(token, endpoint) {
  const { url, anon } = supabaseEnv();
  try {
    await fetch(`${url}/rest/v1/rpc/push_unsubscribe`, {
      method: 'POST',
      headers: { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_endpoint: endpoint }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // lần gửi sau sẽ thử xóa lại
  }
}

/** Kiểm tra nội dung gửi: tiêu đề/nội dung đủ 3 ngôn ngữ (thiếu thì lấy tiếng Việt), đường dẫn chỉ trong web. */
export function cleanPayload(body) {
  const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
  const langs = (v, n) => {
    const o = v && typeof v === 'object' ? v : { vi: v };
    const vi = clip(o.vi, n);
    return { vi, en: clip(o.en, n) || vi, zh: clip(o.zh, n) || vi };
  };
  const title = langs(body && body.title, 90);
  const text = langs(body && body.body, 160);
  const url = typeof (body && body.url) === 'string' && /^\/(?!\/)[\w\-./?=&%#]*$/.test(body.url) ? body.url.slice(0, 200) : '/';
  if (!title.vi) return { error: 'Cần có tiêu đề thông báo.' };
  return { payload: { title, body: text, url } };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'Truy cập không hợp lệ.' });

  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const who = await verifyEditor(token);
  if (!who) return res.status(401).json({ ok: false, error: 'Chỉ Ban Điều hành / Ban Dev đã đăng nhập mới gửi được thông báo đẩy.' });
  if (limited(who.sub)) return res.status(429).json({ ok: false, error: 'Bạn gửi hơi nhiều, đợi vài phút rồi thử lại nhé.' });

  const vapid = {
    publicKey: (process.env.VAPID_PUBLIC_KEY || '').trim(),
    privateKey: (process.env.VAPID_PRIVATE_KEY || '').trim(),
    subject: (process.env.VAPID_SUBJECT || '').trim(),
  };
  let web;
  try {
    web = await import('../src/lib/webPush.js');
  } catch {
    return res.status(500).json({ ok: false, error: 'Không nạp được bộ gửi thông báo đẩy.' });
  }
  if (!web.validVapid(vapid)) return res.status(503).json({ ok: false, error: 'MISSING_VAPID' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const input = cleanPayload(body);
  if (input.error) return res.status(400).json({ ok: false, error: input.error });

  let subs;
  try {
    subs = await listSubscriptions(token);
  } catch (err) {
    console.error(`[push-send] không đọc được danh sách thiết bị: ${err?.message || err}`);
    return res.status(502).json({ ok: false, error: 'Chưa đọc được danh sách thiết bị, bạn thử lại sau nhé.' });
  }

  const started = Date.now();
  let sent = 0;
  let failed = 0;
  let removed = 0;
  let skipped = 0;
  for (let i = 0; i < subs.length; i += BATCH) {
    if (Date.now() - started > DEADLINE_MS) {
      skipped = subs.length - i;
      break;
    }
    const chunk = subs.slice(i, i + BATCH);
    const results = await Promise.all(
      chunk.map((s) => web.sendPush({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth_key }, input.payload, vapid))
    );
    for (let j = 0; j < results.length; j += 1) {
      const r = results[j];
      if (r.ok) sent += 1;
      else {
        failed += 1;
        if (r.gone) {
          removed += 1;
          await dropSubscription(token, chunk[j].endpoint);
        }
      }
    }
  }
  return res.status(200).json({ ok: true, total: subs.length, sent, failed, removed, skipped });
}
