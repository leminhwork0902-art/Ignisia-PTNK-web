import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useTr } from '../lib/tr';

/**
 * Thông báo nhỏ ở góc dưới khi mất mạng / có mạng lại. Không che nội dung, không chặn thao tác.
 * Khi mất mạng các chức năng cần máy chủ (đăng nhập, nộp bài, sao kê mới) sẽ báo lỗi riêng; thông báo này
 * giúp người dùng hiểu lý do thay vì tưởng website hỏng.
 */
export default function OfflineBanner() {
  const tr = useTr();
  const [state, setState] = useState(() => (typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'ok'));
  const timer = useRef(0);

  useEffect(() => {
    const goOffline = () => {
      window.clearTimeout(timer.current);
      setState('offline');
    };
    const goOnline = () => {
      setState('back');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState('ok'), 3500);
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      window.clearTimeout(timer.current);
    };
  }, []);

  if (state === 'ok') return null;
  const offline = state === 'offline';
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
      className={`fixed bottom-3 left-1/2 z-[100] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-xl ${
        offline ? 'bg-slate-900 text-white' : 'bg-emerald-700 text-white'
      }`}
    >
      {offline ? <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>
        {offline
          ? tr('Bạn đang ngoại tuyến. Chức năng cần mạng sẽ tạm dừng, trang đã mở vẫn xem được.', 'You are offline. Features that need the network are paused; pages already open still work.', '你已离线。需要网络的功能暂停，已打开的页面仍可查看。')
          : tr('Đã có mạng trở lại.', 'You are back online.', '网络已恢复。')}
      </span>
    </div>
  );
}
