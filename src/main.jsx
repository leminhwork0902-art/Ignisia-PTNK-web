import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import BotGate from './components/BotGate.jsx';
import { LanguageProvider } from './lib/i18n.jsx';
import { seasonLogo } from './lib/season';
import OfflineBanner from './components/OfflineBanner.jsx';
import DeferredSeasonFx from './components/DeferredSeasonFx.jsx';
import { installA11yForms } from './lib/a11yForms';
import { startErrorReporting } from './lib/errorLogApp';
import { runInviteRefCapture } from './lib/inviteRef';
import './index.css';

// Thẻ chiến dịch nhúng trong website khác (/nhung/chien-dich/<mã>): không cài service worker, không chạy cả ứng dụng.
// (Cùng tiền tố với EMBED_PREFIX trong lib/embedCard.js; viết thẳng ở đây để gói tải đầu không kéo thêm mã.)
const EMBED_MODE = /^\/nhung\/chien-dich\/[^/]+\/?$/i.test(window.location.pathname);
const EmbedCampaign = React.lazy(() => import('./components/EmbedCampaign.jsx'));

if (import.meta.env.PROD && 'serviceWorker' in navigator && !EMBED_MODE) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Bỏ qua nếu trình duyệt chặn service worker
    });
  });
}

// Ảnh bị lỗi (link hỏng, Cloudinary tạm lỗi) thì thay bằng logo câu lạc bộ, mỗi ảnh chỉ thử một lần.
document.addEventListener(
  'error',
  (event) => {
    const el = event.target;
    if (!(el instanceof HTMLImageElement)) return;
    if (el.dataset.fallbackApplied === '1') return;
    if (/qr-momo/.test(el.currentSrc || el.src)) return; // không thay mã QR bằng ảnh khác
    el.dataset.fallbackApplied = '1';
    el.src = seasonLogo('/images/logo-ignisia.jpg');
  },
  true
);

runInviteRefCapture();
installA11yForms();
startErrorReporting();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        {EMBED_MODE ? (
          <React.Suspense fallback={null}>
            <EmbedCampaign />
          </React.Suspense>
        ) : (
          <>
            <BotGate>
              <App />
            </BotGate>
            <OfflineBanner />
            <DeferredSeasonFx />
          </>
        )}
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);