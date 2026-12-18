import React, { useEffect, useState } from 'react';
import { ExternalLink, Heart } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { campaignFigures } from '../lib/campaignFacts';
import { embedLang, embedTargetUrl, parseEmbedPath } from '../lib/embedCard';
import { loadEmbedCampaign } from '../lib/embedData';
import { formatDateIso, formatVnd } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { clip } from '../lib/printSheet';
import { useTr } from '../lib/tr';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Thẻ chiến dịch gọn để nhúng vào website khác. Không có thanh menu, không đăng nhập, không ủng hộ trong khung. */
export default function EmbedCampaign() {
  const tr = useTr();
  const { setLang } = useLanguage();
  const [slug] = useState(() => parseEmbedPath(window.location.pathname));
  const [camp, setCamp] = useState(undefined); // undefined: đang tải, null: không thấy

  useEffect(() => {
    const l = embedLang(window.location.search);
    if (l) setLang(l);
    // Thẻ nhúng không nên được đưa vào kết quả tìm kiếm.
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    document.title = `IGNISIA PTNK`;
    return () => meta.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    if (!slug) {
      setCamp(null);
      return undefined;
    }
    loadEmbedCampaign(slug).then((c) => alive && setCamp(c));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (camp === undefined) {
    return <div className="m-2 h-[26rem] max-w-[420px] animate-pulse rounded-2xl bg-slate-100" data-testid="embed-loading" aria-hidden="true" />;
  }
  if (!camp) {
    return (
      <p className="m-2 max-w-[420px] rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600" data-testid="embed-missing">
        {tr('Không tìm thấy chiến dịch này.', 'This campaign was not found.', '找不到该项目。')}
      </p>
    );
  }

  const fig = campaignFigures(camp);
  const ended = (Number(camp.daysLeft) || 0) <= 0;
  const when = ISO.test(String(camp.eventDate || '')) ? formatDateIso(camp.eventDate, tr.lang) : '';
  const target = embedTargetUrl(camp, window.location.origin);
  return (
    <article className="m-2 max-w-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900" data-testid="embed-card">
      {camp.image ? (
        <img
          src={optimizeCloudinaryUrl(camp.image, 'f_auto,q_auto,w_720')}
          alt={camp.imageDescription || ''}
          className="aspect-[2/1] max-h-40 w-full object-cover"
          loading="eager"
          referrerPolicy="no-referrer"
        />
      ) : null}
      <div className="p-4">
        <p className="text-[11px] font-bold text-brand-deep">{[camp.category, when].filter(Boolean).join(' · ')}</p>
        <h1 className="mt-1 line-clamp-2 text-base font-extrabold leading-snug">{clip(camp.title, 110)}</h1>
        {camp.summary ? <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">{clip(camp.summary, 170)}</p> : null}
        {fig.mode === 'progress' ? (
          <div className="mt-3" data-testid="embed-progress">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fig.pct}>
              <div className={`h-full rounded-full ${ended ? 'bg-emerald-500' : 'bg-brand'}`} style={{ width: `${fig.pct}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              <strong className="text-slate-900">{formatVnd(fig.raised, tr.lang)}</strong> / {formatVnd(fig.goal, tr.lang)} · {fig.pct}%
            </p>
          </div>
        ) : fig.mode === 'amount' ? (
          <p className="mt-3 text-xs text-slate-600">
            {tr('Đã gây quỹ', 'Raised', '已筹')}: <strong className="text-slate-900">{formatVnd(fig.raised, tr.lang)}</strong>
          </p>
        ) : null}
        <a
          href={target}
          target="_blank"
          rel="noopener"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-orange-800"
          data-testid="embed-cta"
        >
          {ended ? <ExternalLink className="h-4 w-4" aria-hidden="true" /> : <Heart className="h-4 w-4" aria-hidden="true" />}
          {ended ? tr('Xem kết quả', 'See the results', '查看成果') : tr('Xem chi tiết và ủng hộ', 'See details and donate', '查看详情并支持')}
        </a>
        <p className="mt-2.5 text-center text-[10px] text-slate-500">
          {CLUB_CONFIG.name} · {tr('Thu chi công khai', 'Open books', '收支公开')}
        </p>
      </div>
    </article>
  );
}
