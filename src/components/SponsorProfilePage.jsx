import React, { useMemo } from 'react';
import { ArrowRight, Handshake, Heart } from 'lucide-react';
import SafeImg from './SafeImg';
import { ALL_STATIC_TRUSTED_ORGS } from '../data/trustedOrgsSeed';
import { findOrgForSponsor } from '../lib/crossLinks';
import { goToPath } from '../lib/profileApi';
import { collectSponsors, findSponsor, parseSponsorPath } from '../lib/sponsorPages';
import { toCampaignSlug } from '../lib/site';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useTr } from '../lib/tr';

/** Trang cảm ơn riêng cho một đơn vị đồng hành: tên, vai trò và các chiến dịch đã đồng hành (đều đã công khai trên trang chiến dịch). */
export default function SponsorProfilePage({ campaigns = [], onNavigatePage }) {
  const tr = useTr();
  const slug = parseSponsorPath(window.location.pathname);
  const sponsor = useMemo(() => findSponsor(collectSponsors(campaigns), slug), [campaigns, slug]);
  const org = useMemo(() => (sponsor ? findOrgForSponsor(sponsor.name, ALL_STATIC_TRUSTED_ORGS) : null), [sponsor]);

  if (!sponsor) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-10 text-center" data-testid="sponsor-profile-missing">
        <Handshake className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-extrabold text-slate-900">{tr('Chưa có trang cho đơn vị này', 'No page for this partner yet', '暂无该合作方页面')}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {tr('Trang chỉ có khi đơn vị được ghi tên trong một chiến dịch. Bạn có thể xem những đơn vị đang đồng hành ở trang Nhà tài trợ.', 'A page exists only once a partner is named on a campaign. See the current partners on the Sponsors page.', '仅当合作方在某个项目中署名时才会有页面。可在“赞助合作”页查看现有合作方。')}
        </p>
        <button type="button" onClick={() => onNavigatePage?.('sponsor')} className="mt-5 min-h-11 rounded-full bg-orange-700 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-orange-800">
          {tr('Xem trang Nhà tài trợ', 'See the Sponsors page', '查看赞助合作页')}
        </button>
      </div>
    );
  }

  const n = sponsor.campaigns.length;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-8 sm:px-6" data-testid="sponsor-profile">
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand">
          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Đơn vị đồng hành', 'Partner', '合作伙伴')}
        </p>
        <div className="mt-3 flex items-start gap-4">
          {org && org.logo ? <SafeImg src={optimizeCloudinaryUrl(org.logo, 'f_auto,q_auto,w_160')} alt="" className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-contain p-1.5" /> : null}
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl" data-testid="sponsor-profile-name">{sponsor.name}</h2>
            {sponsor.roles.length > 0 && (
              <p className="mt-1.5 flex flex-wrap gap-1.5">
                {sponsor.roles.map((r) => (
                  <span key={r} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">{r}</span>
                ))}
              </p>
            )}
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {tr(
            `Cảm ơn ${sponsor.name} đã đồng hành cùng IGNISIA PTNK trong ${n} hoạt động. Dưới đây là những hoạt động đó, mỗi trang đều có sao kê và hồ sơ nghiệm thu công khai.`,
            `Thank you, ${sponsor.name}, for standing with IGNISIA PTNK in ${n} ${n === 1 ? 'activity' : 'activities'}. They are listed below; each page has its public ledger and handover report.`,
            `感谢 ${sponsor.name} 在 ${n} 项活动中与 IGNISIA PTNK 同行。活动列表如下，每个页面都有公开的收支明细和验收资料。`
          )}
        </p>
        {org && org.desc ? <p className="mt-3 text-sm leading-relaxed text-slate-600">{org.desc}</p> : null}
      </section>

      <section aria-label={tr('Hoạt động đã đồng hành', 'Activities supported', '已同行的活动')}>
        <ul className="space-y-3">
          {sponsor.campaigns.map((c) => (
            <li key={c.id}>
              <a
                href={`/chien-dich/${toCampaignSlug(c)}`}
                onClick={(e) => {
                  e.preventDefault();
                  goToPath(`/chien-dich/${toCampaignSlug(c)}`);
                }}
                className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 hover:border-orange-200"
                data-testid="sponsor-profile-campaign"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-extrabold text-slate-900">{c.title}</span>
                  {c.eventDate || c.category ? <span className="block truncate text-[11px] text-slate-500">{[c.category, c.eventDate].filter(Boolean).join(' · ')}</span> : null}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs text-slate-500">
        {tr('Muốn đồng hành cùng chúng mình?', 'Want to partner with us?', '想与我们同行吗？')}{' '}
        <button type="button" onClick={() => onNavigatePage?.('sponsor')} className="min-h-11 font-extrabold text-brand underline-offset-2 hover:underline">
          {tr('Xem các hình thức đồng hành', 'See ways to partner', '查看合作方式')}
        </button>
      </p>
    </div>
  );
}
