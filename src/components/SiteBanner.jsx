import React, { useState } from 'react';
import { Info, AlertTriangle, CheckCircle2, Megaphone, X, Wrench } from 'lucide-react';
import { SITE_BANNER_DEFAULT, SITE_MAINTENANCE_DEFAULT } from '../data/contentRegistry';
import { useContentValue } from '../lib/contentApp';
import { pickText, safeContentUrl } from '../lib/contentCore';
import { useEditAccess } from '../lib/editAccess';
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
export function SiteBanner({ onNavigatePath } = {}) {
  const tr = useTr();
  const { contentEditMode } = useEditAccess();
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

  const isDismissed = b.on === true && Boolean(text) && hiddenHash === hash;
  const isVisible = b.on === true && Boolean(text) && !isDismissed;

  const restore = () => {
    setHiddenHash('');
    try {
      sessionStorage.removeItem('ignisia_banner_closed');
    } catch {
      // bỏ qua
    }
  };

  if (!isVisible) {
    if (contentEditMode === 'hidden') return null;
    const isPropose = contentEditMode === 'propose';
    return (
      <div className="border-b border-dashed border-slate-200/80 bg-slate-50/70 px-4 py-1 text-[11px] text-slate-500">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-2">
          <Megaphone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            {isDismissed
              ? tr('Bạn vừa tạm ẩn thanh thông báo đầu trang.', 'You dismissed the top site banner.', '您已暂时隐藏顶部公告栏。')
              : isPropose
                ? tr('Thanh thông báo đầu trang đang tắt (đề xuất bật/sửa)', 'Top banner is off (propose edit)', '顶部公告栏已关闭（建议编辑）')
                : tr('Thanh thông báo đầu trang đang tắt', 'Top site banner is off', '顶部公告栏已关闭')}
          </span>
          {isDismissed && (
            <button
              type="button"
              onClick={restore}
              className="font-bold text-brand underline underline-offset-2 hover:text-brand-hover"
            >
              {tr('Hiện lại', 'Show again', '重新显示')}
            </button>
          )}
          <AdminEditButton contentKey="site.banner" />
        </div>
      </div>
    );
  }

  const tone = TONES[b.tone] || TONES.info;
  const Icon = tone.icon;
  const link = safeContentUrl(b.link);
  const isInternalLink = Boolean(link && link.startsWith('/'));

  const close = () => {
    setHiddenHash(hash);
    try {
      sessionStorage.setItem('ignisia_banner_closed', hash);
    } catch {
      // bỏ qua
    }
  };

  const handleLinkClick = (e) => {
    if (isInternalLink && onNavigatePath) {
      e.preventDefault();
      onNavigatePath(link);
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
              <a
                href={link}
                onClick={handleLinkClick}
                {...(isInternalLink ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                className="font-extrabold underline underline-offset-2"
              >
                {pickText(b.linkLabel, tr.lang) || tr('Xem thêm', 'Learn more', '了解更多')}
              </a>
            </>
          ) : null}
        </p>
        <AdminEditButton contentKey="site.banner" />
        <button
          type="button"
          onClick={close}
          aria-label={tr('Đóng thông báo', 'Dismiss', '关闭通知')}
          className="rounded-full p-1 hover:bg-black/5"
        >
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