import React from 'react';
import { ExternalLink, Flame } from 'lucide-react';
import { FacebookIcon, TikTokIcon } from './SocialIcons';
import { SOCIAL_PROFILES, SOCIAL_STATS } from '../data/socialLinks';
import { useContentValue } from '../lib/contentApp';
import { mergeSocialStats } from '../lib/manualStats';
import AdminEditButton from './content/AdminEditButton';
import { formatAsOf } from '../lib/socialStats';
import { compactCount, useTr } from '../lib/tr';

/*
 * Khối "Thành tích mạng xã hội" ở đầu trang Bảng tin, và ảnh đại diện bấm được dùng trên từng bài.
 * Ảnh đại diện là ảnh mùa đông khai báo trong SOCIAL_PROFILES (src/data/socialLinks.js).
 * Bấm ảnh hoặc tên mở trang chủ của CLB trên Facebook / TikTok ở tab mới.
 */

function profileFor(platform) {
  return platform === 'tiktok' ? SOCIAL_PROFILES.tiktok : SOCIAL_PROFILES.facebook;
}

function openLabel(platform, tr) {
  return platform === 'tiktok'
    ? tr('Mở kênh TikTok IGNISIA PTNK', 'Open the IGNISIA PTNK TikTok channel', '打开 IGNISIA PTNK 的 TikTok 频道')
    : tr('Mở trang Facebook Ignisia PTNK', 'Open the Ignisia PTNK Facebook page', '打开 Ignisia PTNK 的 Facebook 主页');
}

/** Ảnh đại diện tròn, bấm vào mở trang chủ của nền tảng. Dùng bản -160 (nhẹ) và -320 (màn hình nét). */
export function ProfileAvatarLink({ platform, size = 38, className = '' }) {
  const tr = useTr();
  const p = profileFor(platform);
  const label = openLabel(platform, tr);
  return (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      data-profile-link={platform === 'tiktok' ? 'tiktok' : 'facebook'}
      className={`block shrink-0 rounded-full outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand ${className}`}
    >
      <img
        src={`${p.avatarBase}-160.jpg`}
        srcSet={`${p.avatarBase}-160.jpg 160w, ${p.avatarBase}-320.jpg 320w`}
        sizes={`${size}px`}
        alt=""
        width={size}
        height={size}
        decoding="async"
        className="rounded-full bg-orange-50 object-cover"
        style={{ width: size, height: size }}
      />
    </a>
  );
}

/** Số dưới 10.000 hiện đủ (1.175), từ 10.000 trở lên hoặc số làm tròn hiện gọn (26,8 N / 26.8K / 26.8 千). */
export function formatStat(value, tr, approx = false) {
  const v = Number(value) || 0;
  if (approx || v >= 10000) return compactCount(v, tr);
  return new Intl.NumberFormat(tr.lang === 'vi' ? 'vi-VN' : 'en-US').format(v);
}

function Stat({ value, label, approx, testId }) {
  return (
    <div className="min-w-0 rounded-2xl bg-slate-50 px-3 py-2.5 text-center" data-stat={testId}>
      <p className="whitespace-nowrap text-base font-extrabold leading-tight tracking-tight text-slate-900 sm:text-xl">
        {approx && <span aria-hidden="true" className="mr-0.5 text-xs font-bold text-slate-400">≈</span>}
        {value}
      </p>
      <p className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-500">{label}</p>
    </div>
  );
}

