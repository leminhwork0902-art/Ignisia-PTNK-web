import React from 'react';
import { ExternalLink, Mail } from 'lucide-react';
import { useTr } from '../lib/tr';
import { safeUrl } from '../lib/safeUrl';
import { buildCampaignFaq } from '../lib/campaignFaq';

/** Tab "Hỏi đáp" của trang chiến dịch. Dùng thẻ <details> có sẵn của trình duyệt nên dùng được bằng bàn phím và trình đọc màn hình. */
export default function CampaignFaqPanel({ campaign, clubConfig, isEnded, isCompanion, hasReport, hasExpenseBreakdown }) {
  const tr = useTr();
  const items = buildCampaignFaq({ campaign, tr, isEnded, isCompanion, hasReport, hasExpenseBreakdown, clubName: clubConfig?.name || 'IGNISIA' });
  const fb = clubConfig?.socials?.facebook;
  const mail = clubConfig?.socials?.email;
  return (
    <div className="mt-5 space-y-2.5" data-testid="campaign-faq">
      {items.map((it, i) => (
        <details key={it.id} className="group rounded-2xl border border-slate-200/80 bg-white open:border-orange-200 open:bg-orange-50/30" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
            <span>{it.q}</span>
            <span aria-hidden="true" className="text-lg font-normal leading-none text-brand transition group-open:rotate-45 motion-reduce:transition-none">+</span>
          </summary>
          <p className="px-4 pb-4 text-xs leading-relaxed text-slate-600">{it.a}</p>
        </details>
      ))}
      {(fb || mail) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {fb && (
            <a href={safeUrl(fb)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-orange-200 hover:text-brand">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Nhắn Fanpage', 'Message the Fanpage', '给粉丝专页留言')}
            </a>
          )}
          {mail && (
            <a href={`mailto:${mail}`} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-orange-200 hover:text-brand">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {mail}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
