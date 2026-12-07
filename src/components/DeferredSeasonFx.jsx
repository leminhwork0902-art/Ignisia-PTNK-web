import React, { Suspense, lazy, useEffect, useState } from 'react';

// Hiệu ứng theo mùa tải SAU khi trang đã tải xong và trình duyệt rảnh, để không làm chậm lần hiển thị đầu tiên.
const SeasonFx = lazy(() => import('./SeasonFx.jsx'));

export default function DeferredSeasonFx() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const start = () => {
      const go = () => {
        if (!cancelled) setReady(true);
      };
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 2500 });
      else timer = window.setTimeout(go, 1200);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('load', start);
    };
  }, []);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <SeasonFx />
    </Suspense>
  );
}
