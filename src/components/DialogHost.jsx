import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { subscribeDialogs } from '../lib/dialog';
import { translateNow } from '../lib/i18n';
import { useTr } from '../lib/tr';

const TONES = {
  default: { icon: Info, ring: 'bg-orange-50 text-[#FF6B2C]', btn: 'bg-[#FF6B2C] hover:bg-[#e85a1d]' },
  info: { icon: Info, ring: 'bg-orange-50 text-[#FF6B2C]', btn: 'bg-[#FF6B2C] hover:bg-[#e85a1d]' },
  success: { icon: CheckCircle2, ring: 'bg-emerald-50 text-emerald-600', btn: 'bg-emerald-600 hover:bg-emerald-700' },
  warning: { icon: AlertTriangle, ring: 'bg-amber-50 text-amber-600', btn: 'bg-[#FF6B2C] hover:bg-[#e85a1d]' },
  danger: { icon: AlertTriangle, ring: 'bg-red-50 text-red-600', btn: 'bg-red-600 hover:bg-red-700' },
  error: { icon: XCircle, ring: 'bg-red-50 text-red-600', btn: 'bg-red-600 hover:bg-red-700' },
};

/** Gắn MỘT lần ở App. Xếp hàng các hộp thoại, hiện lần lượt từng cái. */
export default function DialogHost() {
  const tr = useTr();
  const [queue, setQueue] = useState([]);
  const [text, setText] = useState('');
  const okRef = useRef(null);
  const areaRef = useRef(null);
  const current = queue[0] || null;

  useEffect(() => subscribeDialogs((spec) => setQueue((q) => [...q, spec])), []);

  useEffect(() => {
    if (!current) return;
    setText(current.kind === 'prompt' ? current.defaultValue || '' : '');
    const t = setTimeout(() => (areaRef.current || okRef.current)?.focus(), 30);
    return () => clearTimeout(t);
  }, [current]);

  const close = useCallback(
    (value) => {
      if (!current) return;
      current.resolve(value);
      setQueue((q) => q.slice(1));
    },
    [current]
  );

  useEffect(() => {
    if (!current) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close(current.kind === 'confirm' ? false : current.kind === 'prompt' ? null : true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [current, close]);

  if (!current || typeof document === 'undefined') return null;

  const tone = TONES[current.tone] || TONES.default;
  const Icon = tone.icon;
  const title = current.title ? translateNow(current.title) : '';
  const message = current.message ? translateNow(current.message) : '';
  const isPrompt = current.kind === 'prompt';
  const isConfirm = current.kind === 'confirm';
  const confirmLabel =
    current.confirmLabel ||
    (isConfirm ? tr('Đồng ý', 'Confirm', '确认') : isPrompt ? tr('Gửi', 'Send', '提交') : current.okLabel || tr('Đã hiểu', 'Got it', '知道了'));
  const cancelLabel = current.cancelLabel || tr('Hủy', 'Cancel', '取消');
  const blocked = isPrompt && current.required && !text.trim();

  const submit = () => {
    if (isPrompt) {
      if (blocked) return;
      close(text.trim());
    } else if (isConfirm) close(true);
    else close(true);
  };

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" role="presentation">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={() => close(isConfirm ? false : isPrompt ? null : true)}
      />
      <div
        role={isConfirm ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-label={title || message.slice(0, 60)}
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3.5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone.ring}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-base font-extrabold text-slate-900">{title}</h2>}
            {message && (
              <p className={`whitespace-pre-line text-sm leading-relaxed text-slate-600 ${title ? 'mt-1.5' : 'pt-1'}`}>
                {message}
              </p>
            )}
          </div>
        </div>
        {isPrompt && (
          <div className="mt-4">
            {current.multiline ? (
              <textarea
                ref={areaRef}
                value={text}
                maxLength={current.maxLength}
                onChange={(e) => setText(e.target.value)}
                placeholder={current.placeholder}
                rows={3}
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#FF6B2C]"
              />
            ) : (
              <input
                ref={areaRef}
                value={text}
                maxLength={current.maxLength}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder={current.placeholder}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#FF6B2C]"
              />
            )}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          {(isConfirm || isPrompt) && (
            <button
              type="button"
              onClick={() => close(isPrompt ? null : false)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            ref={okRef}
            type="button"
            onClick={submit}
            disabled={blocked}
            className={`rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${tone.btn}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
