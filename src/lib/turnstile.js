/*
 * Cloudflare Turnstile (kiểm tra "không phải robot").
 *
 * - Cần biến môi trường công khai VITE_TURNSTILE_SITE_KEY (khóa Site key, KHÔNG phải Secret key).
 *   Chưa đặt thì mọi thứ tự tắt, website chạy như cũ.
 * - Khóa bí mật (Secret key) chỉ dán vào Supabase (Authentication, Attack Protection). Mã nguồn không bao giờ chứa nó.
 * - Mỗi mã thông hành (token) chỉ dùng được 1 lần và hết hạn sau 5 phút, nên getToken() luôn lấy mã mới
 *   và tự đổi mã dự phòng sau mỗi lần lấy.
 * - Lỗi tải script / bị chặn quảng cáo: "mở cửa" (trả null), không bao giờ làm người thật bị kẹt.
 */

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SCRIPT_MARK = 'data-ignisia-turnstile';

export function turnstileSiteKey() {
  return String(import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
}

export function isTurnstileEnabled() {
  return Boolean(turnstileSiteKey());
}

let scriptPromise = null;

/** Tải script Turnstile đúng một lần. Trả về window.turnstile, hoặc null nếu không tải được. */
export function loadTurnstileScript(timeoutMs = 10000) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (api) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!api) scriptPromise = null; // cho phép thử lại lần sau
      resolve(api);
    };
    const timer = setTimeout(() => finish(window.turnstile || null), timeoutMs);
    let el = document.querySelector(`script[${SCRIPT_MARK}]`);
    if (!el) {
      el = document.createElement('script');
      el.src = SCRIPT_SRC;
      el.async = true;
      el.defer = true;
      el.setAttribute(SCRIPT_MARK, '1');
      document.head.appendChild(el);
    }
    el.addEventListener('load', () => finish(window.turnstile || null));
    el.addEventListener('error', () => {
      el.remove();
      finish(null);
    });
  });
  return scriptPromise;
}

const FATAL_ERROR = /^(10|11|400)/; // lỗi cấu hình: sai Site key, sai tên miền...

/**
 * Cách hiện widget:
 * - 'interaction-only' (mặc định, dùng cho cổng mở web): vô hình, chỉ hiện ô tích khi Cloudflare nghi ngờ.
 * - 'always' (dùng cho hộp thoại đăng nhập): luôn hiện ô xác minh. Cloudflare vẫn tự quyết: người thật thường tự qua
 *   ("Success!"), nghi ngờ thì bắt tích. Cần widget đặt chế độ Managed trên Cloudflare (chế độ Invisible không hiện được).
 * - 'execute': chỉ chạy khi gọi, hiện khi chạy.
 */
export function turnstileAppearance(value) {
  return value === 'always' || value === 'execute' ? value : 'interaction-only';
}

/**
 * Gắn một widget Turnstile vào `container`.
 * Trả về { getToken(timeoutMs), destroy(), status() }.
 * opts: { action, language, appearance, onState }.
 * onState nhận: 'loading' | 'ready' | 'interactive' | 'failed'.
 */
export function mountTurnstile(container, opts = {}) {
  const key = turnstileSiteKey();
  let api = null;
  let widgetId = null;
  let destroyed = false;
  let token = null;
  let status = 'loading';
  let errors = 0;
  const waiters = new Set();

  const setStatus = (next) => {
    if (status === next) return;
    status = next;
    if (typeof opts.onState === 'function') opts.onState(next);
  };

  const flush = (value) => {
    waiters.forEach((w) => {
      clearTimeout(w.timer);
      w.resolve(value);
    });
    waiters.clear();
  };

  const prefetch = () => {
    if (!api || widgetId === null || destroyed) return;
    try {
      api.reset(widgetId);
      if (status === 'ready') setStatus('loading');
    } catch {
      // bỏ qua
    }
  };

  const take = () => {
    const t = token;
    token = null;
    prefetch(); // mã cũ đã dùng, xin sẵn mã mới cho lần sau
    return t;
  };

  const deliver = () => {
    if (!token || waiters.size === 0) return;
    const w = waiters.values().next().value;
    waiters.delete(w);
    clearTimeout(w.timer);
    w.resolve(take());
  };

  const fail = () => {
    setStatus('failed');
    flush(null);
  };

  if (!key) {
    status = 'failed';
  } else {
    loadTurnstileScript().then((turnstile) => {
      if (destroyed) return;
      if (!turnstile || !container) {
        fail();
        return;
      }
      api = turnstile;
      try {
        widgetId = turnstile.render(container, {
          sitekey: key,
          action: opts.action,
          theme: 'light',
          size: 'normal',
          appearance: turnstileAppearance(opts.appearance),
          language: opts.language || 'auto',
          retry: 'auto',
          'refresh-expired': 'auto',
          callback: (t) => {
            errors = 0;
            token = t;
            setStatus('ready');
            deliver();
          },
          'expired-callback': () => {
            token = null;
          },
          'timeout-callback': () => {
            token = null;
          },
          'before-interactive-callback': () => setStatus('interactive'),
          'after-interactive-callback': () => setStatus('loading'),
          'error-callback': (code) => {
            errors += 1;
            if (FATAL_ERROR.test(String(code || '')) || errors >= 3) fail();
          },
        });
      } catch {
        fail();
      }
    });
  }

  return {
    status: () => status,
    getToken(timeoutMs = 30000) {
      if (!key || destroyed || status === 'failed') return Promise.resolve(null);
      if (token) return Promise.resolve(take());
      return new Promise((resolve) => {
        const w = { resolve, timer: null };
        w.timer = setTimeout(() => {
          waiters.delete(w);
          resolve(null);
        }, timeoutMs);
        waiters.add(w);
      });
    },
    destroy() {
      destroyed = true;
      flush(null);
      if (api && widgetId !== null) {
        try {
          api.remove(widgetId);
        } catch {
          // bỏ qua
        }
      }
      widgetId = null;
    },
  };
}

/** Lỗi do thiếu / sai bước kiểm tra robot (Supabase trả về khi đã bật Captcha). */
export function isCaptchaError(err) {
  return /captcha/i.test(String(err?.message || err || ''));
}