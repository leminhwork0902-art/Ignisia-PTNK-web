// Gợi ý dịch EN / ZH cho Ban Điều hành và Ban Dev khi sửa nội dung web. Chỉ người đã đăng nhập VÀ được máy chủ Supabase
// xác nhận là Ban Điều hành / Ban Dev mới dùng được (tránh bị lạm dụng khóa Groq). Khóa Groq chỉ nằm trong biến môi trường Vercel.
// Bản dịch chỉ là gợi ý, người sửa đọc lại rồi mới lưu.

const MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const TIMEOUT_MS = 20000;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 8;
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
  if (userLog.size > 500) userLog.clear();
  return false;
}

/** Lớp dùng chung ở Supabase (supabase/dot-12e-rate-limit.sql). Thiếu hàm hoặc Supabase lỗi thì chỉ dùng bộ đếm trong bộ nhớ ở trên. */
async function sharedLimited(sub, token) {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey || !token) return false;
  const rl = await import('../src/lib/rateLimit.js').catch(() => null);
  if (!rl) return false;
  const safe = String(sub).replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 80) || 'u';
  const r = await rl.hitRateLimit({ url, anonKey, token, bucket: `translate:${safe}`, limit: RATE_MAX, windowSeconds: RATE_WINDOW_MS / 1000 });
  return r ? !r.allowed : false;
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

/** Hỏi Supabase (bằng chính token của người dùng) xem họ có phải Ban Điều hành / Ban Dev không. */
async function verifyEditor(token) {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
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
    // Khóa theo tài khoản (phần payload của JWT) để giới hạn tần suất; không lưu token.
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
  if (!who) return res.status(401).json({ ok: false, error: 'Chỉ Ban Điều hành / Ban Dev đã đăng nhập mới dùng được gợi ý dịch.' });
  if (limited(who.sub) || (await sharedLimited(who.sub, token))) return res.status(429).json({ ok: false, error: 'Bạn dịch hơi nhanh, đợi một chút rồi thử lại nhé.' });

  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) return res.status(503).json({ ok: false, error: 'MISSING_API_KEY' });

  let core;
  try {
    core = await import('../src/lib/translateCore.js');
  } catch {
    return res.status(500).json({ ok: false, error: 'Không nạp được bộ dịch.' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const input = core.validateTranslateInput(body);
  if (input.error) return res.status(400).json({ ok: false, error: input.error });

  const messages = core.buildTranslateMessages(input.items, input.targets);
  for (const model of MODELS) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, temperature: 0.2, max_completion_tokens: 6000, reasoning_effort: 'low' }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!r.ok) {
        console.error(`[translate] ${model} HTTP ${r.status}`);
        continue;
      }
      const data = await r.json();
      const text = data?.choices?.[0]?.message?.content || '';
      const translations = core.parseTranslateOutput(text, input.items, input.targets);
      if (Object.keys(translations).length) return res.status(200).json({ ok: true, translations, model });
      console.error(`[translate] ${model} trả về nội dung không đọc được`);
    } catch (err) {
      console.error(`[translate] ${model} lỗi: ${err?.name || 'Error'}`);
    }
  }
  return res.status(502).json({ ok: false, error: 'Chưa dịch được lúc này, bạn thử lại sau nhé.' });
}
