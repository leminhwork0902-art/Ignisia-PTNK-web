import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  BellOff,
  BellRing,
  ChevronDown,
  FileSpreadsheet,
  FolderKanban,
  Heart,
  HeartHandshake,
  Home,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useLanguage } from '../lib/i18n';
import { useTr, timeAgo } from '../lib/tr';
import { buildNavGroups, groupIsActive, isNavItemActive } from '../lib/navConfig';
import { TIER } from '../lib/permissions';
import { proposalKindLabel } from '../lib/proposals';
import { getTodayVn } from '../lib/time';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import BrandWordmark from '../lib/brand';
import LanguageSwitcher from './LanguageSwitcher';
import UserMenu from './UserMenu';
import { useSiteNotices } from '../lib/noticesApp';
import { usePush } from '../lib/push';
import { goToPath } from '../lib/profileApi';

const READ_NOTIFS_KEY = 'ignisia_ptnk_read_notifs_v1';

/* Linh vật bé lửa trắng cầm que diêm đứng kéo menu thả xuống */
function CuteWhiteFlameMascot() {
  return (
    <svg
      viewBox="0 0 110 76"
      className="pointer-events-none h-12 w-18 drop-shadow-sm"
      aria-hidden="true"
    >
      <g className="animate-flame-wiggle">
        <line
          x1="84"
          y1="66"
          x2="96"
          y2="24"
          stroke="#B45309"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M96 6 C103 14 106 21 101 27 C97 31 91 30 89 25 C87 20 91 13 96 6 Z"
          style={{ fill: 'rgb(var(--brand))' }}
        />
        <path
          d="M96 12 C100 17 101 21 98 25 C96 27 93 26 92 23 C91 20 93 16 96 12 Z"
          fill="#FACC15"
        />
        <ellipse cx="95" cy="26" rx="4.5" ry="3.5" fill="#991B1B" />
      </g>
      <g className="animate-flame-wiggle">
        <path
          d="M44 4 C49 11 53 16 49 22 C46 25 40 25 38 20 C36 15 40 10 44 4 Z"
          style={{ fill: 'rgb(var(--brand))' }}
        />
        <path
          d="M44 10 C47 14 48 17 46 20 C44 22 41 21 40 18 C39 16 42 13 44 10 Z"
          fill="#FDE047"
        />
      </g>
      <path
        d="M27 65 C27 53 33 47 45 47 C57 47 63 53 63 65 Z"
        fill="#FFFFFF"
        stroke="#7C2D12"
        strokeWidth="2.4"
      />
      <circle
        cx="45"
        cy="34"
        r="16.5"
        fill="#FFFFFF"
        stroke="#7C2D12"
        strokeWidth="2.4"
      />
      <path
        d="M35 31 L39.5 33.5 L35 36"
        fill="none"
        stroke="#7C2D12"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M55 31 L50.5 33.5 L55 36"
        fill="none"
        stroke="#7C2D12"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="34.5" cy="38.5" rx="2.8" ry="1.7" fill="#FDA4AF" />
      <ellipse cx="55.5" cy="38.5" rx="2.8" ry="1.7" fill="#FDA4AF" />
      <path
        d="M41.5 38.5 Q45 43.5 48.5 38.5 Z"
        fill="#FB7185"
        stroke="#7C2D12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <ellipse
        cx="31"
        cy="65"
        rx="5.2"
        ry="3.8"
        fill="#FFFFFF"
        stroke="#7C2D12"
        strokeWidth="2.2"
      />
      <ellipse
        cx="59"
        cy="65"
        rx="5.2"
        ry="3.8"
        fill="#FFFFFF"
        stroke="#7C2D12"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export default function Navbar({
  clubConfig = CLUB_CONFIG,
  currentUser,
  accessInfo,
  tier = TIER.GUEST,
  activePage = 'home',
  campaigns = [],
  tasks = [],
  announcements = [],
  proposalFeed = [],
  onNavigatePage,
  onOpenSidePanel,
  onOpenDonate,
  onOpenAuth,
  onOpenSearch,
  onOpenChat,
  onOpenProposals,
  onRefreshNotifications,
  onLogout,
}) {
  const { t } = useLanguage();
  const tr = useTr();
  const [openMenuKey, setOpenMenuKey] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(READ_NOTIFS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const navContainerRef = useRef(null);
  const notifContainerRef = useRef(null);

  const canAccessInternal = Boolean(accessInfo?.isClubMember);
  // Ban điều hành + Dev (email trong danh sách quản trị) thấy mọi đầu việc; Trưởng/Phó ban và thành viên thấy việc của ban mình hoặc giao cho mình.
  const isBOD = tier === TIER.ADMIN;
  const canReviewProposals = tier === TIER.ADMIN;
  const currentPathname = typeof window !== 'undefined' ? window.location.pathname : '';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target)) {
        setOpenMenuKey(null);
      }
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuKey(null);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const todayIso = getTodayVn();
  const siteNotices = useSiteNotices({ uid: currentUser?.id || '', lang: tr.lang || 'vi' });
  const push = usePush();
  const notifications = useMemo(() => {
    // Thông báo của câu lạc bộ (chiến dịch mới, cập nhật chiến dịch đang theo dõi, bài mới, giao dịch, thông báo riêng) lên đầu, cập nhật tức thì.
    const list = siteNotices.slice(0, 8).map((n) => ({ ...n }));
    // Đề xuất: Ban điều hành thấy việc cần duyệt; người gửi thấy kết quả duyệt trong 14 ngày gần đây.
    if (canReviewProposals) {
      proposalFeed
        .filter((p) => p.status === 'pending')
        .slice(0, 6)
        .forEach((p) => {
          list.push({
            id: `prop-${p.id}-pending`,
            badge: tr('Cần duyệt', 'Needs review', '待审核'),
            badgeClass: 'bg-amber-50 text-amber-700',
            title: p.summary || proposalKindLabel(p.kind, tr),
            subtitle: `${p.author_name || ''}${p.author_dept ? ` • ${p.author_dept}` : ''}`,
            proposals: true,
          });
        });
    } else if (tier === TIER.LEAD || tier === TIER.MEMBER) {
      const cutoff = Date.now() - 14 * 86400000;
      proposalFeed
        .filter((p) => p.author_id === currentUser?.id && p.status !== 'pending' && new Date(p.reviewed_at || p.created_at).getTime() > cutoff)
        .slice(0, 6)
        .forEach((p) => {
          const ok = p.status === 'approved';
          list.push({
            id: `prop-${p.id}-${p.status}`,
            badge: ok ? tr('Đề xuất được duyệt', 'Proposal approved', '提案已批准') : tr('Đề xuất bị từ chối', 'Proposal rejected', '提案被拒绝'),
            badgeClass: ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700',
            title: p.summary || proposalKindLabel(p.kind, tr),
            subtitle: p.review_note || timeAgo(p.reviewed_at || p.created_at, tr),
            proposals: true,
          });
        });
    }
    (campaigns || []).slice(0, 5).forEach((camp) => {
      list.push({
        id: `camp-${camp.id}`,
        badge: t('nav.campaigns'),
        badgeClass: 'bg-orange-50 text-brand',
        title: camp.title,
        subtitle: `${camp.category || tr('Gây quỹ', 'Fundraising', '募捐')} • ${camp.location || 'IGNISIA PTNK'}`,
        page: 'campaigns',
        subTab: 'list',
      });
    });
    if (canAccessInternal) {
      const userDept = (accessInfo?.department || '').toUpperCase();
      const userEmail = (currentUser?.email || '').toLowerCase();
      const userName = (currentUser?.fullName || '').toLowerCase();
      const visibleTasks = (tasks || []).filter((task) => {
        if (task.status === 'done') return false;
        if (isBOD) return true;
        const taskDept = (task.department || '').toUpperCase();
        const matchDept = userDept && taskDept === userDept;
        const matchEmail = task.assigneeEmail && task.assigneeEmail.toLowerCase() === userEmail;
        const matchName = userName && (task.assigneeName || '').toLowerCase().includes(userName);
        return matchDept || matchEmail || matchName;
      });
      // Việc quá hạn và sắp đến hạn (trong 2 ngày) lên đầu danh sách.
      const dayDiff = (iso) => (iso ? Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`)) / 86400000) : null);
      const ranked = visibleTasks
        .map((task) => ({ task, diff: dayDiff(task.dueDate) }))
        .sort((x, y) => (x.diff ?? 999) - (y.diff ?? 999));
      ranked.slice(0, 8).forEach(({ task, diff }) => {
        const overdue = diff !== null && diff < 0;
        const soon = diff !== null && diff >= 0 && diff <= 2;
        list.push({
          id: `task-${task.id}-${task.status}-${overdue ? 'late' : soon ? 'soon' : 'ok'}`,
          badge: overdue
            ? tr('Quá hạn', 'Overdue', '已逾期')
            : soon
              ? diff === 0
                ? tr('Hạn hôm nay', 'Due today', '今天截止')
                : tr(`Còn ${diff} ngày`, `${diff} day(s) left`, `还剩 ${diff} 天`)
              : `Task • ${task.department}`,
          badgeClass: overdue ? 'bg-red-50 text-red-700' : soon ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700',
          title: task.title,
          subtitle: `${task.assigneeName || task.department}${task.dueDate ? ` • ${task.dueDate}` : ''}`,
          page: 'internal',
          subTab: 'tasks',
        });
      });
      const visibleAnns = (announcements || []).filter((a) => {
        if (isBOD) return true;
        const annDept = (a.department || 'ALL').toUpperCase();
        return annDept === 'ALL' || (userDept && annDept === userDept);
      });
      visibleAnns.slice(0, 5).forEach((a) => {
        list.push({
          id: `ann-${a.id}`,
          badge: a.department === 'ALL' ? t('nav.internalFeed') : `${tr('Ban', 'Dept.', '部门')} ${a.department}`,
          badgeClass: 'bg-emerald-50 text-emerald-700',
          title: a.title || (a.content || '').slice(0, 60),
          subtitle: `${a.author || 'BOD'} • ${a.createdAt || ''}`,
          page: 'internal',
          subTab: 'feed',
        });
      });
    }
    return list;
  }, [siteNotices, campaigns, tasks, announcements, proposalFeed, canAccessInternal, canReviewProposals, isBOD, tier, accessInfo, currentUser, todayIso, tr, t]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const markAsRead = (id) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [id, ...prev].slice(0, 120);
      try {
        localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleMarkAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => {
      const next = [...new Set([...allIds, ...prev])].slice(0, 150);
      try {
        localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDirectNav = (e, page, subTab = null) => {
    e.preventDefault();
    setOpenMenuKey(null);
    setNotifOpen(false);
    if (onNavigatePage) {
      onNavigatePage(page, subTab);
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Cùng một cấu hình với thanh bên (src/lib/navConfig.js). Pháp lý chỉ nằm ở thanh bên và chân trang.
  const dropdownGroups = buildNavGroups(tr, { isMember: canAccessInternal, isAdmin: isBOD })
    .map((g) => ({
      ...g,
      isActive: groupIsActive(g, activePage),
      isPill: Boolean(g.pill),
      items: g.items.filter((it) => it.where.includes('top')),
    }))
    .filter((g) => g.items.length > 0);

  const handleItem = (e, item) => {
    if (item.action) {
      e.preventDefault();
      setOpenMenuKey(null);
      if (item.action === 'chat' && onOpenChat) onOpenChat();
      else if (item.action === 'donate' && onOpenDonate) onOpenDonate(null);
      return;
    }
    handleDirectNav(e, item.page, item.subTab);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 max-[359px]:gap-1.5 max-[359px]:px-2 sm:px-6 lg:gap-2 lg:px-4 xl:px-8 2xl:max-w-[1480px] 2xl:gap-3">
          {/* Left: Hamburger + Brand */}
          <div className="flex shrink-0 items-center gap-2 max-[359px]:gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenSidePanel}
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-700 transition hover:border-brand hover:bg-orange-50 hover:text-brand"
              aria-label={tr('Mở menu điều hướng', 'Open navigation menu', '打开导航菜单')}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <a
              href="/"
              onClick={(e) => handleDirectNav(e, 'home')}
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
            >
              <img
                src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                alt={`Logo ${clubConfig.name}`}
                width="36"
                height="36"
                className="hidden h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-brand/30 md:max-[1023px]:block min-[1180px]:block xl:h-9 xl:w-9"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <BrandWordmark size="nav" />
                  <ShieldCheck className="hidden h-4 w-4 shrink-0 text-emerald-500 xl:block" aria-hidden="true" />
                </div>
                <p className="hidden text-[11px] font-medium text-slate-500 sm:block min-[1024px]:max-[1279px]:text-[10px]" data-testid="nav-tagline">
                  {t('nav.tagline')}
                </p>
              </div>
            </a>
          </div>

          {/* Center Nav */}
          <nav
            ref={navContainerRef}
            aria-label={tr('Điều hướng chính', 'Main navigation', '主导航')}
            className="hidden shrink-0 items-center whitespace-nowrap lg:flex xl:gap-1 2xl:gap-3"
          >
            <a
              href="/"
              onClick={(e) => handleDirectNav(e, 'home')}
              aria-current={activePage === 'home' ? 'page' : undefined}
              className={`shrink-0 px-1 py-1.5 text-[13px] transition min-[1180px]:max-[1279px]:px-1.5 xl:px-2.5 xl:text-sm ${
                activePage === 'home'
                  ? 'font-extrabold text-brand'
                  : 'font-semibold text-slate-600 hover:text-brand'
              }`}
            >
              {t('nav.home')}
            </a>
            {dropdownGroups.map((group) => {
              const isOpen = openMenuKey === group.key;
              return (
                <div
                  key={group.key}
                  className="relative shrink-0"
                  onMouseEnter={() => setOpenMenuKey(group.key)}
                  onMouseLeave={() => setOpenMenuKey(null)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenMenuKey((prev) => (prev === group.key ? null : group.key))}
                    aria-expanded={isOpen}
                    title={group.shortLabel ? group.label : undefined}
                    className={
                      group.isPill
                        ? `inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-extrabold transition xl:gap-1.5 xl:px-3 ${
                            group.isActive || isOpen
                              ? 'bg-brand text-white shadow-xs'
                              : 'border border-orange-200 bg-orange-50 text-brand hover:bg-orange-100'
                          }`
                        : `inline-flex items-center gap-0.5 rounded-full px-1 py-1.5 text-[13px] transition min-[1180px]:max-[1279px]:px-1.5 xl:gap-1 xl:px-2.5 xl:text-sm ${
                            group.isActive || isOpen
                              ? 'bg-orange-50/80 font-extrabold text-brand'
                              : 'font-semibold text-slate-600 hover:text-brand'
                          }`
                    }
                  >
                    {group.isPill && <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{group.shortLabel || group.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="absolute left-1/2 top-full z-50 w-[20rem] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 whitespace-normal pt-7">
                      <div className="animate-mascot-pull pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
                        <CuteWhiteFlameMascot />
                      </div>
                      <div className="animate-dropdown-reveal relative overflow-hidden rounded-2xl border-2 border-orange-200/90 bg-white p-2 shadow-xl shadow-orange-100/80">
                        <div className="mb-1 flex items-center justify-center gap-1 rounded-xl bg-orange-50/70 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand">
                          <Sparkles className="h-3 w-3" />
                          <span>{group.label}</span>
                        </div>
                        <div className="space-y-1">
                          {group.items.map((item, idx) => {
                            const Icon = item.icon;
                            const prevSubGroup = idx > 0 ? group.items[idx - 1].subGroup : null;
                            const showSubHeader = Boolean(item.subGroupLabel && item.subGroup !== prevSubGroup);
                            const activeItem = isNavItemActive(item, activePage, currentPathname);
                            return (
                              <React.Fragment key={item.id}>
                                {showSubHeader && (
                                  <p className={`${idx > 0 ? 'mt-2 border-t border-slate-100 pt-2' : 'pt-1'} px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500`}>
                                    {item.subGroupLabel}
                                  </p>
                                )}
                                <a
                                  href={item.href || '#'}
                                  onClick={(e) => handleItem(e, item)}
                                  aria-current={activeItem ? 'page' : undefined}
                                  className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                    activeItem
                                      ? 'bg-orange-50/90 ring-1 ring-orange-200/80'
                                      : 'hover:bg-orange-50'
                                  }`}
                                >
                                  <div
                                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                                      activeItem
                                        ? 'bg-brand text-white'
                                        : 'bg-orange-100/80 text-brand group-hover:bg-brand group-hover:text-white'
                                    }`}
                                  >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className={`break-words text-[13px] font-extrabold leading-snug ${
                                        activeItem ? 'text-brand' : 'text-slate-900 group-hover:text-brand'
                                      }`}
                                    >
                                      {item.label}
                                    </p>
                                    <p className="mt-0.5 break-words text-xs leading-snug text-slate-600">
                                      {item.desc}
                                    </p>
                                  </div>
                                </a>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap max-[359px]:gap-1 sm:gap-2">
            {/* Nút chuyển ngôn ngữ 1 chạm: VI -> EN -> 简中 */}
            <LanguageSwitcher />

            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-brand hover:bg-orange-50 hover:text-brand max-[399px]:p-1.5 min-[1700px]:px-3.5"
                data-testid="nav-search"
                title={tr('Tìm kiếm (Ctrl K)', 'Search (Ctrl K)', '搜索 (Ctrl K)')}
                aria-label={tr('Tìm kiếm trên website', 'Search the website', '搜索网站')}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="hidden text-xs font-semibold text-slate-500 min-[1700px]:inline">{tr('Tìm kiếm', 'Search', '搜索')}</span>
                <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-bold text-slate-500 min-[1700px]:inline">Ctrl K</kbd>
              </button>
            )}

            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen && onRefreshNotifications) onRefreshNotifications();
                }}
                className={`relative rounded-full border p-2 transition max-[399px]:p-1.5 ${
                  notifOpen
                    ? 'border-brand bg-orange-50 text-brand'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-brand hover:bg-orange-50 hover:text-brand'
                }`}
                title={t('nav.notifTitle')}
                aria-label={t('nav.notifTitle')}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white shadow-2xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="animate-dropdown-reveal absolute right-0 top-full z-50 mt-2.5 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden whitespace-normal rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">{t('nav.notifTitle')}</p>
                      <p className="text-[10px] text-slate-500">
                        {!canAccessInternal
                          ? 'IGNISIA PTNK'
                          : isBOD
                            ? `${tr('Ban điều hành / Dev', 'Executive / Dev', '执行委员会 / 开发组')} • ${accessInfo?.department || 'IGNISIA PTNK'}`
                            : `${accessInfo?.department || 'IGNISIA PTNK'}`}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-brand hover:bg-orange-100"
                      >
                        <CheckCheck className="h-3 w-3" />
                        <span>{t('nav.notifReadAll')}</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-slate-500">
                        {t('nav.notifEmpty')}
                      </div>
                    ) : (
                      notifications.map((item) => {
                        const isUnread = !readIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={(e) => {
                              markAsRead(item.id);
                              if (item.proposals) {
                                e.preventDefault();
                                setNotifOpen(false);
                                if (onOpenProposals) onOpenProposals();
                                return;
                              }
                              if (item.path) {
                                e.preventDefault();
                                setNotifOpen(false);
                                goToPath(item.path);
                                return;
                              }
                              handleDirectNav(e, item.page, item.subTab);
                            }}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-orange-50/50 ${
                              isUnread ? 'bg-orange-50/25' : 'bg-white'
                            }`}
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                isUnread ? 'bg-brand' : 'bg-slate-200'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${item.badgeClass}`}
                              >
                                {item.badge}
                              </span>
                              <p className="mt-1 line-clamp-1 text-xs font-bold text-slate-900">
                                {item.title}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                {item.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                  {onOpenProposals && (isBOD || tier === TIER.LEAD || tier === TIER.MEMBER) && (
                    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onOpenProposals();
                        }}
                        className="text-xs font-extrabold text-brand hover:underline"
                      >
                        {isBOD
                          ? tr('Mở hộp thư duyệt đề xuất →', 'Open proposal inbox →', '打开提案审核箱 →')
                          : tr('Xem đề xuất của tôi →', 'View my proposals →', '查看我的提案 →')}
                      </button>
                    </div>
                  )}
                  {push.state !== 'unconfigured' && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5" data-testid="push-row">
                      {push.state === 'unsupported' ? (
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          {tr(
                            'Trình duyệt này chưa hỗ trợ thông báo đẩy. Trên iPhone: thêm web vào Màn hình chính rồi mở lại từ đó.',
                            'This browser does not support push notifications. On iPhone: add the site to your Home Screen and open it from there.',
                            '此浏览器暂不支持推送通知。iPhone 请先把网站添加到主屏幕，再从主屏幕打开。'
                          )}
                        </p>
                      ) : push.state === 'denied' ? (
                        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                          <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {tr(
                            'Trình duyệt đang chặn thông báo của trang này. Bạn bật lại trong cài đặt trang web nhé.',
                            'Notifications are blocked for this site. Re-enable them in the site settings.',
                            '此网站的通知已被浏览器阻止，请在网站设置中重新开启。'
                          )}
                        </p>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[11px] leading-snug text-slate-600">
                            {push.state === 'on'
                              ? tr('Đang nhận thông báo đẩy trên thiết bị này.', 'Push notifications are on for this device.', '此设备已开启推送通知。')
                              : tr('Nhận thông báo kể cả khi không mở web.', 'Get notified even when the site is closed.', '即使没有打开网站也能收到通知。')}
                          </p>
                          <button
                            type="button"
                            disabled={push.busy}
                            onClick={() => (push.state === 'on' ? push.disable() : push.enable())}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-brand shadow-xs ring-1 ring-orange-200 transition hover:bg-orange-50 disabled:opacity-60"
                          >
                            {push.state === 'on' ? <BellOff className="h-3 w-3" aria-hidden="true" /> : <BellRing className="h-3 w-3" aria-hidden="true" />}
                            {push.state === 'on' ? tr('Tắt', 'Turn off', '关闭') : tr('Bật thông báo đẩy', 'Turn on push', '开启推送')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {currentUser ? (
              <div className="hidden items-center gap-2 sm:flex">
                <UserMenu currentUser={currentUser} onNavigatePage={onNavigatePage} onLogout={onLogout} />
                <button
                  type="button"
                  onClick={onLogout}
                  className="hidden shrink-0 rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 xl:inline-flex"
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', false)}
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand 2xl:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  {t('nav.register')}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', false)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 transition hover:border-brand hover:text-brand xl:px-3.5"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                  {t('nav.login')}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenDonate(null)}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-brand px-3 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover active:scale-95 max-[359px]:px-2.5 md:px-3.5 xl:px-5"
              aria-label={t('nav.donate')}
              title={t('nav.donate')}
            >
              <Heart className="h-4 w-4 fill-white" aria-hidden="true" />
              {/* 1024–1099px: thanh menu đầy nhất (tài khoản thành viên có thêm nút "Nội bộ"), chỉ giữ biểu tượng trái tim */}
              <span className="hidden md:inline lg:max-[1099px]:hidden">{t('nav.donate')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Thanh điều hướng nhanh 4 nút trên giao diện di động (360px - 767px) */}
      <nav
        aria-label={tr('Điều hướng nhanh trên di động', 'Mobile quick navigation', '移动端快捷导航')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-1 py-1.5">
          <a
            href="/"
            onClick={(e) => handleDirectNav(e, 'home')}
            aria-current={activePage === 'home' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${
              activePage === 'home'
                ? 'font-extrabold text-brand'
                : 'font-semibold text-slate-600 hover:text-brand'
            }`}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{tr('Trang chủ', 'Home', '首页')}</span>
          </a>
          <a
            href="/chien-dich"
            onClick={(e) => handleDirectNav(e, 'campaigns', 'list')}
            aria-current={activePage === 'campaigns' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${
              activePage === 'campaigns'
                ? 'font-extrabold text-brand'
                : 'font-semibold text-slate-600 hover:text-brand'
            }`}
          >
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            <span>{tr('Chiến dịch', 'Campaigns', '项目')}</span>
          </a>
          <a
            href="/sao-ke"
            onClick={(e) => handleDirectNav(e, 'statement')}
            aria-current={activePage === 'statement' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${
              activePage === 'statement'
                ? 'font-extrabold text-brand'
                : 'font-semibold text-slate-600 hover:text-brand'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>{tr('Sao kê', 'Statement', '明细')}</span>
          </a>
          <button
            type="button"
            onClick={onOpenSidePanel}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold text-slate-600 transition hover:text-brand"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>{tr('Danh mục', 'Menu', '菜单')}</span>
          </button>
        </div>
      </nav>
    </>
  );
}