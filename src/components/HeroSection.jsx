import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  FileSpreadsheet,
  Flame,
  HeartHandshake,
  Newspaper,
  PanelLeftOpen,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useLanguage } from '../lib/i18n';
import FeaturedCampaigns from './FeaturedCampaigns';

const formatVND = (num) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    Math.round(num || 0)
  );

function useAnimatedNumber(targetValue, duration = 650) {
  const numericTarget = Number(targetValue) || 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const previousRef = useRef(numericTarget);

  useEffect(() => {
    const startValue = previousRef.current;
    if (startValue === numericTarget) return;
    let frameId;
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (numericTarget - startValue) * eased;
      setDisplayValue(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousRef.current = numericTarget;
        setDisplayValue(numericTarget);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numericTarget, duration]);

  return displayValue;
}

export default function HeroSection({
  clubConfig = CLUB_CONFIG,
  stats,
  campaignsCount = 0,
  transactionsCount = 0,
  membersCount = 0,
  campaigns = [],
  onSelectCampaign,
  onOpenDonate,
  onOpenSidePanel,
  onNavigatePage,
}) {
  const { t, lang } = useLanguage();
  const [copiedAccount, setCopiedAccount] = useState(false);

  const animatedTotalIn = useAnimatedNumber(stats?.totalIn || 0);
  const animatedTotalOut = useAnimatedNumber(stats?.totalOut || 0);
  const animatedBalance = useAnimatedNumber(stats?.balance || 0);

  const handleCopyAccount = async () => {
    const acc = clubConfig?.fundAccount?.accountNumber;
    if (!acc) return;
    try {
      await navigator.clipboard.writeText(acc);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const overviewPages = [
    {
      key: 'campaigns',
      title: t('hero.cardCampTitle'),
      subtitle: `${campaignsCount} ${t('hero.cardCampSub')}`,
      desc: t('hero.cardCampDesc'),
      icon: Sparkles,
      accent: 'bg-orange-50 text-[#FF6B2C] ring-1 ring-orange-200/60',
    },
    {
      key: 'statement',
      title: t('hero.cardStmtTitle'),
      subtitle: `${transactionsCount} ${t('hero.cardStmtSub')}`,
      desc: t('hero.cardStmtDesc'),
      icon: FileSpreadsheet,
      accent: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60',
    },
    {
      key: 'social',
      title: t('hero.cardSocialTitle'),
      subtitle: t('hero.cardSocialSub'),
      desc: t('hero.cardSocialDesc'),
      icon: Newspaper,
      accent: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/60',
    },
    {
      key: 'about',
      title: `${t('hero.cardAboutTitle')} ${clubConfig.generation}`,
      subtitle: `${membersCount} ${t('hero.cardAboutSub')}`,
      desc: t('hero.cardAboutDesc'),
      icon: Users,
      accent: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/60',
    },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-orange-50/80 via-white to-slate-50/60 pb-16 pt-10 lg:pt-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-orange-200/25 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/90 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-[#FF6B2C] shadow-xs">
              <Flame className="h-4 w-4 fill-[#FF6B2C] text-[#FF6B2C]" aria-hidden="true" />
              <span>
                {t('hero.clubPrefix')} {clubConfig.name} • {clubConfig.generation}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              {t('hero.titleBefore')}{' '}
              <span className="bg-gradient-to-r from-[#FF6B2C] to-amber-500 bg-clip-text text-transparent">
                {t('hero.titleHighlight')}
              </span>{' '}
              {t('hero.titleAfter')}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {lang === 'vi' ? clubConfig.description : t('hero.subtitle')}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenDonate(null)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6B2C] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-200/80 transition hover:bg-[#e85a1d] active:scale-95"
              >
                <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                <span>{t('hero.ctaDonate')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage && onNavigatePage('statement')}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 shadow-2xs transition hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                <span>{t('hero.ctaStatement')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenSidePanel}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-slate-100/90 px-4 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200/70"
              >
                <PanelLeftOpen className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
                <span>{t('hero.ctaMenu')}</span>
              </button>
            </div>

            {/* Verified Fund Account Pill */}
            <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-2xs">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('hero.accountLabel')}</span>
              </span>
              <span className="font-bold text-slate-900">{clubConfig.fundAccount.owner}</span>
              <span className="text-slate-300">|</span>
              <span className="font-mono font-extrabold text-[#FF6B2C]">
                {clubConfig.fundAccount.accountNumber}
              </span>
              <span className="rounded-md bg-pink-50 px-2 py-0.5 font-semibold text-pink-600">
                {clubConfig.fundAccount.bank}
              </span>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]"
                title={t('hero.copyAccount')}
              >
                {copiedAccount ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-600">{t('hero.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{t('hero.copyAccount')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Banner Visual */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-2.5 shadow-xl shadow-orange-100/60">
              <div className="relative overflow-hidden rounded-2xl">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.banner, 'f_auto,q_auto,w_1200')}
                  alt={`Ảnh bìa Câu lạc bộ Thiện nguyện ${clubConfig.name}`}
                  fetchPriority="high"
                  decoding="async"
                  className="aspect-video w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-3">
                  <img
                    src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                    alt={`Logo ${clubConfig.name}`}
                    width="40"
                    height="40"
                    loading="lazy"
                    decoding="async"
                    className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#FF6B2C]/30"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {t('hero.fundPrefix')} {clubConfig.name}
                    </p>
                    <p className="text-xs text-slate-500">{t('hero.fundSync')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDonate(null)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-200/80"
                  title="VietQR"
                >
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>Quét QR</span>
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Chiến dịch nổi bật + ấn phẩm / workshop nổi bật (v2.0) */}
        <FeaturedCampaigns
          campaigns={campaigns}
          onSelectCampaign={onSelectCampaign}
          onOpenDonate={onOpenDonate}
          onNavigatePage={onNavigatePage}
        />

        {/* Realtime Transparency Metric Cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-emerald-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('hero.statIn')}
              </span>
              <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-emerald-600">
              {formatVND(animatedTotalIn)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.inCount} {t('hero.statInSub')}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:border-rose-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('hero.statOut')}
              </span>
              <span className="rounded-xl bg-rose-50 p-2 text-rose-600">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-rose-600">
              {formatVND(animatedTotalOut)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.outCount} {t('hero.statOutSub')}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-200/70 bg-white p-5 shadow-2xs transition hover:border-orange-300 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('hero.statBalance')}
              </span>
              <span className="rounded-xl bg-orange-50 p-2 text-[#FF6B2C]">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#FF6B2C]">
              {formatVND(animatedBalance)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{t('hero.statBalanceSub')}</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#FF6B2C] to-orange-500 p-5 text-white shadow-md shadow-orange-200/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-100">
                {t('hero.statTransparency')}
              </span>
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold">{transactionsCount} {t('hero.statPublic')}</p>
            <p className="mt-1 text-xs text-orange-100">{t('hero.statPublicSub')}</p>
          </div>
        </div>

        {/* 4 Khối điều hướng nhanh */}
        <div className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{t('hero.exploreTitle')}</h2>
              <p className="text-xs text-slate-500">{t('hero.exploreSub')}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {overviewPages.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigatePage && onNavigatePage(item.key)}
                  className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-xl p-2.5 ${item.accent}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#FF6B2C]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-slate-900 group-hover:text-[#FF6B2C]">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-bold text-[#FF6B2C]">{item.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}