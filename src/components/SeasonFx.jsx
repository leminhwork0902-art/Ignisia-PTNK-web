import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Flower2, Snowflake } from 'lucide-react';
import { useTr } from '../lib/tr';

/**
 * Hiệu ứng theo mùa, vẽ bằng một canvas phủ toàn màn hình nhưng KHÔNG chặn bấm chuột / chạm (pointer-events: none).
 *  - Mùa Giáng sinh (html[data-season='xmas'], 1/12 đến hết 24/1): tuyết rơi hồng nhạt.
 *  - Mùa Tết (html[data-season='tet']): hoa mai vàng và hoa đào hồng rơi.
 *  - Ngoài mùa: lửa rơi (ngọn lửa và tàn lửa nhỏ), hợp với linh vật ngọn lửa của câu lạc bộ. Mặc định tắt, người xem tự bật.
 *
 * Giữ web nhẹ và dễ đọc:
 *  - Không vẽ nếu người dùng bật "giảm chuyển động" của hệ điều hành hoặc chế độ tiết kiệm dữ liệu.
 *  - Tự dừng khi tab bị ẩn, khi có hộp thoại đang mở hoặc khung làm việc task đang mở (phần tử có data-fx-pause).
 *  - Số hạt theo kích thước màn hình (ít hơn trên điện thoại / máy yếu). Máy chậm thì tự giảm một nửa, vẫn chậm thì tự tắt.
 *  - Có nút nhỏ ở góc trái dưới để tắt / bật, nhớ lựa chọn (WCAG 2.2.2: nội dung tự chuyển động phải có cách dừng).
 */

const STORAGE_KEY = 'ignisia_fx';

// Hạt tuyết (Giáng sinh) và hoa (Tết) mặc định bật. Hạt lửa rơi ngoài mùa lễ mặc định TẮT cho trang bớt rối;
// ai thích thì bật bằng nút nhỏ ở góc trái dưới, lựa chọn được nhớ.
function readPref(kind) {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (kind === 'fire') return saved === 'on';
    return saved !== 'off';
  } catch {
    return kind !== 'fire';
  }
}

function writePref(on) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // trình duyệt chặn lưu trữ: chỉ áp dụng cho lần xem này
  }
}

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function saveDataOn() {
  try {
    return Boolean(navigator.connection && navigator.connection.saveData);
  } catch {
    return false;
  }
}

function currentKind() {
  const season = document.documentElement.getAttribute('data-season');
  if (season === 'xmas') return 'snow';
  if (season === 'tet') return 'blossom';
  return 'fire';
}

