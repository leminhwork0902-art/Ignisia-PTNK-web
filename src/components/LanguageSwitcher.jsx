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
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs font-extrabold text-slate-700 transition hover:border-[#FF6B2C] hover:bg-orange-50 hover:text-[#FF6B2C] active:scale-95 ${className}`}
    >
      <Globe className="h-3.5 w-3.5 text-[#FF6B2C]" />
      <span className="min-w-[22px] text-center">{currentLangObj.shortLabel}</span>
    </button>
  );
}