import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isTurnstileEnabled, mountTurnstile } from '../lib/turnstile';
import { useTr } from '../lib/tr';

/**
 * Ô kiểm tra robot dùng chung cho hộp thoại đăng nhập (Cloudflare Turnstile).
 * - `visible` (mặc định bật): luôn hiện ô xác minh. Cloudflare tự quyết: người thật thường tự qua (hiện "Success!"),
 *   nghi ngờ thì yêu cầu tích. Tắt `visible` thì quay về dạng vô hình (chỉ hiện khi Cloudflare cần bạn tích).
 * - Cha lấy mã bằng ref: await ref.current.getToken(). Mỗi mã chỉ dùng 1 lần nên sau mỗi lần lấy, ô tự xác minh lại.
 * - Cần widget ở chế độ Managed trên Cloudflare; chế độ Invisible không thể hiện ô.
 * - `host` (phần tử DOM, tuỳ chọn): đặt ô vào chỗ đó (qua portal), ví dụ ngay trên nút gửi của biểu mẫu để người dùng thấy ô
 *   trước khi bấm. Không có `host` thì hiện tại chỗ đặt của component.
 */
const CaptchaSlot = forwardRef(function CaptchaSlot({ action = 'auth', visible = true, host = null }, ref) {
  const tr = useTr();
  const root = useRef(null);
  const holder = useRef(null);
  const controller = useRef(null);
  const [status, setStatus] = useState('loading');
  const [nudge, setNudge] = useState(false);
  const lang = tr.lang === 'zh' ? 'zh-cn' : tr.lang === 'en' ? 'en' : 'auto';

  useImperativeHandle(
    ref,
    () => ({
      getToken: () => {
        const c = controller.current;
        if (!c) return Promise.resolve(null);
        // Người dùng bấm gửi khi chưa xác minh xong: nhắc họ nhìn xuống ô xác minh.
        if (c.status() !== 'ready') setNudge(true);
        return c.getToken().then((token) => {
          setNudge(false);
          return token;
        });
      },
    }),
    []
  );

  // Ô xác minh nằm cuối hộp thoại: khi người dùng bấm gửi mà chưa tích, đưa ô vào tầm nhìn để họ thấy cần tích.
  useEffect(() => {
    if (!nudge || status !== 'interactive' || !root.current || typeof root.current.scrollIntoView !== 'function') return;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    root.current.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [nudge, status]);

  useEffect(() => {
    if (!isTurnstileEnabled() || !holder.current) return undefined;
    let c = null;
    setStatus('loading');
    // Chờ một nhịp để `host` kịp ổn định (khi mở hộp thoại hoặc đổi biểu mẫu), tránh dựng ô xác minh hai lần.
    const timer = setTimeout(() => {
      if (!holder.current) return;
      c = mountTurnstile(holder.current, {
        action,
        language: lang,
        appearance: visible ? 'always' : 'interaction-only',
        onState: setStatus,
      });
      controller.current = c;
    }, 0);
    return () => {
      clearTimeout(timer);
      if (c) {
        c.destroy();
        if (controller.current === c) controller.current = null;
      }
    };
  }, [action, lang, visible, host]);

  if (!isTurnstileEnabled()) return null;

  const showBox = visible || status === 'interactive' || status === 'failed';

  const node = (
    <div ref={root} className={showBox && !host ? 'mt-4' : ''} data-captcha-slot={visible ? 'visible' : 'hidden'}>
      {visible && status !== 'failed' && (
        <p className="mb-2 text-center text-xs font-semibold text-slate-500">
          {tr('Xác minh bạn là người thật', 'Verify that you are human', '验证您是真人')}
        </p>
      )}
      {status === 'interactive' && (
        <p
          role={nudge ? 'alert' : undefined}
          className={`mb-2 text-center text-xs font-semibold ${nudge ? 'text-brand' : 'text-slate-500'}`}
        >
          {nudge
            ? tr(
                'Bạn cần tích vào ô xác minh bên dưới trước khi tiếp tục.',
                'Please tick the verification box below before continuing.',
                '请先勾选下方的验证框，再继续。'
              )
            : tr(
                'Bạn hoàn thành bước kiểm tra bên dưới để tiếp tục.',
                'Please complete the check below to continue.',
                '请完成下方的验证以继续。'
              )}
        </p>
      )}
      <div ref={holder} className={visible ? 'flex min-h-[65px] justify-center' : 'flex justify-center'} />
      {status === 'failed' && (
        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          {tr(
            'Chưa tải được bước kiểm tra bảo mật (có thể do trình chặn quảng cáo hoặc mạng). Bạn vẫn có thể thử tiếp.',
            'The security check could not load (an ad blocker or the network may be the cause). You can still try to continue.',
            '安全验证未能加载（可能是广告拦截器或网络原因）。您仍可继续尝试。'
          )}
        </p>
      )}
    </div>
  );

  return host ? createPortal(node, host) : node;
});

export default CaptchaSlot;
