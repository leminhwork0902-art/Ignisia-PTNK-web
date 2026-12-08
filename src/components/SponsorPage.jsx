import React, { useMemo, useState } from 'react';
import { Handshake, Mail, ShieldCheck } from 'lucide-react';
import AdminEditButton from './content/AdminEditButton';
import { SPONSOR_PAGE_DEFAULT } from '../data/contentRegistry';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useContentValue } from '../lib/contentApp';
import { safeUrl } from '../lib/safeUrl';
import { useTr } from '../lib/tr';

/** Trang "Dành cho nhà tài trợ": chỉ tóm tắt hình thức đồng hành, KHÔNG nêu tên công ty. Nội dung sửa được ở Quản lý nội dung. */
export default function SponsorPage({ clubConfig = CLUB_CONFIG, onNavigatePage, onOpenDonate }) {
  const tr = useTr();
  const P = useContentValue('sponsor.page', SPONSOR_PAGE_DEFAULT);
  const contact = useContentValue('site.contact', { email: '', note: { vi: '', en: '', zh: '' } });
  const L = (o) => (o ? tr(o.vi, o.en, o.zh) : '');
  const email = String(contact.email || clubConfig.socials?.email || '').trim();
  const fb = safeUrl(clubConfig.socials?.facebook) || 'https://www.facebook.com/ignisiaptnk';
  const [form, setForm] = useState({ name: '', org: '', msg: '' });

  const mailto = useMemo(() => {
    if (!email) return '';
    const subject = tr('Hợp tác cùng IGNISIA PTNK', 'Partnering with IGNISIA PTNK', '与 IGNISIA PTNK 合作');
    const body = [
      `${tr('Họ tên', 'Name', '姓名')}: ${form.name}`,
      `${tr('Tổ chức / đơn vị', 'Organisation', '单位')}: ${form.org}`,
      '',
      form.msg,
    ].join('\n');
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [email, form, tr]);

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

      <section aria-label={tr('Hình thức đồng hành', 'Ways to partner', '合作方式')} className="grid gap-4 sm:grid-cols-2">
        {(P.tiers || []).map((t, i) => (
          <article key={i} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900">{L(t.name)}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{L(t.body)}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-7">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          {L(P.transparencyTitle)}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{L(P.transparency)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigatePage?.('statement')} className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
            {tr('Xem sao kê thu chi', 'View the ledger', '查看收支明细')}
          </button>
          <button type="button" onClick={() => onNavigatePage?.('charity')} className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50">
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">
            {tr('Họ tên', 'Your name', '姓名')}
            <input value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-slate-700">
            {tr('Tổ chức / đơn vị (nếu có)', 'Organisation (optional)', '单位（可选）')}
            <input value={form.org} maxLength={120} onChange={(e) => setForm({ ...form, org: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">
            {tr('Bạn muốn đồng hành thế nào?', 'How would you like to help?', '您希望如何合作？')}
            <textarea value={form.msg} maxLength={1200} rows={4} onChange={(e) => setForm({ ...form, msg: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal" />
          </label>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          {tr(
            'Nút bên dưới mở ứng dụng email của bạn với nội dung đã điền sẵn. Web không lưu nội dung bạn gõ ở đây.',
            'The button below opens your email app with the text pre-filled. The site does not store what you type here.',
            '下方按钮会打开您的邮件应用并预填内容。网站不会保存您在此输入的内容。'
          )}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {mailto && (
            <a href={mailto} className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-xs font-extrabold text-white hover:bg-brand-hover">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Gửi email cho câu lạc bộ', 'Email the club', '给社团发邮件')}
            </a>
          )}
          <a href={fb} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand ring-1 ring-orange-200 hover:bg-orange-50">
            {tr('Nhắn Fanpage', 'Message the Fanpage', '给粉丝专页留言')}
          </a>
        </div>
      </section>
    </div>
  );
}