function makeSprite(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

/** Hạt tuyết tròn: lõi trắng, viền hồng nhạt để vẫn thấy rõ trên nền trắng. */
function snowDotSprite() {
  return makeSprite(40, 40, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,236,242,0.98)');
    g.addColorStop(0.8, 'rgba(244,150,184,0.75)');
    g.addColorStop(1, 'rgba(244,150,184,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Bông tuyết 6 cánh màu hồng. */
function snowFlakeSprite() {
  return makeSprite(56, 56, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(232,110,154,0.95)';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -22);
      ctx.moveTo(0, -13);
      ctx.lineTo(-6, -19);
      ctx.moveTo(0, -13);
      ctx.lineTo(6, -19);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Hoa 5 cánh. `petal` vẽ một cánh quanh gốc (0, 0) hướng lên, tâm hoa và nhị vẽ riêng. */
function flowerSprite({ fill0, fill1, edge, center, stamen, petalLen, petalWid }) {
  return makeSprite(64, 64, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate(((Math.PI * 2) / 5) * i);
      const g = ctx.createRadialGradient(0, -petalLen * 0.55, 1, 0, -petalLen * 0.55, petalLen * 0.7);
      g.addColorStop(0, fill0);
      g.addColorStop(1, fill1);
      ctx.fillStyle = g;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -petalLen * 0.58, petalWid, petalLen * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stamen;
    for (let i = 0; i < 7; i += 1) {
      const a = ((Math.PI * 2) / 7) * i;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Hoa mai: cánh tròn màu vàng tươi, nhị cam đỏ. */
function maiSprite() {
  return flowerSprite({
    fill0: 'rgba(255,236,120,1)',
    fill1: 'rgba(255,196,20,0.98)',
    edge: 'rgba(214,150,0,0.9)',
    center: 'rgba(226,102,10,1)',
    stamen: 'rgba(255,248,200,1)',
    petalLen: 28,
    petalWid: 10.5,
  });
}

/** Hoa đào: cánh hồng nhạt, viền hồng đậm để vẫn thấy trên nền trắng, nhị vàng. */
function daoSprite() {
  return flowerSprite({
    fill0: 'rgba(255,236,242,1)',
    fill1: 'rgba(250,150,182,0.98)',
    edge: 'rgba(226,84,132,0.9)',
    center: 'rgba(244,196,48,1)',
    stamen: 'rgba(214,40,96,1)',
    petalLen: 28,
    petalWid: 10,
  });
}

/** Một cánh hoa rời (giọt nước nằm ngang trục), màu vàng hoặc hồng tuỳ `warm`. */
function loosePetalSprite(warm) {
  return makeSprite(32, 32, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    const g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, warm ? 'rgba(255,214,60,1)' : 'rgba(255,214,226,1)');
    g.addColorStop(1, warm ? 'rgba(255,170,10,0.98)' : 'rgba(244,128,168,0.98)');
    ctx.fillStyle = g;
    ctx.strokeStyle = warm ? 'rgba(214,140,0,0.85)' : 'rgba(222,84,132,0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.bezierCurveTo(-8, -10, 8, -10, 12, 0);
    ctx.bezierCurveTo(8, 10, -8, 10, -12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

/** Ngọn lửa giọt nước (đầu nhọn hướng lên), chuyển màu vàng, cam, đỏ cam. */
function flameSprite() {
  return makeSprite(44, 60, (ctx, w, h) => {
    const cx = w / 2;
    const drop = (scale, top, bottom, grad) => {
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.bezierCurveTo(cx + 5 * scale, top + 14 * scale, cx + 16 * scale, top + 26 * scale, cx + 14 * scale, bottom - 12 * scale);
      ctx.bezierCurveTo(cx + 13 * scale, bottom - 2 * scale, cx - 13 * scale, bottom - 2 * scale, cx - 14 * scale, bottom - 12 * scale);
      ctx.bezierCurveTo(cx - 16 * scale, top + 26 * scale, cx - 5 * scale, top + 14 * scale, cx, top);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };
    const outer = ctx.createLinearGradient(0, 2, 0, h - 2);
    outer.addColorStop(0, 'rgba(255,200,90,0.95)');
    outer.addColorStop(0.5, 'rgba(255,122,44,0.98)');
    outer.addColorStop(1, 'rgba(255,77,26,0.95)');
    drop(1, 2, h - 2, outer);
    const inner = ctx.createLinearGradient(0, 24, 0, h - 6);
    inner.addColorStop(0, 'rgba(255,245,200,0.95)');
    inner.addColorStop(1, 'rgba(255,196,80,0.9)');
    drop(0.55, 24, h - 6, inner);
  });
}

/** Tàn lửa nhỏ: chấm sáng vàng ở giữa, cam ở rìa. */
function emberSprite() {
  return makeSprite(32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,236,170,1)');
    g.addColorStop(0.35, 'rgba(255,170,60,0.95)');
    g.addColorStop(0.7, 'rgba(255,107,44,0.6)');
    g.addColorStop(1, 'rgba(255,107,44,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function rand(a, b) {
  return a + Math.random() * (b - a);
}

// Số hạt theo diện tích màn hình: [mỗi bao nhiêu px² một hạt, tối thiểu, tối đa].
const COUNT_RULE = {
  snow: [17000, 22, 72],
  blossom: [20000, 18, 54],
  fire: [22000, 16, 52],
};

function targetCount(w, h, kind, scale) {
  const [area, lo, hi] = COUNT_RULE[kind] || COUNT_RULE.fire;
  return Math.max(lo, Math.min(hi, Math.round(Math.round((w * h) / area) * scale)));
}

function makeParticle(kind, w, h, spread) {
  const p = {
    x: rand(0, w),
    y: spread ? rand(-20, h) : rand(-60, -10),
    phase: rand(0, Math.PI * 2),
    freq: rand(0.4, 1.1),
    amp: rand(8, 26),
    rot: rand(-0.3, 0.3),
    rotSpeed: rand(-0.6, 0.6),
    flick: rand(0, Math.PI * 2),
  };
  if (kind === 'snow') {
    const big = Math.random() < 0.3;
    p.sprite = Math.random() < 0.3 ? 'flake' : 'dot';
    p.size = p.sprite === 'flake' ? rand(15, 27) : big ? rand(11, 17) : rand(6, 10);
    p.vy = rand(24, 46) + p.size * 1.4;
    p.alpha = rand(0.6, 0.95);
  } else if (kind === 'blossom') {
    const r = Math.random();
    p.sprite = r < 0.34 ? 'mai' : r < 0.58 ? 'dao' : r < 0.8 ? 'petalWarm' : 'petalPink';
    const whole = p.sprite === 'mai' || p.sprite === 'dao';
    p.size = whole ? rand(16, 28) : rand(10, 17);
    p.vy = rand(26, 52) + p.size * 0.9;
    p.alpha = rand(0.72, 0.96);
    p.amp = rand(14, 34);
    p.rotSpeed = rand(-0.9, 0.9);
  } else if (Math.random() < 0.35) {
    p.sprite = 'ember';
    p.size = rand(9, 16);
    p.vy = rand(46, 90);
    p.alpha = rand(0.65, 0.95);
  } else {
    p.sprite = 'flame';
    p.size = rand(24, 40); // chiều cao ngọn lửa
    p.vy = rand(38, 74);
    p.alpha = rand(0.7, 0.95);
    p.rot = rand(-0.28, 0.28);
    p.rotSpeed = rand(-0.25, 0.25);
  }
  return p;
}

export default function SeasonFx() {
  const tr = useTr();
  const canvasRef = useRef(null);
  const [kind] = useState(currentKind);
  const [enabled, setEnabled] = useState(() => readPref(kind));
  const [blocked, setBlocked] = useState(() => prefersReducedMotion() || saveDataOn());

  // Theo dõi cài đặt "giảm chuyển động" của hệ điều hành (đổi giữa chừng cũng được).
  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch {
      return undefined;
    }
    const onChange = () => setBlocked(mq.matches || saveDataOn());
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  const active = enabled && !blocked;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let sprites;
    if (kind === 'snow') sprites = { dot: snowDotSprite(), flake: snowFlakeSprite() };
    else if (kind === 'blossom') {
      sprites = { mai: maiSprite(), dao: daoSprite(), petalWarm: loosePetalSprite(true), petalPink: loosePetalSprite(false) };
    } else sprites = { flame: flameSprite(), ember: emberSprite() };
    const lowEnd = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
    let scale = lowEnd ? 0.6 : 1;
    let dpr = 1;
    let w = 0;
    let h = 0;
    let particles = [];
    let raf = 0;
    let last = 0;
    let frame = 0;
    let paused = false;
    let costEma = 0;
    let degraded = 0;
    let stopped = false;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const want = targetCount(w, h, kind, scale);
      if (particles.length > want) particles.length = want;
      while (particles.length < want) particles.push(makeParticle(kind, w, h, true));
    };

    const setRunning = (v) => canvas.setAttribute('data-running', v ? '1' : '0');

    const shouldPause = () =>
      document.hidden || Boolean(document.querySelector('[role="dialog"], [role="alertdialog"], [data-fx-pause]'));

    const draw = (dt, t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.y += p.vy * dt;
        // Ngọn lửa chỉ lắc nhẹ quanh phương thẳng đứng (đầu nhọn luôn hướng lên); tuyết và tàn lửa xoay tự do.
        let rot;
        if (p.sprite === 'flame') rot = p.rot + 0.32 * Math.sin(t * 1.1 + p.phase);
        else {
          p.rot += p.rotSpeed * dt;
          rot = p.rot;
        }
        const x = p.x + Math.sin(p.phase + t * p.freq) * p.amp;
        if (p.y > h + 40) {
          particles[i] = makeParticle(kind, w, h, false);
          continue;
        }
        // Mờ dần ở mép trên và mép dưới để hạt không "bật" ra đột ngột.
        const fadeIn = Math.min(1, Math.max(0, (p.y + 20) / 80));
        const fadeOut = Math.min(1, Math.max(0, (h + 40 - p.y) / 120));
        let a = p.alpha * fadeIn * fadeOut;
        let sizeW;
        let sizeH;
        const sp = sprites[p.sprite];
        if (p.sprite === 'flame') {
          const flick = 0.85 + 0.15 * Math.sin(t * 9 + p.flick);
          a *= flick;
          sizeH = p.size * (0.94 + 0.08 * Math.sin(t * 7 + p.flick));
          sizeW = sizeH * (sp.width / sp.height);
        } else {
          sizeW = p.size;
          sizeH = p.size;
          if (p.sprite === 'ember') a *= 0.8 + 0.2 * Math.sin(t * 11 + p.flick);
        }
        if (a <= 0.02) continue;
        ctx.globalAlpha = a;
        const cs = Math.cos(rot) * dpr;
        const sn = Math.sin(rot) * dpr;
        ctx.setTransform(cs, sn, -sn, cs, x * dpr, p.y * dpr);
        ctx.drawImage(sp, -sizeW / 2, -sizeH / 2, sizeW, sizeH);
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      if (stopped) return;
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame += 1;
      if (frame % 20 === 0) {
        const wantPause = shouldPause();
        if (wantPause !== paused) {
          paused = wantPause;
          setRunning(!paused);
        }
      }
      if (!paused) {
        const t0 = performance.now();
        draw(dt, now / 1000);
        costEma = costEma ? costEma * 0.95 + (performance.now() - t0) * 0.05 : performance.now() - t0;
        // Máy chậm: giảm nửa số hạt; vẫn chậm thì tự tắt (không lưu lựa chọn).
        if (frame > 90 && frame % 60 === 0) {
          if (costEma > 12 && degraded >= 1) {
            stopped = true;
            setRunning(false);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
          }
          if (costEma > 5 && degraded === 0) {
            degraded = 1;
            scale *= 0.5;
            resize();
          }
        }
      }
      raf = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      last = 0;
      if (document.hidden) {
        window.cancelAnimationFrame(raf);
        raf = 0;
        setRunning(false);
      } else if (!raf && !stopped) {
        paused = shouldPause();
        setRunning(!paused);
        raf = window.requestAnimationFrame(tick);
      }
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };

    resize();
    setRunning(true);
    raf = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      setRunning(false);
    };
  }, [active, kind]);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      writePref(!prev);
      return !prev;
    });
  }, []);

  if (blocked) return null;

  let label;
  let Icon;
  if (kind === 'snow') {
    label = tr('Hiệu ứng tuyết rơi', 'Falling snow effect', '飘雪效果');
    Icon = Snowflake;
  } else if (kind === 'blossom') {
    label = tr('Hiệu ứng hoa mai, hoa đào rơi', 'Falling blossoms effect', '梅花桃花飘落效果');
    Icon = Flower2;
  } else {
    label = tr('Hiệu ứng lửa rơi', 'Falling flames effect', '火焰飘落效果');
    Icon = Flame;
  }
  const hint = enabled
    ? tr('Đang bật. Bấm để tắt.', 'On. Press to turn off.', '已开启，点击关闭。')
    : tr('Đang tắt. Bấm để bật.', 'Off. Press to turn on.', '已关闭，点击开启。');

  return (
    <>
      {active && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-testid="season-fx"
          data-fx={kind}
          data-running="0"
          className="pointer-events-none fixed inset-0 z-[35] h-full w-full print:hidden"
        />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={enabled}
        aria-label={label}
        title={`${label}: ${hint}`}
        data-testid="season-fx-toggle"
        className={`fixed bottom-3 left-3 z-[39] flex h-9 w-9 items-center justify-center rounded-full border shadow-md transition print:hidden ${
          enabled
            ? 'border-orange-300 bg-white text-orange-700 hover:bg-orange-50'
            : 'border-slate-300 bg-slate-100 text-slate-500 hover:bg-white'
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {!enabled && <span aria-hidden="true" className="absolute h-0.5 w-6 -rotate-45 rounded bg-slate-500" />}
      </button>
    </>
  );
}
