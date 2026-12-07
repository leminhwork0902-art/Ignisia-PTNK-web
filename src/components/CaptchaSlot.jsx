import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { isTurnstileEnabled, mountTurnstile } from '../lib/turnstile';
import { useTr } from '../lib/tr';

/**
 * Ô kiểm tra robot dùng chung cho hộp thoại đăng nhập.
 * Thường vô hình (Cloudflare chỉ hiện ô tích khi nghi ngờ). Cha lấy mã bằng ref: await ref.current.getToken().
 */
const CaptchaSlot = forwardRef(function CaptchaSlot({ action = 'auth' }, ref) {
  const tr = useTr();
  const holder = useRef(null);
  const controller = useRef(null);
  const [status, setStatus] = useState('loading');
  const lang = tr.lang === 'zh' ? 'zh-cn' : tr.lang === 'en' ? 'en' : 'auto';

  useImperativeHandle(
    ref,
    () => ({
      getToken: () => (controller.current ? controller.current.getToken() : Promise.resolve(null)),
    }),
    []
  );

  useEffect(() => {
    if (!isTurnstileEnabled() || !holder.current) return undefined;
    const c = mountTurnstile(holder.current, { action, language: lang, onState: setStatus });
    controller.current = c;
    return () => {
      c.destroy();
      if (controller.current === c) controller.current = null;
    };
  }, [action, lang]);

  if (!isTurnstileEnabled()) return null;

  return (
    <div className={status === 'interactive' || status === 'failed' ? 'mt-4' : ''}>
      {status === 'interactive' && (
        <p className="mb-2 text-center text-xs font-semibold text-slate-500">
          {tr('Bạn hoàn thành bước kiểm tra bên dưới để tiếp tục.', 'Please complete the check below to continue.', '请完成下方的验证以继续。')}
        </p>
      )}
      <div ref={holder} className="flex justify-center" />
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
});

export default CaptchaSlot;