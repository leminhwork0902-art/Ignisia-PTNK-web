import React, { useState } from 'react';
import { Info, AlertTriangle, CheckCircle2, X, Wrench } from 'lucide-react';
import { SITE_BANNER_DEFAULT, SITE_MAINTENANCE_DEFAULT } from '../data/contentRegistry';
import { useContentValue } from '../lib/contentApp';
import { pickText } from '../lib/contentCore';
import { safeContentUrl } from '../lib/contentCore';
import { useTr } from '../lib/tr';
import AdminEditButton from './content/AdminEditButton';

const TONES = {
  info: { box: 'bg-orange-50 text-orange-900 border-orange-200', icon: Info },
  warning: { box: 'bg-amber-50 text-amber-900 border-amber-200', icon: AlertTriangle },
  success: { box: 'bg-emerald-50 text-emerald-900 border-emerald-200', icon: CheckCircle2 },
};

function bannerHash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
  return String(h);
}

/** Thanh thông báo đầu trang do Ban Điều hành bật. Khách tắt được; nội dung đổi thì hiện lại. */
export function SiteBanner() {
  const tr = useTr();
  const b = useContentValue('site.banner', SITE_BANNER_DEFAULT);
  const text = pickText(b.text, tr.lang).trim();
  const hash = bannerHash(`${b.tone}|${pickText(b.text, 'vi')}|${pickText(b.text, 'en')}|${pickText(b.text, 'zh')}`);
  const [hiddenHash, setHiddenHash] = useState(() => {
    try {
      return sessionStorage.getItem('ignisia_banner_closed') || '';
    } catch {
      return '';
    }
  });
  if (b.on !== true || !text || hiddenHash === hash) {
    return (
      <div className="flex justify-end px-3 empty:hidden">
        <AdminEditButton contentKey="site.banner" className="my-1" />
      </div>
    );
  }
  const tone = TONES[b.tone] || TONES.info;
  const Icon = tone.icon;
  const link = safeContentUrl(b.link);
  const close = () => {
    setHiddenHash(hash);
    try {
      sessionStorage.setItem('ignisia_banner_closed', hash);
    } catch {
      // bỏ qua
    }
  };
  return (
    <div role="status" data-testid="site-banner" className={`border-b px-4 py-2 text-xs font-semibold sm:text-sm ${tone.box}`}>
      <div className="mx-auto flex max-w-7xl items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-snug">
          {text}
          {link ? (
            <>
              {' '}
              <a href={link} {...(link.startsWith('/') ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="font-extrabold underline underline-offset-2">
                {pickText(b.linkLabel, tr.lang) || tr('Xem thêm', 'Learn more', '了解更多')}
              </a>
            </>
          ) : null}
        </p>
        <AdminEditButton contentKey="site.banner" />
        <button type="button" onClick={close} aria-label={tr('Đóng thông báo', 'Dismiss', '关闭通知')} className="rounded-full p-1 hover:bg-black/5">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Màn hình bảo trì (chỉ hiện với người KHÔNG phải Ban Điều hành / Ban Dev). */
export function MaintenanceScreen() {
  const tr = useTr();
  const m = useContentValue('site.maintenance', SITE_MAINTENANCE_DEFAULT);
  return (
    <div data-testid="maintenance" className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <span className="rounded-3xl bg-orange-50 p-4 text-brand">
        <Wrench className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{pickText(m.title, tr.lang)}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{pickText(m.body, tr.lang)}</p>
    </div>
  );
}

/** Có đang bật bảo trì không (để App quyết định ẩn nội dung với người ngoài). */
export function useMaintenanceOn() {
  const m = useContentValue('site.maintenance', SITE_MAINTENANCE_DEFAULT);
  return m.on === true;
}
