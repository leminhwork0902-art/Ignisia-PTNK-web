import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  FileText,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { LEGAL_TAB_IDS, getLegalPack, normalizeLegalTab } from '../data/legalContent';
import { safeUrl } from '../lib/safeUrl';
import { useTr } from '../lib/tr';

const TAB_ICONS = {
  summary: Sparkles,
  privacy: Lock,
  rights: ShieldCheck,
  minors: Users,
  terms: FileText,
  faq: Info,
};

/** Hiển thị **đậm** và __kiểu mã__ mà không dùng innerHTML. */
function Inline({ text }) {
  const parts = String(text ?? '').split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts.map((part, i) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-800">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.length > 4 && part.startsWith('__') && part.endsWith('__')) {
      return (
        <code
          key={i}
          className="rounded bg-orange-50 px-1 py-0.5 font-mono text-[0.92em] font-semibold text-[#E2501A]"
        >
          {part.slice(2, -2)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function ContactBlock({ ui, clubConfig }) {
  const email = String(clubConfig.socials?.email || 'ignisia@ptnk.edu.vn').trim();
  const facebook = clubConfig.socials?.facebook;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <a
        href={`mailto:${email}`}
        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7B39] to-[#F2561D] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-95"
      >
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{ui.email}</span>
      </a>
      {facebook && (
        <a
          href={safeUrl(facebook)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-4 py-2 text-xs font-bold text-[#F2561D] transition hover:bg-orange-50"
        >
          <span>{ui.fanpage}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
      <span className="w-full select-all text-[11px] font-semibold text-slate-400 sm:w-auto">{email}</span>
    </div>
  );
}

function Block({ block, ui, clubConfig, onGoto }) {
  switch (block.t) {
    case 'h':
      return <h4 className="pt-2 text-sm font-extrabold text-slate-900">{block.text}</h4>;
    case 'p':
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case 'small':
      return (
        <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500">
          <Inline text={block.text} />
        </p>
      );
    case 'note':
      return (
        <div className="flex items-start gap-2.5 rounded-2xl border border-orange-200 bg-orange-50/70 px-3.5 py-3 text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2C]" aria-hidden="true" />
          <p className="font-medium">
            <Inline text={block.text} />
          </p>
        </div>
      );
    case 'ul':
      return (
        <ul className="space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6B2C]" aria-hidden="true" />
              <span>
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol className="space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2.5">
              <span
                className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#FF6B2C] text-[11px] font-extrabold text-white"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span>
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ol>
      );
    case 'cards':
      return (
        <div className={`grid gap-2.5 ${block.compact ? 'sm:grid-cols-2' : ''}`}>
          {block.items.map((card, i) => (
            <div key={i} className="rounded-2xl border border-orange-100 bg-orange-50/40 px-3.5 py-3">
              <p className="text-[13px] font-extrabold text-slate-900">{card.title}</p>
              <p className="mt-0.5 leading-relaxed">
                <Inline text={card.text} />
              </p>
            </div>
          ))}
        </div>
      );
    case 'faq':
      return (
        <div className="space-y-2">
          {block.items.map((item, i) => (
            <details
              key={i}
              className="group rounded-2xl border border-slate-200 bg-white open:border-orange-200 open:bg-orange-50/30"
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-3.5 py-3 text-[13px] font-bold text-slate-800 marker:content-none [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <ChevronDown
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2C] transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-3.5 pb-3 leading-relaxed">
                <Inline text={item.a} />
              </p>
            </details>
          ))}
        </div>
      );
    case 'contact':
      return <ContactBlock ui={ui} clubConfig={clubConfig} />;
    case 'goto':
      return (
        <button
          type="button"
          onClick={() => onGoto(block.tab)}
          className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-[#F2561D] hover:underline"
        >
          <span>{block.text}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      );
    default:
      return null;
  }
}

/**
 * Hộp thoại "Pháp lý & quyền dữ liệu", dùng chung cho chân trang, thanh bên và màn đăng ký.
 * Nội dung 3 ngôn ngữ nằm trong src/data/legalContent.js.
 * Hiển thị bằng portal ở cuối <body> nên luôn nằm trên mọi lớp khác (đăng nhập, thanh bên...).
 */
export default function PolicyDialog({
  activeTab = 'summary',
  onTabChange,
  onClose,
  clubConfig = CLUB_CONFIG,
}) {
  const tr = useTr();
  const tab = normalizeLegalTab(activeTab);
  const pack = useMemo(() => getLegalPack(tr.lang, clubConfig), [tr.lang, clubConfig]);
  const panelRef = useRef(null);
  const bodyRef = useRef(null);
  const tabRefs = useRef({});

  const goto = (id) => {
    if (typeof onTabChange === 'function') onTabChange(id);
  };

  // Esc để đóng.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Đưa tiêu điểm vào hộp thoại, khóa cuộn trang nền, và trả lại khi đóng.
  useEffect(() => {
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true });
    };
  }, []);

  // Đổi tab thì cuộn nội dung về đầu và giữ tab đang chọn trong tầm nhìn (màn hình hẹp).
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    tabRefs.current[tab]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [tab]);

  const onTabKeyDown = (e) => {
    const index = LEGAL_TAB_IDS.indexOf(tab);
    let next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % LEGAL_TAB_IDS.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + LEGAL_TAB_IDS.length) % LEGAL_TAB_IDS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = LEGAL_TAB_IDS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const id = LEGAL_TAB_IDS[next];
    goto(id);
    tabRefs.current[id]?.focus();
  };

  const { ui } = pack;
  const blocks = pack.tabs[tab] || [];

  return createPortal(
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-4"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] max-h-[720px] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-50 text-[#FF6B2C]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 id="legal-dialog-title" className="text-base font-extrabold text-slate-900">
                {ui.title}
              </h3>
              <p className="text-xs text-slate-500">
                {clubConfig.name} · {clubConfig.generation}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={ui.close}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={ui.title}
          onKeyDown={onTabKeyDown}
          className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-4 py-2.5 sm:px-6"
        >
          {LEGAL_TAB_IDS.map((id) => {
            const Icon = TAB_ICONS[id];
            const active = tab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                type="button"
                role="tab"
                id={`legal-tab-${id}`}
                aria-selected={active}
                aria-controls="legal-tabpanel"
                tabIndex={active ? 0 : -1}
                onClick={() => goto(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#FF6B2C] text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-orange-50 hover:text-[#FF6B2C]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.tabs[id]}</span>
              </button>
            );
          })}
        </div>

        <div
          ref={bodyRef}
          role="tabpanel"
          id="legal-tabpanel"
          aria-labelledby={`legal-tab-${tab}`}
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-5 text-[13px] leading-relaxed text-slate-600 sm:px-6 sm:text-sm"
        >
          {blocks.map((block, i) => (
            <Block key={`${tab}-${i}`} block={block} ui={ui} clubConfig={clubConfig} onGoto={goto} />
          ))}
        </div>

        <div className="shrink-0 border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-[11px] leading-snug text-slate-400 sm:px-6">
          <span className="font-semibold text-slate-500">{ui.updated}</span>
          <span> · {ui.disclaimer}</span>
        </div>
      </div>
    </div>,
    document.body
  );
}