function ProfileCard({ platform, stats, postCount }) {
  const tr = useTr();
  const p = profileFor(platform);
  const isTikTok = platform === 'tiktok';
  const label = openLabel(platform, tr);
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5" data-profile={platform}>
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <ProfileAvatarLink platform={platform} size={72} className="ring-2 ring-orange-200" />
          <span
            aria-hidden="true"
            className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-white ${
              isTikTok ? 'bg-slate-900' : 'bg-blue-600'
            }`}
          >
            {isTikTok ? <TikTokIcon className="h-3 w-3" /> : <FacebookIcon className="h-3 w-3" />}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <a
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            title={label}
            className="block truncate text-base font-extrabold text-slate-900 hover:text-brand hover:underline"
          >
            {p.name}
          </a>
          <p className="truncate text-xs font-semibold text-slate-500">{isTikTok ? `@${p.handle}` : `facebook.com/${p.handle}`}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {isTikTok ? 'TikTok' : tr('Fanpage Facebook', 'Facebook Page', 'Facebook 主页')}
          </p>
        </div>
        <a
          href={p.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-white transition sm:inline-flex ${
            isTikTok ? 'bg-slate-900 hover:bg-slate-800' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          <span>{tr('Mở trang', 'Open', '打开')}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>

      <div className={`grid gap-2 ${isTikTok ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <Stat
          testId="followers"
          value={formatStat(stats.followers, tr, stats.followersApprox)}
          approx={stats.followersApprox}
          label={tr('Người theo dõi', 'Followers', '粉丝')}
        />
        {isTikTok && (
          <Stat
            testId="likes"
            value={formatStat(stats.likes, tr, stats.likesApprox)}
            approx={stats.likesApprox}
            label={tr('Lượt thích', 'Likes', '获赞')}
          />
        )}
        <Stat testId="following" value={formatStat(stats.following, tr)} label={tr('Đang theo dõi', 'Following', '关注')} />
      </div>

      {postCount > 0 && (
        <p className="text-[11px] font-semibold text-slate-500" data-stat="posts-on-web">
          {isTikTok
            ? tr(`${postCount} video đã lưu trên web`, `${postCount} videos saved on this site`, `网站已收录 ${postCount} 个视频`)
            : tr(`${postCount} bài và video đã lưu trên web`, `${postCount} posts and videos saved on this site`, `网站已收录 ${postCount} 篇帖子和视频`)}
        </p>
      )}

      <a
        href={p.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white transition sm:hidden ${
          isTikTok ? 'bg-slate-900 hover:bg-slate-800' : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        <span>{label}</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}

/**
 * counts: { facebook, tiktok } số bài đã có trên web của từng nền tảng (tính từ dữ liệu thật, không bịa).
 */
export default function SocialProfiles({ counts = {} }) {
  const tr = useTr();
  const manualStats = useContentValue('social.stats', SOCIAL_STATS);
  const live = React.useMemo(() => mergeSocialStats(SOCIAL_STATS, manualStats), [manualStats]);
  const fb = live.facebook;
  const tt = live.tiktok;
  const totalFollowers = (Number(fb.followers) || 0) + (Number(tt.followers) || 0);
  const asOf = formatAsOf(live.asOf, tr.lang);

  return (
    <section
      aria-labelledby="social-stats-title"
      className="mb-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6"
      data-social-profiles
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand">
            <Flame className="h-3.5 w-3.5 fill-brand" aria-hidden="true" />
            <span>{tr('Thành tích mạng xã hội', 'Social media milestones', '社交媒体成绩')}</span>
          </div>
          <h2 id="social-stats-title" className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {tr('IGNISIA PTNK trên Facebook và TikTok', 'IGNISIA PTNK on Facebook and TikTok', 'IGNISIA PTNK 在 Facebook 和 TikTok')}
          </h2>
        </div>
        <p className="flex items-center gap-2 text-xs text-slate-500" data-stat="total-followers">
          {tr('Tổng người theo dõi', 'Total followers', '粉丝总数')}: <strong className="text-slate-900">≈ {compactCount(totalFollowers, tr)}</strong>
          <AdminEditButton contentKey="social.stats" />
        </p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <ProfileCard platform="facebook" stats={fb} postCount={counts.facebook || 0} />
        <ProfileCard platform="tiktok" stats={tt} postCount={counts.tiktok || 0} />
      </div>

      {asOf && (
        <p className="mt-3 text-[11px] text-slate-400">
          {tr(`Số liệu theo trang chính thức, cập nhật ngày ${asOf}.`, `Figures from the official pages, as of ${asOf}.`, `数据来自官方主页，更新于 ${asOf}。`)}
        </p>
      )}
    </section>
  );
}
