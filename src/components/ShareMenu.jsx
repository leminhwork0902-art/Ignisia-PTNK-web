import React, { useEffect, useRef, useState } from 'react';
import { Check, Link2, Send, Share2 } from 'lucide-react';
import { FacebookIcon } from './SocialIcons';
import { copyToClipboard, facebookShareHref, postShareLink } from '../lib/socialShare';
import { useTr } from '../lib/tr';

/**
 * Nút "Chia sẻ" của một bài: chia sẻ lên Facebook, sao chép liên kết, hoặc chia sẻ qua ứng dụng khác (điện thoại).
 * Liên kết chia sẻ trỏ về đúng bài trên web của CLB (?bai=<khóa bài>).
 */
export default function ShareMenu({ post, clubName = 'IGNISIA PTNK' }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef(null);
  const timerRef = useRef(null);

  const link = postShareLink(post.key);
  const fbHref = facebookShareHref(link);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const shareTitle = post.title || (post.content || '').trim().slice(0, 100) || clubName;

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!link) return null;

  const doCopy = async () => {
    const ok = await copyToClipboard(link);
    if (!ok) return;
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  const doNativeShare = async () => {
    try {
      await navigator.share({ title: shareTitle, url: link });
      setOpen(false);
    } catch {
      /* người dùng đóng bảng chia sẻ: không cần báo lỗi */
    }
  };

  const itemCls =
    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 transition hover:bg-orange-50 hover:text-[#FF6B2C]';

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
          open ? 'bg-orange-50 text-[#FF6B2C]' : 'text-slate-600 hover:bg-slate-50 hover:text-[#FF6B2C]'
        }`}
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr('Chia sẻ', 'Share', '分享')}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute bottom-full right-0 z-20 mb-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          {fbHref && (
            <a
              role="menuitem"
              href={fbHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <FacebookIcon className="h-4 w-4 shrink-0 text-blue-600" />
              <span>{tr('Chia sẻ lên Facebook', 'Share on Facebook', '分享到 Facebook')}</span>
            </a>
          )}
          <button type="button" role="menuitem" onClick={doCopy} className={itemCls}>
            {copied ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            )}
            <span>
              {copied
                ? tr('Đã sao chép liên kết', 'Link copied', '已复制链接')
                : tr('Sao chép liên kết', 'Copy link', '复制链接')}
            </span>
          </button>
          {canNativeShare && (
            <button type="button" role="menuitem" onClick={doNativeShare} className={itemCls}>
              <Send className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>{tr('Chia sẻ qua ứng dụng khác', 'Share via other apps', '通过其他应用分享')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}