import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { TRUSTED_ORGS_SOURCE } from '../data/trustedOrgsSeed';
import { useTrustedOrgs } from '../lib/orgsApp';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useTr } from '../lib/tr';

function OrgLogo({ org, className = '' }) {
  const initials = org.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return org.logo ? (
    <img
      src={optimizeCloudinaryUrl(org.logo, 'f_auto,q_auto,w_160')}
      alt=""
      loading="lazy"
      decoding="async"
      className={`h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain ${className}`}
    />
  ) : (
    <span className={`flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-sm font-extrabold text-brand ${className}`} aria-hidden="true">
      {initials}
    </span>
  );
}

/** Dải ngang "Tổ chức tin tưởng" trên trang chủ: các CLB cùng trường PTNK, kèm nút "Xem tất cả". */
export default function TrustedOrgsStrip({ onNavigatePage }) {
  const tr = useTr();
  const orgs = useTrustedOrgs();
  if (!orgs.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-labelledby="trusted-orgs-title" data-testid="trusted-orgs-strip">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="trusted-orgs-title" className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            {tr('Tổ chức tin tưởng', 'Organisations that trust us', '信任我们的组织')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{tr('Các CLB cùng trường PTNK', 'Fellow clubs at PTNK', '同在 PTNK 的社团')}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigatePage?.('orgs')}
          className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand hover:bg-orange-100"
        >
          {tr('Xem tất cả', 'View all', '查看全部')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <ul className="mt-4 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]" aria-label={tr('Danh sách CLB', 'Club list', '社团列表')}>
        {orgs.map((o) => (
          <li key={o.id} className="shrink-0">
            <a
              href={o.href || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-32 flex-col items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 text-center shadow-xs transition hover:border-brand hover:shadow-sm"
              title={o.desc || o.name}
            >
              <OrgLogo org={o} />
              <span className="line-clamp-2 text-[11px] font-bold leading-tight text-slate-800">{o.name}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[10px] text-slate-500">
        {tr('Nguồn', 'Source', '来源')}:{' '}
        <a href={TRUSTED_ORGS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold underline-offset-2 hover:underline">
          {TRUSTED_ORGS_SOURCE.name}
          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}

export { OrgLogo };
