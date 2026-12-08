import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export default function LanguageSwitcher({ className = '' }) {
  const { currentLangObj, cycleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={cycleLanguage}
      title={currentLangObj.nextHint}
      aria-label={currentLangObj.nextHint}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50/90 px-2 py-1.5 min-[400px]:px-2.5 sm:px-3 text-xs font-extrabold text-slate-700 transition hover:border-brand hover:bg-orange-50 hover:text-brand active:scale-95 ${className}`}
    >
      <Globe className="h-3.5 w-3.5 text-brand max-[399px]:hidden" aria-hidden="true" />
      <span className="min-w-[22px] text-center">{currentLangObj.shortLabel}</span>
    </button>
  );
}