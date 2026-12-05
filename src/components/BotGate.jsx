import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { isTurnstileEnabled, mountTurnstile } from '../lib/turnstile';
import { useTr } from '../lib/tr';

/*
 * Cổng kiểm tra "không phải robot" khi mở website (Cloudflare Turnstile).
 * - Chỉ chạy khi đã đặt VITE_TURNSTILE_SITE_KEY. Chưa đặt: website mở bình thường.
 * - Người thật thường qua trong 1 đến 2 giây, không phải bấm gì. Nhớ kết quả 12 giờ trên trình duyệt đó.
 * - Công cụ tìm kiếm / xem trước liên kết (Google, Facebook, Zalo...) được bỏ qua để không mất SEO và ảnh chia sẻ.
 * - Lỗi tải script, bị chặn quảng cáo, mất mạng, hoặc quá 12 giây mà Cloudflare chưa cần tương tác: tự cho vào.
 * Đây là lớp cản bot đơn giản ở trình duyệt. Chặn thật sự nằm ở Supabase (Captcha) và RLS.
 */
const PASS_KEY = 'ignisia_bot_ok';
const PASS_TTL_MS = 12 * 60 * 60 * 1000;
const FAIL_OPEN_MS = 12000;
const CRAWLER_UA =
  /googlebot|google-inspectiontool|bingbot|duckduckbot|baiduspider|yandex|slurp|applebot|facebookexternalhit|facebot|twitterbot|linkedinbot|zalo|telegrambot|whatsapp|discordbot|slackbot|pinterest|lighthouse/i;

export function passedRecently(now = Date.now()) {
  try {
    const at = Number(localStorage.getItem(PASS_KEY));
    return Number.isFinite(at) && at > 0 && now - at >= 0 && now - at < PASS_TTL_MS;
  } catch {
    return false;
  }
}

function markPassed(now = Date.now()) {
  try {
    localStorage.setItem(PASS_KEY, String(now));
  } catch {
    // bỏ qua
  }
}

export function shouldGate() {
  if (!isTurnstileEnabled() || typeof navigator === 'undefined') return false;
  if (CRAWLER_UA.test(navigator.userAgent || '')) return false;
  if (navigator.onLine === false) return false;
  return !passedRecently();
}

export default function BotGate({ children }) {
  const tr = useTr();
  const langRef = useRef(tr.lang);
  const holder = useRef(null);
  const [open, setOpen] = useState(shouldGate);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!open || !holder.current) return undefined;
    let finished = false;
    const pass = () => {
      if (finished) return;
      finished = true;
      markPassed();
      setOpen(false);
    };
    const lang = langRef.current === 'zh' ? 'zh-cn' : langRef.current === 'en' ? 'en' : 'auto';
    const ctl = mountTurnstile(holder.current, {
      action: 'open-site',
      language: lang,
      onState: (s) => {
        setStatus(s);
        if (s === 'ready' || s === 'failed') pass();
      },
    });
    const timer = setTimeout(() => {
      if (ctl.status() === 'loading') pass();
    }, FAIL_OPEN_MS);
    return () => {
      clearTimeout(timer);
      ctl.destroy();
    };
  }, [open]);

  if (!open) return children;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 via-white to-orange-50 p-6 text-center">
      <img
        src={CLUB_CONFIG.logo}
        alt="IGNISIA PTNK"
        width="80"
        height="80"
        className="h-20 w-20 rounded-full object-cover shadow-md ring-4 ring-orange-100"
      />
      <p className="mt-4 text-lg font-extrabold tracking-tight text-slate-900">IGNISIA PTNK</p>
      <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
        {status !== 'interactive' && <Loader2 className="h-4 w-4 animate-spin text-[#FF6B2C]" aria-hidden="true" />}
        {status === 'interactive'
          ? tr('Vui lòng xác nhận bạn là người thật.', 'Please confirm that you are human.', '请确认您是真人。')
          : tr('Đang kiểm tra bảo mật nhanh...', 'Running a quick security check...', '正在进行快速安全检查...')}
      </p>
      <div ref={holder} className="mt-4 flex min-h-0 justify-center" />
    </div>
  );
}