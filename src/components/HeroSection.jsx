import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, HeartHandshake } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { getHeroPhoto } from '../data/heroPhotos';
import { HOME_MANUAL_DEFAULT } from '../data/contentRegistry';
import { useContentValue } from '../lib/contentApp';
import { applyManualStats } from '../lib/manualStats';
import { pickText } from '../lib/contentCore';
import AdminEditButton from './content/AdminEditButton';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { useLanguage } from '../lib/i18n';
import { useTr } from '../lib/tr';
import FeaturedCampaigns from './FeaturedCampaigns';
import { formatVnd as formatVND } from '../lib/format';

export default function HeroSection({
  clubConfig = CLUB_CONFIG,
  stats,
  campaignsCount = 0,
  transactionsCount = 0,
  membersCount = 0,
  campaigns = [],
  onSelectCampaign,
  onOpenDonate,
  onNavigatePage,
}) {
  const { t, lang } = useLanguage();
  const tr = useTr();
  const [copiedAccount, setCopiedAccount] = useState(false);
  const copyTimer = useRef(0);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const photo = getHeroPhoto();

  // Số liệu lịch sử nhập tay (nếu Ban Điều hành bật) được CỘNG thêm vào số tự tính từ sao kê.
  const manualRaw = useContentValue('home.manual', HOME_MANUAL_DEFAULT);
  const manual = applyManualStats(stats, manualRaw);
  const isAdminTier = useEditAccess().tier === TIER.ADMIN;

  // Chưa có giao dịch nào trong sao kê và không có số nhập tay: không hiện "0 ₫" để khỏi hiểu nhầm là quỹ trống.
  const noLedgerYet = !manual.active && (Number(stats?.inCount) || 0) + (Number(stats?.outCount) || 0) === 0;

  const handleCopyAccount = async () => {
    const acc = clubConfig?.fundAccount?.accountNumber;
    if (!acc) return;
    try {
      await navigator.clipboard.writeText(acc);
      setCopiedAccount(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const quickLinks = [
    { key: 'campaigns', label: `${t('hero.cardCampTitle')} (${campaignsCount + manual.campaigns})` },
    { key: 'statement', label: t('hero.cardStmtTitle') },
    { key: 'social', label: t('hero.cardSocialTitle') },
    { key: 'about', label: `${t('hero.cardAboutTitle')} ${clubConfig.generation} (${membersCount})` },
  ];

  // Chưa có sao kê thì hai ô "tổng chi" và "số dư" cùng ghi "chưa cập nhật": gộp thành một ô cho đỡ lặp.
  const ledgerFigures = noLedgerYet
    ? [
        { label: tr('Tổng chi và số dư quỹ', 'Total spent and fund balance', '总支出与基金结余'), value: t('hero.pendingShort') },
        { label: t('hero.statTransparency'), value: `${transactionsCount} ${t('hero.statPublic')}` },
      ]
    : [
        { label: t('hero.statOut'), value: formatVND(manual.totalOut, lang) },
        { label: t('hero.statBalance'), value: formatVND(manual.balance, lang) },
        { label: t('hero.statTransparency'), value: `${transactionsCount} ${t('hero.statPublic')}` },
      ];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-slate-900 text-white" data-testid="home-hero">
        <img
          src={photo.src}
          alt={photo.alt[lang] || photo.alt.vi}
          fetchPriority="high"
          decoding="async"
          style={{ objectPosition: photo.position }}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-slate-950/55 lg:hidden" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-slate-950/5 lg:block"
        />
        <div className="mx-auto flex min-h-[30rem] max-w-7xl flex-col justify-end px-4 pb-10 pt-16 sm:min-h-[34rem] sm:px-6 lg:min-h-[36rem] lg:px-8 lg:pb-14">
          <h1 className="max-w-2xl text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-5xl sm:leading-[1.2]">
            {t('hero.h1')}
          </h1>

          <div className="mt-6" data-testid="hero-number">
            <p className="text-sm font-semibold text-white/85">{t('hero.numLabel')}</p>
            {noLedgerYet ? (
              <p className="mt-1 text-xl font-bold sm:text-2xl" data-testid="hero-pending">
                {t('hero.numPending')}
              </p>
            ) : (
              <>
                <p className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatVND(manual.totalIn, lang)}</p>
                <p className="mt-1 text-sm text-white/80">
                  {stats?.inCount || 0} {t('hero.statInSub')}
                </p>
              </>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenDonate(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
              <span>{t('hero.ctaDonate')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage && onNavigatePage('statement')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/70 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              <span>{t('hero.ctaStatement')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white pb-14 pt-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Chiến dịch nổi bật + ấn phẩm / workshop nổi bật (v2.0) */}
          <FeaturedCampaigns
            campaigns={campaigns}
            onSelectCampaign={onSelectCampaign}
            onOpenDonate={onOpenDonate}
            onNavigatePage={onNavigatePage}
          />

          <dl className={`mt-12 grid grid-cols-1 gap-x-8 gap-y-5 border-y border-slate-200 py-6 ${ledgerFigures.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`} data-testid="hero-ledger">
            {ledgerFigures.map((f) => (
              <div key={f.label}>
                <dt className="text-sm text-slate-600">{f.label}</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-slate-900">{f.value}</dd>
              </div>
            ))}
          </dl>

          <p className="sr-only" role="status" aria-live="polite">
            {copiedAccount ? t('hero.copied') : ''}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
            <span className="font-semibold">{t('hero.accountLabel')}</span>
            <span>{clubConfig.fundAccount.owner}</span>
            <span className="font-mono font-bold text-brand">{clubConfig.fundAccount.accountNumber}</span>
            <span>{clubConfig.fundAccount.bank}</span>
            <button
              type="button"
              onClick={handleCopyAccount}
              className={`inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand ${copiedAccount ? 'ring-2 ring-brand/40' : ''}`}
              title={t('hero.copyAccount')}
            >
              {copiedAccount ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-700">{t('hero.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('hero.copyAccount')}</span>
                </>
              )}
            </button>
          </div>

          {manual.active || isAdminTier ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-slate-600" data-testid="hero-manual-note">
              {manual.active ? (
                <span>
                  {lang === 'en'
                    ? `Totals include historical figures entered by hand${manual.asOf ? ` up to ${manual.asOf}` : ''}, from before the ledger existed.`
                    : lang === 'zh'
                      ? `合计包含手动录入的历史数据${manual.asOf ? `（截至 ${manual.asOf}）` : ''}，对应账目建立之前的时期。`
                      : `Tổng đã cộng cả số liệu lịch sử nhập tay${manual.asOf ? ` đến ${manual.asOf}` : ''}, tính cho giai đoạn trước khi có sao kê.`}
                  {manual.note && pickText(manual.note, lang) ? ` ${pickText(manual.note, lang)}` : ''}
                </span>
              ) : null}
              <AdminEditButton contentKey="home.manual" />
            </p>
          ) : null}

          <nav className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm" aria-label={t('hero.exploreTitle')}>
            <span className="font-semibold text-slate-900">{t('hero.exploreTitle')}</span>
            {quickLinks.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigatePage && onNavigatePage(item.key)}
                className="group inline-flex min-h-6 items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            ))}
          </nav>
        </div>
      </section>
    </>
  );
}
