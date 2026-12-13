import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Check,
  HandHeart,
  Loader2,
  MessageCircle,
  Pencil,
  PartyPopper,
  Share2,
  UserRound,
  UserPlus,
} from 'lucide-react';
import Avatar from './Avatar';
import { AccountSettings, MySupport, ProfileEditForm, useMyDonations } from './ProfileForms';
import PointsPanel from './PointsPanel';
import MyMemberCard from './MyMemberCard';
import VolunteerHistory from './VolunteerHistory';
import { inviteLink } from '../lib/inviteRef';
import { printOrigin } from '../lib/printSheet';
import { useEditAccess } from '../lib/editAccess';
import { noticeDialog } from '../lib/dialog';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { requestLogin } from '../lib/engagement';
import {
  fetchMyFollows,
  getProfileActivity,
  getPublicProfile,
  goToPath,
  goToProfile,
  isFollowing,
  profileErrorMessage,
  toggleFollow,
  useMyProfile,
} from '../lib/profileApi';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { safeHttpUrl } from '../lib/socialUtil';
import { compactCount, formatVnd, timeAgo, useTr } from '../lib/tr';
import { FacebookIcon, TikTokIcon, YouTubeIcon } from './SocialIcons';

const slugOf = (c) =>
  String(c?.code || c?.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');

function usePathname() {
  const [path, setPath] = useState(() => (typeof window === 'undefined' ? '/' : window.location.pathname));
  useEffect(() => {
    const on = () => setPath(window.location.pathname);
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return path;
}

function Notice({ children, action }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-sm leading-relaxed text-slate-600">{children}</p>
      {action}
    </div>
  );
}

function SignInGate({ tr }) {
  return (
    <Notice
      action={
        <button
          type="button"
          onClick={() => requestLogin('login')}
          className="mt-5 rounded-full bg-brand px-6 py-2.5 text-xs font-extrabold text-white hover:bg-brand-hover"
        >
          {tr('Đăng nhập', 'Sign in', '登录')}
        </button>
      }
    >
      {tr('Bạn cần đăng nhập để xem mục này.', 'You need to sign in to see this page.', '请先登录后查看此页面。')}
    </Notice>
  );
}

/* ------------------------------------------------------------------ trang cá nhân */
function ProfileView({ profile, isOwn, clubConfig, campaigns, transactions, onNavigatePage }) {
  const tr = useTr();
  const [tab, setTab] = useState('activity');
  const [activity, setActivity] = useState(null);
  const [follows, setFollows] = useState(null);
  const [followTab, setFollowTab] = useState('club');
  const [following, setFollowing] = useState(false);
  const [clubFollowing, setClubFollowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const donations = useMyDonations(isOwn ? profile : null, transactions, campaigns);

  useEffect(() => {
    setTab('activity');
    setActivity(null);
    if (!profile?.user_id || !isSupabaseConfigured) return;
    getProfileActivity(profile.user_id).then(setActivity).catch(() => setActivity([]));
  }, [profile?.user_id]);

  useEffect(() => {
    if (!isSupabaseConfigured || !profile?.user_id) return;
    if (isOwn) {
      fetchMyFollows()
        .then((rows) => {
          setFollows(rows);
          setClubFollowing(rows.some((r) => r.target_type === 'club'));
        })
        .catch(() => setFollows([]));
    } else {
      isFollowing('user', profile.user_id).then(setFollowing).catch(() => {});
    }
  }, [isOwn, profile?.user_id]);

  const onFollow = async () => {
    setBusy(true);
    try {
      setFollowing(await toggleFollow('user', profile.user_id));
    } catch {
      requestLogin('login');
    } finally {
      setBusy(false);
    }
  };

  const onClubFollow = async () => {
    try {
      const now = await toggleFollow('club', 'ignisia');
      setClubFollowing(now);
      setFollows(await fetchMyFollows());
    } catch {
      // ignore
    }
  };

  const share = async () => {
    const link = `${window.location.origin}/u/${encodeURIComponent(profile.username)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      await noticeDialog({ title: tr('Sao chép liên kết', 'Copy the link', '复制链接'), message: link });
    }
  };

  const invite = async () => {
    const link = inviteLink(profile.username, printOrigin(window.location.origin));
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2200);
    } catch {
      await noticeDialog({ title: tr('Link mời bạn bè', 'Invite link', '邀请链接'), message: link });
    }
  };

  const tabs = [
    ['activity', tr('Hoạt động', 'Activity', '动态')],
    ['points', tr('Điểm đóng góp', 'Contribution points', '贡献积分')],
    ['achievements', tr('Thành tựu', 'Achievements', '成就')],
    ['campaigns', tr('Chiến dịch đồng hành', 'Campaigns joined', '同行的项目')],
    ['donations', tr('Ủng hộ', 'Donations', '捐赠')],
    ['events', tr('Lịch sử thiện nguyện', 'Volunteer history', '志愿历史')],
  ];

  const banner = clubConfig.banner || CLUB_CONFIG.banner;
  const links = [
    [profile.facebook_url, FacebookIcon, 'Facebook'],
    [profile.youtube_url, YouTubeIcon, 'YouTube'],
    [profile.tiktok_url, TikTokIcon, 'TikTok'],
  ].filter(([u]) => safeHttpUrl(u));

  const commentCount = Number(profile.comment_count) || 0;
  const badges = [
    { icon: UserRound, label: tr('Chiến sĩ Ignisia', 'Ignisia warrior', 'Ignisia 战士'), on: true },
    { icon: MessageCircle, label: tr('Người lan tỏa (đã bình luận)', 'Voice of the community (commented)', '社群发声者（已评论）'), on: commentCount > 0 },
    ...(isOwn
      ? [
          { icon: HandHeart, label: tr('Nhà hảo tâm (đã ủng hộ)', 'Donor (has donated)', '爱心人士（已捐赠）'), on: donations.list.length > 0 },
          { icon: Award, label: tr('Đồng hành cùng 3 chiến dịch', 'Walked with 3 campaigns', '同行 3 个项目'), on: donations.campaignCount >= 3 },
        ]
      : []),
  ];

  const targetLabel = (a) => {
    if (a.target_type === 'campaign') {
      const c = campaigns.find((x) => String(x.id) === String(a.target_id));
      return c ? c.title : tr('một chiến dịch', 'a campaign', '一个项目');
    }
    return tr('một bài trên bảng tin', 'a social feed post', '动态中的一篇帖子');
  };

  const openActivity = (a) => {
    if (a.target_type === 'campaign') {
      const c = campaigns.find((x) => String(x.id) === String(a.target_id));
      if (c) goToPath(`/chien-dich/${slugOf(c)}`);
    } else if (onNavigatePage) {
      onNavigatePage('social');
    }
  };

  const clubRow = (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar src={clubConfig.logo} name={clubConfig.name} size={36} />
        <span className="truncate text-sm font-bold text-slate-800">{clubConfig.name}</span>
      </div>
      <button
        type="button"
        onClick={onClubFollow}
        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${clubFollowing ? 'bg-slate-100 text-slate-600' : 'bg-orange-50 text-brand-deep hover:bg-orange-100'}`}
      >
        {clubFollowing ? tr('Đang theo dõi', 'Following', '已关注') : tr('Theo dõi', 'Follow', '关注')}
      </button>
    </div>
  );
  const people = (follows || []).filter((r) => r.target_type === 'user');

  return (
    <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        {banner && (
          <img
            src={optimizeCloudinaryUrl(banner, 'f_auto,q_auto,w_1600')}
            alt=""
            decoding="async"
            className="h-40 w-full object-cover sm:h-60"
          />
        )}
        <div className="relative px-5 pb-5 sm:px-8">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-16">
            <div className="flex items-end gap-4">
              <Avatar src={profile.avatar_url} name={profile.display_name} size={112} className="ring-4 ring-white" />
              <div className="pb-1">
                <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{profile.display_name}</h2>
                {profile.username && <p className="text-sm text-slate-600">@{profile.username}</p>}
                <p className="mt-1 text-xs text-slate-500">
                  <b className="text-slate-800">{compactCount(profile.follower_count || 0, tr)}</b>{' '}
                  {tr('người theo dõi', 'followers', '位关注者')}
                  <span className="mx-2">|</span>
                  <b className="text-slate-800">{compactCount(commentCount, tr)}</b> {tr('bình luận', 'comments', '条评论')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pb-1">
              {isOwn ? (
                <button
                  type="button"
                  onClick={() => onNavigatePage && onNavigatePage('profileedit')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-sun px-4 py-2.5 text-xs font-extrabold text-white hover:bg-brand-sun-hover"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {tr('Chỉnh sửa thông tin', 'Edit profile', '编辑资料')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onFollow}
                  disabled={busy}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold ${following ? 'bg-slate-100 text-slate-700' : 'bg-brand-sun text-white hover:bg-brand-sun-hover'}`}
                >
                  {following ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                  {following ? tr('Đang theo dõi', 'Following', '已关注') : tr('Theo dõi', 'Follow', '关注')}
                </button>
              )}
              {isOwn && profile.username ? (
                <button
                  type="button"
                  onClick={invite}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-orange-50 px-3.5 py-2.5 text-xs font-extrabold text-brand-ember hover:bg-orange-100"
                  data-testid="invite-link-btn"
                >
                  {inviteCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
                  {inviteCopied ? tr('Đã chép link mời', 'Invite link copied', '已复制邀请链接') : tr('Mời bạn bè', 'Invite friends', '邀请朋友')}
                </button>
              ) : null}
              <button
                type="button"
                onClick={share}
                title={tr('Sao chép link trang cá nhân', 'Copy profile link', '复制主页链接')}
                aria-label={tr('Sao chép link trang cá nhân', 'Copy profile link', '复制主页链接')}
                className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 hover:bg-emerald-100"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-slate-700">{profile.bio}</p>}
          {links.length > 0 && (
            <div className="mt-3 flex gap-2">
              {links.map(([u, Icon, name]) => (
                <a key={name} href={safeHttpUrl(u)} target="_blank" rel="noopener noreferrer" aria-label={name} className="rounded-full border border-slate-200 p-2 text-slate-600 hover:border-brand hover:text-brand">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 sm:px-6" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`shrink-0 border-b-2 px-3.5 py-3.5 text-sm font-bold transition ${tab === id ? 'border-brand-sun text-brand-deep' : 'border-transparent text-slate-600 hover:text-brand-deep'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-5 grid gap-5 ${isOwn ? 'lg:grid-cols-[1fr_22rem]' : ''}`}>
        <div className="min-h-[14rem] rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          {tab === 'activity' && (
            activity === null ? (
              <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
            ) : activity.length === 0 ? (
              <p className="text-sm text-slate-500">{tr('Chưa có hoạt động nào.', 'No activity yet.', '暂无动态。')}</p>
            ) : (
              <ul className="space-y-4">
                {activity.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => openActivity(a)} className="block w-full text-left">
                      <p className="text-xs text-slate-500">
                        {tr('Đã bình luận ở', 'Commented on', '评论了')} <b className="text-slate-800">{targetLabel(a)}</b> · {timeAgo(a.created_at, tr)}
                      </p>
                      <p className="mt-1 line-clamp-3 rounded-2xl bg-slate-50 px-3.5 py-2 text-sm text-slate-700 hover:bg-orange-50">{a.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}

          {tab === 'points' && <PointsPanel isOwn={isOwn} userId={profile.user_id} onNavigatePage={onNavigatePage} />}

          {tab === 'achievements' && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {badges.map((b, i) => {
                const Icon = b.icon;
                return (
                  <li key={i} className={`flex items-center gap-3 rounded-2xl border p-3.5 ${b.on ? 'border-orange-200 bg-orange-50/60' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                    <span className={`rounded-xl p-2 ${b.on ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold text-slate-800">{b.label}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'campaigns' && (
            isOwn ? (
              donations.campaignIds.size === 0 ? (
                <p className="text-sm text-slate-500">{tr('Bạn chưa đồng hành cùng chiến dịch nào.', 'You have not joined any campaign yet.', '您还没有参与任何项目。')}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {campaigns
                    .filter((c) => donations.campaignIds.has(c.id))
                    .map((c) => (
                      <button key={c.id} type="button" onClick={() => goToPath(`/chien-dich/${slugOf(c)}`)} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-2.5 text-left hover:border-brand">
                        <img src={optimizeCloudinaryUrl(c.image, 'f_auto,q_auto,w_160')} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                        <span className="line-clamp-2 text-sm font-bold text-slate-800">{c.title}</span>
                      </button>
                    ))}
                </div>
              )
            ) : (
              <p className="text-sm text-slate-500">{tr('Thông tin này được giữ riêng tư.', 'This information is private.', '此信息为私密。')}</p>
            )
          )}

          {tab === 'donations' && (
            isOwn ? (
              <div>
                <p className="text-sm text-slate-700">
                  {tr(`${donations.list.length} lượt ủng hộ, tổng ${formatVnd(donations.total, tr.lang)}.`, `${donations.list.length} donations, ${formatVnd(donations.total, tr.lang)} in total.`, `共 ${donations.list.length} 次捐赠，合计 ${formatVnd(donations.total, tr.lang)}。`)}
                </p>
                <button type="button" onClick={() => onNavigatePage && onNavigatePage('mysupport')} className="mt-3 rounded-full bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-hover">
                  {tr('Xem chi tiết Ủng hộ của tôi', 'See My donations', '查看“我的捐赠”')}
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">{tr('Thông tin ủng hộ được giữ riêng tư.', 'Donation details are private.', '捐赠信息为私密。')}</p>
            )
          )}

          {tab === 'events' && (
            isOwn ? (
              <VolunteerHistory onNavigatePage={onNavigatePage} displayName={profile.display_name} />
            ) : (
              <div className="text-sm text-slate-500">
                <p className="flex items-center gap-2">
                  <PartyPopper className="h-4 w-4 text-brand" aria-hidden="true" />
                  {tr('Lịch sử thiện nguyện được giữ riêng tư.', 'Volunteer history is private.', '志愿历史为私密。')}
                </p>
                <button type="button" onClick={() => onNavigatePage && onNavigatePage('campaigns', 'schedule')} className="mt-3 text-xs font-bold text-brand-deep hover:underline">
                  {tr('Xem lịch hoạt động của câu lạc bộ', 'See the club schedule', '查看社团活动日程')}
                </button>
              </div>
            )
          )}
        </div>

        {isOwn && (
          <aside className="space-y-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="rounded-2xl bg-gradient-to-br from-brand-sun to-brand-light p-5 text-white">
                <p className="text-xs font-semibold">{tr('Đã ủng hộ và đồng hành', 'Donated and walked with us', '已捐赠并同行')}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{formatVnd(donations.total, tr.lang)}</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-orange-50/60 p-3.5">
                  <p className="text-xl font-extrabold tabular-nums text-slate-900">{donations.campaignCount}</p>
                  <p className="text-[11px] text-slate-500">{tr('chiến dịch đã tham gia', 'campaigns joined', '参与的项目')}</p>
                </div>
                <div className="rounded-2xl bg-orange-50/60 p-3.5">
                  <p className="text-xl font-extrabold tabular-nums text-slate-900">{donations.list.length}</p>
                  <p className="text-[11px] text-slate-500">{tr('lượt ủng hộ', 'donations', '次捐赠')}</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">{tr('Đang theo dõi', 'Following', '正在关注')}</h3>
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1 text-xs font-bold">
                {[['club', tr('Tổ chức', 'Organisations', '组织')], ['people', tr('Cá nhân', 'People', '个人')]].map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setFollowTab(id)} className={`rounded-full py-1.5 ${followTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-2">
                {followTab === 'club' ? (
                  clubRow
                ) : people.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">{tr('Không có nội dung hiển thị', 'Nothing to show', '暂无内容')}</p>
                ) : (
                  people.map((p) => (
                    <button key={p.target_id} type="button" onClick={() => p.username && goToProfile(p.username)} className="flex w-full items-center gap-2.5 py-2 text-left">
                      <Avatar src={p.avatar_url} name={p.display_name} size={36} />
                      <span className="truncate text-sm font-bold text-slate-800">{p.display_name || p.username}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ điều phối các trang hồ sơ */
export default function ProfilePage({
  view = 'profile',
  currentUser,
  clubConfig = CLUB_CONFIG,
  transactions = [],
  campaigns = [],
  onNavigatePage,
  onOpenDonate,
}) {
  const tr = useTr();
  const { atLeast } = useEditAccess();
  const isMemberTier = atLeast('member');
  const path = usePathname();
  const mine = useMyProfile(currentUser);
  const [other, setOther] = useState({ loading: false, data: null, error: null });

  const publicName = view === 'profile' && path.startsWith('/u/') ? decodeURIComponent(path.slice(3)).toLowerCase() : '';
  const viewingOther = Boolean(publicName) && publicName !== (mine.profile?.username || '');

  const loadOther = useCallback(async () => {
    if (!viewingOther) return;
    setOther({ loading: true, data: null, error: null });
    try {
      const data = await getPublicProfile(publicName);
      setOther({ loading: false, data, error: null });
    } catch (e) {
      setOther({ loading: false, data: null, error: e });
    }
  }, [publicName, viewingOther]);

  useEffect(() => {
    loadOther();
  }, [loadOther]);

  // Trang của chính mình cũng cần số người theo dõi và bình luận (chỉ có ở hàm công khai).
  const [ownExtra, setOwnExtra] = useState(null);
  useEffect(() => {
    if (!mine.profile?.username || viewingOther || !isSupabaseConfigured) return;
    getPublicProfile(mine.profile.username).then(setOwnExtra).catch(() => setOwnExtra(null));
  }, [mine.profile?.username, viewingOther, mine.profile?.display_name]);

  if (!isSupabaseConfigured) {
    return <Notice>{tr('Cần kết nối Supabase để dùng trang cá nhân.', 'Supabase must be connected to use profiles.', '需要连接 Supabase 才能使用个人主页。')}</Notice>;
  }

  if (viewingOther) {
    if (other.loading || (!other.data && !other.error)) {
      return (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
        </div>
      );
    }
    if (other.error) return <Notice>{profileErrorMessage(other.error, tr)}</Notice>;
    if (!other.data) {
      return <Notice>{tr('Không tìm thấy người dùng này.', 'We could not find this user.', '找不到该用户。')}</Notice>;
    }
    return (
      <ProfileView
        profile={other.data}
        isOwn={false}
        clubConfig={clubConfig}
        campaigns={campaigns}
        transactions={transactions}
        onNavigatePage={onNavigatePage}
      />
    );
  }

  if (!currentUser) return <SignInGate tr={tr} />;

  if (mine.loading && !mine.profile) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
      </div>
    );
  }
  if (mine.error && !mine.profile) return <Notice>{profileErrorMessage(mine.error, tr)}</Notice>;

  const profile = mine.profile || {};

  if (view === 'profileedit') {
    return (
      <>
        <ProfileEditForm
          key={profile.user_id || 'new'}
          currentUser={currentUser}
          profile={profile}
          onSaved={(saved) => {
            mine.setProfile(saved);
          }}
        />
        {isMemberTier && <MyMemberCard />}
      </>
    );
  }
  if (view === 'account') {
    return <AccountSettings currentUser={currentUser} profile={profile} onProfileChange={mine.setProfile} />;
  }
  if (view === 'mysupport') {
    return (
      <MySupport
        profile={profile}
        transactions={transactions}
        campaigns={campaigns}
        onOpenDonate={onOpenDonate}
        onNavigatePage={onNavigatePage}
      />
    );
  }

  return (
    <ProfileView
      profile={{ ...(ownExtra || {}), ...profile }}
      isOwn
      clubConfig={clubConfig}
      campaigns={campaigns}
      transactions={transactions}
      onNavigatePage={onNavigatePage}
    />
  );
}
