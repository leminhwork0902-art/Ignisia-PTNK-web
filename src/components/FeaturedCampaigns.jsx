import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, HandHeart, Lock, MapPin, ShoppingBag, Users } from 'lucide-react';
import HeartButton from './HeartButton';
import { useHeartCounts } from '../lib/engagement';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { formatVnd, useTr } from '../lib/tr';
import { isCampaignEnded, isMerchOrWorkshopItem } from './CampaignSection';

const pctOf = (c) => {
  const goal = Number(c.goal) || 0;
  if (goal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((Number(c.raised) || 0) / goal) * 100)));
};

/**
 * Chiến dịch nổi bật (kiểu thiennguyen.app) + ấn phẩm / workshop được ủng hộ và quan tâm nhiều nhất.
 * Điểm nổi bật = lượt ủng hộ x3 + lượt quan tâm x2 + % tiến độ / 10. Chiến dịch đang mở được ưu tiên hơn đã kết thúc.
 */
export default function FeaturedCampaigns({ campaigns = [], onSelectCampaign, onOpenDonate, onNavigatePage }) {
  const tr = useTr();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);

  const ids = useMemo(() => campaigns.map((c) => c.id), [campaigns]);
  const heartsOf = useHeartCounts('campaign', ids);

  const ranked = useMemo(() => {
    const score = (c) =>
      (Number(c.supporters) || 0) * 3 + heartsOf(c.id) * 2 + pctOf(c) / 10;
    const sorter = (a, b) => {
      const endA = isCampaignEnded(a) ? 1 : 0;
      const endB = isCampaignEnded(b) ? 1 : 0;
      if (endA !== endB) return endA - endB;
      return score(b) - score(a);
    };
    const projects = campaigns.filter((c) => !isMerchOrWorkshopItem(c)).sort(sorter);
    const items = campaigns.filter((c) => isMerchOrWorkshopItem(c)).sort(sorter);
    return { projects: projects.slice(0, 5), items: items.slice(0, 3) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaigns, heartsOf(campaigns[0]?.id), ids.map((id) => heartsOf(id)).join(',')]);

  const slides = ranked.projects;
  const count = slides.length;

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 6500);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (campaigns.length === 0) {
    // Chưa có chiến dịch nào: vẫn hiện khung để người xem biết mục này tồn tại.
    return (
      <div className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {tr('Chiến dịch nổi bật', 'Featured campaigns', '精选项目')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigatePage && onNavigatePage('campaigns', 'list')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 transition hover:text-[#FF6B2C]"
          >
            <span>{tr('Xem tất cả', 'View all', '查看全部')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 rounded-3xl border border-dashed border-slate-200 bg-white/70 px-6 py-10 text-center">
          <p className="text-sm text-slate-500">
            {tr(
              'Chưa có chiến dịch nào. Chiến dịch nổi bật sẽ hiện ở đây ngay khi có chiến dịch được đăng.',
              'No campaigns yet. Featured campaigns will appear here as soon as one is published.',
              '暂无项目。有项目发布后，精选项目会显示在这里。'
            )}
          </p>
        </div>
      </div>
    );
  }

  const go = (delta) => setIndex((i) => (i + delta + count) % count);
  const current = slides[index];
  const goAll = () => onNavigatePage && onNavigatePage('campaigns', 'list');

  return (
    <div className="mt-10 space-y-10">
      {current && (
        <section aria-label={tr('Chiến dịch nổi bật', 'Featured campaign', '精选项目')}>
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {tr('Chiến dịch nổi bật', 'Featured campaigns', '精选项目')}
            </h2>
            <button
              type="button"
              onClick={goAll}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 transition hover:text-[#FF6B2C]"
            >
              <span>{tr('Xem tất cả', 'View all', '查看全部')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className="mt-4"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onTouchStart={(e) => {
              touchX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchX.current === null || count < 2) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelectCampaign && onSelectCampaign(current)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCampaign && onSelectCampaign(current);
                }
              }}
              className="group relative block w-full cursor-pointer overflow-hidden rounded-3xl bg-slate-100 text-left shadow-sm"
              aria-label={current.title}
            >
              <img
                key={current.id}
                src={optimizeCloudinaryUrl(current.image, 'f_auto,q_auto,w_1400')}
                alt={current.title}
                decoding="async"
                className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.02] sm:aspect-[16/7]"
              />
              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(-1);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/55 p-2 text-white backdrop-blur transition hover:bg-slate-900/75"
                    aria-label={tr('Chiến dịch trước', 'Previous', '上一个')}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/55 p-2 text-white backdrop-blur transition hover:bg-slate-900/75"
                    aria-label={tr('Chiến dịch sau', 'Next', '下一个')}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-900/80 px-4 py-3 text-white sm:inset-x-4 sm:bottom-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate text-sm font-extrabold tracking-tight sm:text-base">
                      {formatVnd(current.raised)}
                    </span>
                    <span className="shrink-0 font-extrabold">{pctOf(current)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                    <div
                      className={`h-full rounded-full ${
                        isCampaignEnded(current)
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-amber-300 via-[#FF6B2C] to-rose-500'
                      }`}
                      style={{ width: `${pctOf(current)}%` }}
                    />
                  </div>
                </div>
                {isCampaignEnded(current) ? (
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-slate-200"
                    title={tr('Đã kết thúc, chuyển khoản đã khóa', 'Ended, donations are closed', '已结束，捐赠已关闭')}
                  >
                    <Lock className="h-4 w-4" />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDonate && onOpenDonate(current);
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#FF6B2C] shadow-md transition hover:scale-105 active:scale-95"
                    aria-label={tr('Ủng hộ chiến dịch này', 'Donate to this campaign', '支持这个项目')}
                    title={tr('Ủng hộ chiến dịch này', 'Donate to this campaign', '支持这个项目')}
                  >
                    <HandHeart className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="px-1 pt-3.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#FF6B2C]">
                <span>{current.category}</span>
                {current.code && (
                  <span className="rounded bg-orange-50 px-1.5 py-0.5 font-mono text-[10px]">#{current.code}</span>
                )}
              </div>
              <h3 className="mt-1 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{current.title}</h3>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="inline-flex flex-wrap items-center gap-x-1.5 font-medium">
                  <Users className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
                  {tr(
                    `${current.supporters || 0} lượt ủng hộ`,
                    `${current.supporters || 0} donations`,
                    `${current.supporters || 0} 次捐赠`
                  )}
                  <span aria-hidden="true">•</span>
                  {isCampaignEnded(current)
                    ? tr('Đã kết thúc', 'Ended', '已结束')
                    : tr(`Còn ${current.daysLeft} ngày`, `${current.daysLeft} days left`, `还剩 ${current.daysLeft} 天`)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <HeartButton type="campaign" id={current.id} variant="chip" />
                  {current.location && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B2C]">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {current.location}
                    </span>
                  )}
                </span>
              </div>
            </div>

            {count > 1 && (
              <div className="mt-3 flex justify-center gap-1.5" role="tablist">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={s.title}
                    onClick={() => setIndex(i)}
                    className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-[#FF6B2C]' : 'w-1.5 bg-slate-300'}`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {ranked.items.length > 0 && (
        <section aria-label={tr('Ấn phẩm và workshop nổi bật', 'Featured merch and workshops', '精选周边与工作坊')}>
          <div className="flex items-end justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              <ShoppingBag className="h-5 w-5 text-[#FF6B2C]" aria-hidden="true" />
              {tr('Ấn phẩm và workshop nổi bật', 'Featured merch and workshops', '精选周边与工作坊')}
            </h2>
            <button
              type="button"
              onClick={goAll}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 transition hover:text-[#FF6B2C]"
            >
              <span>{tr('Xem tất cả', 'View all', '查看全部')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.items.map((c) => (
              <article
                key={c.id}
                className="group cursor-pointer"
                onClick={() => onSelectCampaign && onSelectCampaign(c)}
              >
                <div className="relative overflow-hidden rounded-3xl bg-slate-100">
                  <img
                    src={optimizeCloudinaryUrl(c.image, 'f_auto,q_auto,w_700')}
                    alt={c.title}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-slate-900/80 px-3.5 py-2.5 text-white">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-extrabold">{formatVnd(c.raised)}</span>
                      <span className="font-extrabold">{pctOf(c)}%</span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/30">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 via-[#FF6B2C] to-rose-500"
                        style={{ width: `${pctOf(c)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="px-1 pt-3">
                  <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-slate-900 transition group-hover:text-[#FF6B2C]">
                    {c.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Users className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
                      {tr(
                        `${c.supporters || 0} lượt ủng hộ`,
                        `${c.supporters || 0} donations`,
                        `${c.supporters || 0} 次捐赠`
                      )}
                    </span>
                    <HeartButton type="campaign" id={c.id} variant="chip" className="mr-0" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
