import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { formatVnd } from '../lib/format';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { buildSlides, slideSeconds, stepIndex } from '../lib/slideshowModel';
import { seasonLogo } from '../lib/season';
import { useTr } from '../lib/tr';

/**
 * Trình chiếu toàn màn hình cho sự kiện. Phím: ← → đổi slide, Space tạm dừng, F toàn màn hình, Esc thoát.
 * Thanh điều khiển ẩn sau 3 giây không động chuột để màn hình chiếu sạch.
 */
export default function SlideshowPage({ campaigns = [], clubConfig = CLUB_CONFIG, onExit }) {
  const tr = useTr();
  const rootRef = useRef(null);
  const [seconds] = useState(() => slideSeconds(window.location.search));
  const slides = useMemo(
    () => buildSlides({ campaigns, origin: window.location.origin, clubName: clubConfig.name }),
    [campaigns, clubConfig.name]
  );
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showBar, setShowBar] = useState(true);
  const barTimer = useRef(null);
  const reduceMotion = useMemo(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const go = (dir) => setIndex((i) => stepIndex(i, slides.length, dir));
  const toggleFullscreen = () => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const id = setInterval(() => setIndex((i) => stepIndex(i, slides.length, 1)), seconds * 1000);
    return () => clearInterval(id);
  }, [paused, seconds, slides.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      else if (e.key === 'Escape' && !document.fullscreenElement) onExit?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length, onExit]);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const wake = () => {
    setShowBar(true);
    clearTimeout(barTimer.current);
    barTimer.current = setTimeout(() => setShowBar(false), 3000);
  };
  useEffect(() => {
    wake();
    return () => clearTimeout(barTimer.current);
  }, []);

  const s = slides[index] || slides[0];
  const logo = seasonLogo(clubConfig.logo);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] overflow-hidden bg-slate-950 text-white"
      onMouseMove={wake}
      onTouchStart={wake}
      data-testid="slideshow"
      role="region"
      aria-roledescription="carousel"
      aria-label={tr('Trình chiếu sự kiện', 'Event slideshow', '活动幻灯片')}
    >
      {s.kind === 'campaign' && s.image ? (
        <img key={`bg-${s.key}`} src={optimizeCloudinaryUrl(s.image, 'f_auto,q_auto,w_1600')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" referrerPolicy="no-referrer" />
      ) : null}

      <div key={s.key} className={`relative flex h-full flex-col justify-center gap-6 px-[6vw] py-[6vh] md:flex-row md:items-center md:gap-[5vw] ${reduceMotion ? '' : 'ig-fade-in'}`} aria-live={paused ? 'polite' : 'off'} data-testid={`slide-${s.kind}`}>
        <div className="min-w-0 flex-1">
          {s.kind === 'intro' && (
            <>
              <img src={logo} alt="" className="h-[14vmin] w-[14vmin] rounded-full object-cover" />
              <h1 className="mt-[3vh] text-[clamp(2.2rem,6vw,5.5rem)] font-black leading-[1.05]">{s.title}</h1>
              <p className="mt-[2vh] max-w-[34ch] text-[clamp(1.1rem,2.4vw,2.2rem)] leading-snug text-slate-200">
                {tr('Câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu. Mọi khoản thu và chi đều công khai.', 'The charity club of students at the High School for the Gifted. Every donation and expense is public.', '天才高中学生公益社团。所有收支均公开。')}
              </p>
            </>
          )}
          {s.kind === 'campaign' && (
            <>
              <p className="text-[clamp(0.9rem,1.6vw,1.4rem)] font-extrabold tracking-[0.14em] text-orange-300">
                {s.ended ? tr('ĐÃ DIỄN RA', 'COMPLETED', '已结束') : tr('ĐANG DIỄN RA', 'HAPPENING NOW', '进行中')}
              </p>
              <h2 className="mt-[1.5vh] text-[clamp(2rem,5.2vw,4.8rem)] font-black leading-[1.08]">{s.title}</h2>
              {s.text ? <p className="mt-[2.5vh] max-w-[38ch] text-[clamp(1rem,2.1vw,1.9rem)] leading-snug text-slate-200">{s.text}</p> : null}
              {s.fund && (
                <div className="mt-[3.5vh] max-w-[34rem]" data-testid="slide-fund">
                  {s.fund.mode === 'progress' && (
                    <div className="h-[1.2vmin] min-h-2 overflow-hidden rounded-full bg-white/20">
                      <div className="h-full rounded-full bg-orange-400" style={{ width: `${s.fund.pct}%` }} />
                    </div>
                  )}
                  <p className="mt-[1.2vh] text-[clamp(1rem,2vw,1.8rem)] font-bold">
                    {formatVnd(s.fund.raised, tr.lang)}
                    {s.fund.mode === 'progress' ? <span className="font-medium text-slate-300"> / {formatVnd(s.fund.goal, tr.lang)} · {s.fund.pct}%</span> : null}
                  </p>
                </div>
              )}
            </>
          )}
          {s.kind === 'closing' && (
            <>
              <h2 className="text-[clamp(2.2rem,5.6vw,5rem)] font-black leading-[1.08]">{tr('Mọi khoản thu và chi đều công khai', 'Every donation and expense is public', '所有收支均公开')}</h2>
              <p className="mt-[3vh] max-w-[36ch] text-[clamp(1.1rem,2.3vw,2.1rem)] leading-snug text-slate-200">
                {tr('Quét mã để xem sao kê, chiến dịch đang mở và hồ sơ nghiệm thu.', 'Scan to see the ledger, open campaigns and handover reports.', '扫码查看收支明细、进行中的项目和验收资料。')}
              </p>
            </>
          )}
        </div>
        <div className="shrink-0 self-center text-center">
          <div className="rounded-3xl bg-white p-[1.6vmin]">
            <img src={s.qr} alt={tr('Mã QR', 'QR code', '二维码')} className="h-[30vmin] w-[30vmin] min-h-[9rem] min-w-[9rem]" data-testid="slide-qr" />
          </div>
          <p className="mt-[1.5vh] text-[clamp(0.8rem,1.4vw,1.2rem)] text-slate-300">{s.shortUrl}</p>
        </div>
      </div>

      <div className={`absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-slate-950/70 px-4 py-3 transition-opacity ${showBar ? 'opacity-100' : 'pointer-events-none opacity-0'}`} data-testid="slide-controls" aria-hidden={!showBar}>
        <div className="flex items-center gap-1.5" role="group" aria-label={tr('Điều khiển trình chiếu', 'Slideshow controls', '幻灯片控制')}>
          <button type="button" onClick={() => go(-1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={tr('Slide trước', 'Previous slide', '上一张')} data-testid="slide-prev">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setPaused((p) => !p)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={paused ? tr('Chạy tiếp', 'Resume', '继续') : tr('Tạm dừng', 'Pause', '暂停')} data-testid="slide-pause">
            {paused ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => go(1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={tr('Slide sau', 'Next slide', '下一张')} data-testid="slide-next">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs text-slate-300" data-testid="slide-count">
          {index + 1} / {slides.length} · {tr(`${seconds} giây mỗi slide`, `${seconds} s per slide`, `每张 ${seconds} 秒`)}
        </p>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={toggleFullscreen} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={tr('Toàn màn hình', 'Fullscreen', '全屏')} data-testid="slide-fullscreen">
            <Maximize2 className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onExit?.()} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label={tr('Thoát trình chiếu', 'Exit slideshow', '退出幻灯片')} data-testid="slide-exit">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
