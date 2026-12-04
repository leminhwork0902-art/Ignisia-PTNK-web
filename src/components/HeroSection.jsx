import React, { useState } from 'react';
import { ArrowRight, Check, Copy, HeartHandshake } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useLanguage } from '../lib/i18n';

const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    Math.round(num || 0)
  );

export default function HeroSection({
  clubConfig = CLUB_CONFIG,
  stats = { totalIn: 0, totalOut: 0, balance: 0, inCount: 0, outCount: 0 },
  campaignsCount = 0,
  transactionsCount = 0,
  membersCount = 0,
  isLive = false,
  loading = false,
  lastUpdated = '',
  onOpenDonate,
  onNavigatePage,
}) {
  const { t, lang } = useLanguage();
  const [copiedAccount, setCopiedAccount] = useState(false);

  const handleCopyAccount = async () => {
    const acc = clubConfig?.fundAccount?.accountNumber;
    if (!acc) return;
    try {
      await navigator.clipboard.writeText(acc);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard: bỏ qua
    }
  };

  const overviewPages = [
    {
      key: 'campaigns',
      title: t('hero.cardCampTitle'),
      meta: `${campaignsCount} ${t('hero.cardCampSub')}`,
      desc: t('hero.cardCampDesc'),
    },
    {
      key: 'statement',
      title: t('hero.cardStmtTitle'),
      meta: `${transactionsCount} ${t('hero.cardStmtSub')}`,
      desc: t('hero.cardStmtDesc'),
    },
    {
      key: 'social',
      title: t('hero.cardSocialTitle'),
      meta: t('hero.cardSocialSub'),
      desc: t('hero.cardSocialDesc'),
    },
    {
      key: 'about',
      title: `${t('hero.cardAboutTitle')} ${clubConfig.generation}`,
      meta: `${membersCount} ${t('hero.cardAboutSub')}`,
      desc: t('hero.cardAboutDesc'),
    },
  ];

  const syncText = loading
    ? t('hero.syncPending')
    : isLive
      ? t('hero.syncLive')
      : t('hero.syncOffline');

  return (
    <section className="border-b border-line bg-paper pb-14 pt-10 lg:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-ink sm:text-[2.6rem] sm:leading-[1.15]">
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft">
              {lang === 'vi' ? clubConfig.description : t('hero.subtitle')}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                onClick={() => onOpenDonate && onOpenDonate(null)}
                className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ember-hover"
              >
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>{t('hero.ctaDonate')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage && onNavigatePage('statement')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-slate-300 decoration-2 underline-offset-4 transition-colors duration-150 hover:text-ember hover:decoration-ember"
              >
                <span>{t('hero.ctaStatement')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-9 max-w-xl border-t border-line pt-5">
              <h2 className="eyebrow">{t('hero.accountTitle')}</h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                <dt className="text-ink-soft">{t('hero.accountOwner')}</dt>
                <dd className="font-semibold text-ink">{clubConfig.fundAccount.owner}</dd>
                <dt className="text-ink-soft">{t('hero.accountBank')}</dt>
                <dd className="text-ink">{clubConfig.fundAccount.bank}</dd>
                <dt className="text-ink-soft">{t('hero.accountNumber')}</dt>
                <dd className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-semibold tabular-nums text-ink">
                    {clubConfig.fundAccount.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink-soft transition-colors duration-150 hover:border-ember hover:text-ember"
                    title={t('hero.copyAccount')}
                  >
                    {copiedAccount ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-moss" aria-hidden="true" />
                        <span className="text-moss">{t('hero.copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('hero.copyAccount')}</span>
                      </>
                    )}
                  </button>
                </dd>
              </dl>
            </div>
          </div>

          <div className="lg:col-span-5">
            <figure>
              <img
                src={optimizeCloudinaryUrl(clubConfig.banner, 'f_auto,q_auto,w_1200')}
                alt={`Ảnh bìa Câu lạc bộ Thiện nguyện ${clubConfig.name}`}
                width="1200"
                height="675"
                fetchpriority="high"
                decoding="async"
                className="aspect-[4/3] w-full rounded-md border border-line object-cover"
              />
              <figcaption className="mt-3 flex items-center gap-2.5 text-xs text-ink-soft">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_80')}
                  alt={`Logo ${clubConfig.name}`}
                  width="24"
                  height="24"
                  loading="lazy"
                  decoding="async"
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
                <span>
                  {t('hero.fundPrefix')} {clubConfig.name}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>

        <div className="mt-12 border-t-2 border-ink pt-4">
          <h2 className="eyebrow">{t('hero.ledgerTitle')}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
            <div className="bg-white p-4 sm:p-5">
              <dt className="text-xs font-semibold text-ink-soft">{t('hero.statIn')}</dt>
              <dd className="mt-2 text-xl font-bold tabular-nums text-moss sm:text-2xl">
                {formatVND(stats.totalIn)}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">
                {stats.inCount} {t('hero.statInSub')}
              </dd>
            </div>
            <div className="bg-white p-4 sm:p-5">
              <dt className="text-xs font-semibold text-ink-soft">{t('hero.statOut')}</dt>
              <dd className="mt-2 text-xl font-bold tabular-nums text-ink sm:text-2xl">
                {formatVND(stats.totalOut)}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">
                {stats.outCount} {t('hero.statOutSub')}
              </dd>
            </div>
            <div className="bg-white p-4 sm:p-5">
              <dt className="text-xs font-semibold text-ink-soft">{t('hero.statBalance')}</dt>
              <dd className="mt-2 text-xl font-bold tabular-nums text-ember sm:text-2xl">
                {formatVND(stats.balance)}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">{t('hero.statBalanceSub')}</dd>
            </div>
            <div className="bg-white p-4 sm:p-5">
              <dt className="text-xs font-semibold text-ink-soft">{t('hero.statSync')}</dt>
              <dd className="mt-2 text-xl font-bold tabular-nums text-ink sm:text-2xl">
                {lastUpdated || '--:--'}
              </dd>
              <dd className="mt-1 text-xs text-ink-soft">{syncText}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <h2 className="text-xl font-bold tracking-tight text-ink">{t('hero.exploreTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t('hero.exploreSub')}</p>
          </div>
          <ul className="divide-y divide-line border-y border-line lg:col-span-8">
            {overviewPages.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onNavigatePage && onNavigatePage(item.key)}
                  className="group flex w-full items-start justify-between gap-4 py-4 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-ink transition-colors duration-150 group-hover:text-ember">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-ink-soft">
                      {item.desc}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 pt-0.5 text-xs font-medium tabular-nums text-ink-soft">
                    <span>{item.meta}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-colors duration-150 group-hover:text-ember"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
