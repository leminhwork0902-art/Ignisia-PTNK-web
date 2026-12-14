import React, { useMemo } from 'react';
import { BookOpenCheck, Download, Handshake, Mail, ShieldCheck } from 'lucide-react';
import AdminEditButton from './content/AdminEditButton';
import SponsorInquiryForm from './SponsorInquiryForm';
import { SPONSOR_PAGE_DEFAULT } from '../data/contentRegistry';
import { impactItems } from '../data/impactFacts';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useContentValue } from '../lib/contentApp';
import { safeUrl } from '../lib/safeUrl';
import { goToPath } from '../lib/profileApi';
import { collectSponsors } from '../lib/sponsorPages';
import { useTr } from '../lib/tr';

/** Trang "Dành cho nhà tài trợ": hình thức đồng hành, số liệu đã làm được (lấy từ Hành trình), minh bạch tài chính, biểu mẫu liên hệ. Không nêu tên công ty. Nội dung sửa được ở Quản lý nội dung. */
export default function SponsorPage({ clubConfig = CLUB_CONFIG, campaigns = [], onNavigatePage }) {
  const tr = useTr();
  const P = useContentValue('sponsor.page', SPONSOR_PAGE_DEFAULT);
  const contact = useContentValue('site.contact', { email: '', note: { vi: '', en: '', zh: '' } });
  const L = (o) => (o ? tr(o.vi, o.en, o.zh) : '');
  const email = String(contact.email || clubConfig.socials?.email || '').trim();
  const fb = safeUrl(clubConfig.socials?.facebook, '') || 'https://www.facebook.com/ignisiaptnk';
  const mediaKitRaw = safeUrl(P.mediaKitUrl, '');
  const mediaKit = /^https:\/\//i.test(mediaKitRaw) ? mediaKitRaw : '';
  const impact = useMemo(() => impactItems(tr.lang), [tr.lang]);
  const partners = useMemo(() => collectSponsors(campaigns), [campaigns]);

  const mailto = useMemo(() => {
    if (!email) return '';
    const subject = tr('Hợp tác cùng IGNISIA PTNK', 'Partnering with IGNISIA PTNK', '与 IGNISIA PTNK 合作');
    return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
  }, [email, tr]);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 pb-16 pt-8 sm:px-6 lg:px-8" data-testid="sponsor-page">
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-9">
        <span className="float-right ml-2 flex gap-1"><AdminEditButton contentKey="sponsor.page" /></span>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand">
          <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Đồng hành cùng chúng mình', 'Partner with us', '与我们同行')}
        </p>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{L(P.title)}</h2>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">{L(P.lead)}</p>
      </section>

      <section aria-label={tr('Hình thức đồng hành', 'Ways to partner', '合作方式')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {(P.tiers || []).map((t, i) => (
            <article key={i} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">{L(t.name)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{L(t.body)}</p>
            </article>
          ))}
        </div>
        {L(P.tiersNote) ? <p className="mt-3 text-xs leading-relaxed text-slate-500" data-testid="sponsor-tiers-note">{L(P.tiersNote)}</p> : null}
        {mediaKit ? (
          <a href={mediaKit} target="_blank" rel="noopener noreferrer" data-testid="sponsor-media-kit" className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand ring-1 ring-orange-200 hover:bg-orange-50">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Xem hồ sơ giới thiệu câu lạc bộ (Media Kit)', 'View the club media kit', '查看社团媒体资料包')}
          </a>
        ) : null}
      </section>

      {impact.length > 0 ? (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7" aria-labelledby="sponsor-impact" data-testid="sponsor-impact">
          <h3 id="sponsor-impact" className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <BookOpenCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            {L(P.impactTitle)}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{L(P.impactNote)}</p>
          <ol className="mt-4 divide-y divide-slate-100">
            {impact.map((it) => (
              <li key={it.id} className="grid gap-1 py-3.5 sm:grid-cols-[6.5rem_1fr] sm:gap-4" data-testid="sponsor-impact-item">
                <p className="text-xs font-bold tabular-nums text-brand sm:pt-0.5">{it.date}</p>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900">{it.title}</p>
                  {it.figures.length ? <p className="mt-0.5 text-sm font-bold text-slate-800">{it.figures.join(', ')}</p> : null}
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{it.note}</p>
                  {it.gifts ? (
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      <span className="font-bold text-slate-700">{tr('Đã trao: ', 'Handed out: ', '已发放：')}</span>
                      {it.gifts}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => onNavigatePage?.('intro')} className="mt-2 min-h-11 text-xs font-extrabold text-brand underline-offset-2 hover:underline">
            {tr('Xem toàn bộ Hành trình', 'See the whole Journey', '查看完整历程')}
          </button>
        </section>
      ) : null}

      {partners.length > 0 ? (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7" aria-labelledby="sponsor-partners" data-testid="sponsor-partners">
          <h3 id="sponsor-partners" className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Handshake className="h-4 w-4 text-brand" aria-hidden="true" />
            {tr('Các đơn vị đã đồng hành', 'Partners who have joined us', '已同行的合作方')}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {tr('Tên được ghi theo từng chiến dịch. Bấm vào để xem những hoạt động đơn vị đó đã đồng hành.', 'Names come from each campaign. Open one to see the activities that partner supported.', '名称来自各个项目。点击可查看该合作方参与的活动。')}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {partners.map((p) => (
              <li key={p.slug}>
                <a
                  href={`/nha-tai-tro/${p.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    goToPath(`/nha-tai-tro/${p.slug}`);
                  }}
                  className="inline-flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-orange-200 hover:text-brand"
                  data-testid="sponsor-partner-link"
                >
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-7">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          {L(P.transparencyTitle)}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{L(P.transparency)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigatePage?.('statement')} className="min-h-11 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
            {tr('Xem sao kê thu chi', 'View the ledger', '查看收支明细')}
          </button>
          <button type="button" onClick={() => onNavigatePage?.('charity')} className="min-h-11 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
            {tr('Tài khoản thiện nguyện', 'Charity account', '公益账户')}
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-orange-200 bg-orange-50/60 p-6 sm:p-7" aria-labelledby="sponsor-contact">
        <h3 id="sponsor-contact" className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Mail className="h-4 w-4 text-brand" aria-hidden="true" />
          {L(P.contactTitle)}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{L(P.contactNote)}</p>
        {L(contact.note) && <p className="mt-2 text-sm leading-relaxed text-slate-700">{L(contact.note)}</p>}
        <SponsorInquiryForm />
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">{tr('Hoặc liên hệ trực tiếp:', 'Or reach us directly:', '或直接联系：')}</span>
          {mailto && (
            <a href={mailto} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand ring-1 ring-orange-200 hover:bg-orange-50">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Gửi email cho câu lạc bộ', 'Email the club', '给社团发邮件')}
            </a>
          )}
          <a href={fb} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand ring-1 ring-orange-200 hover:bg-orange-50">
            {tr('Nhắn Fanpage', 'Message the Fanpage', '给粉丝专页留言')}
          </a>
        </div>
      </section>
    </div>
  );
}
