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
      className={`inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-ember hover:bg-ember-50 hover:text-ember ${className}`}
    >
      <Globe className="h-3.5 w-3.5 text-ember" />
      <span className="min-w-[22px] text-center">{currentLangObj.shortLabel}</span>
    </button>
  );
}