import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  FileSpreadsheet,
  FolderKanban,
  HardDrive,
  Heart,
  HeartHandshake,
  ListChecks,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Share2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useLanguage } from '../lib/i18n';
import LanguageSwitcher from './LanguageSwitcher';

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
          fill="#FF6B2C"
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
          fill="#FF6B2C"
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
  activePage = 'home',
  campaigns = [],
  tasks = [],
  announcements = [],
  onNavigatePage,
  onOpenSidePanel,
  onOpenDonate,
  onOpenAuth,
  onLogout,
}) {
  const { t } = useLanguage();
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
  const isBOD = Boolean(
    accessInfo?.isSuperManager ||
      accessInfo?.department === 'EXECUTIVE' ||
      accessInfo?.department === 'WEB DEVELOPER'
  );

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

  const notifications = useMemo(() => {
    const list = [];
    (campaigns || []).slice(0, 5).forEach((camp) => {
      list.push({
        id: `camp-${camp.id}`,
        badge: t('nav.campaigns'),
        badgeClass: 'bg-orange-50 text-[#FF6B2C]',
        title: camp.title,
        subtitle: `${camp.category || 'Gây quỹ'} • ${camp.location || 'IGNISIA PTNK'}`,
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
      visibleTasks.slice(0, 8).forEach((task) => {
        list.push({
          id: `task-${task.id}-${task.status}`,
          badge: `Task • ${task.department}`,
          badgeClass: 'bg-sky-50 text-sky-700',
          title: task.title,
          subtitle: `${task.assigneeName || task.department}${
            task.dueDate ? ` • ${task.dueDate}` : ''
          }`,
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
          badge: a.department === 'ALL' ? t('nav.internalFeed') : `Ban ${a.department}`,
          badgeClass: 'bg-emerald-50 text-emerald-700',
          title: a.title || (a.content || '').slice(0, 60),
          subtitle: `${a.author || 'BOD'} • ${a.createdAt || ''}`,
          page: 'internal',
          subTab: 'feed',
        });
      });
    }
    return list;
  }, [campaigns, tasks, announcements, canAccessInternal, isBOD, accessInfo, currentUser, t]);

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
    if (onNavigatePage) onNavigatePage(page, subTab);
  };

  const dropdownGroups = [
    {
      key: 'campaigns',
      label: t('nav.campaigns'),
      isActive: activePage === 'campaigns' || activePage === 'statement' || activePage === 'map',
      items: [
        {
          label: t('nav.campaignsFundraising'),
          desc: t('nav.campaignsFundraisingDesc'),
          href: '/chien-dich',
          icon: HeartHandshake,
          page: 'campaigns',
          subTab: 'list',
        },
        {
          label: t('nav.map'),
          desc: t('nav.mapDesc'),
          href: '/ban-do-thien-nguyen',
          icon: MapPin,
          page: 'map',
          subTab: null,
        },
        {
          label: t('nav.scheduleClub'),
          desc: t('nav.scheduleClubDesc'),
          href: '/thoi-khoa-bieu',
          icon: CalendarDays,
          page: 'campaigns',
          subTab: 'schedule',
        },
        {
          label: t('nav.statement'),
          desc: t('nav.statementDesc'),
          href: '/sao-ke',
          icon: FileSpreadsheet,
          page: 'statement',
          subTab: null,
        },
      ],
    },
    {
      key: 'club',
      label: t('nav.clubIgnisia'),
      isActive: activePage === 'social' || activePage === 'about',
      items: [
        {
          label: t('nav.social'),
          desc: t('nav.socialDesc'),
          href: '/mang-xa-hoi',
          icon: Share2,
          page: 'social',
          subTab: null,
        },
        {
          label: t('nav.aboutClub'),
          desc: t('nav.aboutClubDesc'),
          href: '/ve-ignisia',
          icon: Users,
          page: 'about',
          subTab: null,
        },
      ],
    },
    ...(canAccessInternal
      ? [
          {
            key: 'internal',
            label: t('nav.internal'),
            isPill: true,
            isActive: activePage === 'internal',
            items: [
              {
                label: t('nav.internalDrive'),
                desc: t('nav.internalDriveDesc'),
                href: '/noi-bo',
                icon: HardDrive,
                page: 'internal',
                subTab: 'drive',
              },
              {
                label: t('nav.internalFeed'),
                desc: t('nav.internalFeedDesc'),
                href: '/noi-bo',
                icon: Megaphone,
                page: 'internal',
                subTab: 'feed',
              },
              {
                label: t('nav.internalTasks'),
                desc: t('nav.internalTasksDesc'),
                href: '/noi-bo',
                icon: ListChecks,
                page: 'internal',
                subTab: 'tasks',
              },
            ],
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Hamburger + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidePanel}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 transition hover:border-[#FF6B2C] hover:bg-orange-50 hover:text-[#FF6B2C]"
            aria-label="Mở menu điều hướng"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <a
            href="/"
            onClick={(e) => handleDirectNav(e, 'home')}
            className="flex items-center gap-2.5"
          >
            <img
              src={clubConfig.logo}
              alt={`Logo ${clubConfig.name}`}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#FF6B2C]/30"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  Ignisia<span className="text-[#FF6B2C]">.ptnk</span>
                </span>
                <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              </div>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {t('nav.tagline')}
              </p>
            </div>
          </a>
        </div>

        {/* Center Nav */}
        <nav
          ref={navContainerRef}
          aria-label="Điều hướng chính"
          className="hidden items-center gap-4 lg:flex"
        >
          <a
            href="/"
            onClick={(e) => handleDirectNav(e, 'home')}
            className={`px-2 py-1.5 text-sm transition ${
              activePage === 'home'
                ? 'font-extrabold text-[#FF6B2C]'
                : 'font-semibold text-slate-600 hover:text-[#FF6B2C]'
            }`}
          >
            {t('nav.home')}
          </a>
          {dropdownGroups.map((group) => {
            const isOpen = openMenuKey === group.key;
            return (
              <div
                key={group.key}
                className="relative"
                onMouseEnter={() => setOpenMenuKey(group.key)}
                onMouseLeave={() => setOpenMenuKey(null)}
              >
                <button
                  type="button"
                  onClick={() => setOpenMenuKey((prev) => (prev === group.key ? null : group.key))}
                  aria-expanded={isOpen}
                  className={
                    group.isPill
                      ? `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                          group.isActive || isOpen
                            ? 'bg-[#FF6B2C] text-white shadow-xs'
                            : 'border border-orange-200 bg-orange-50 text-[#FF6B2C] hover:bg-orange-100'
                        }`
                      : `inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm transition ${
                          group.isActive || isOpen
                            ? 'bg-orange-50/80 font-extrabold text-[#FF6B2C]'
                            : 'font-semibold text-slate-600 hover:text-[#FF6B2C]'
                        }`
                  }
                >
                  {group.isPill && <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-7">
                    <div className="animate-mascot-pull pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
                      <CuteWhiteFlameMascot />
                    </div>
                    <div className="animate-dropdown-reveal relative overflow-hidden rounded-2xl border-2 border-orange-200/90 bg-white p-2 shadow-xl shadow-orange-100/80">
                      <div className="mb-1 flex items-center justify-center gap-1 rounded-xl bg-orange-50/70 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FF6B2C]">
                        <Sparkles className="h-3 w-3" />
                        <span>{group.label}</span>
                      </div>
                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <a
                              key={item.href + item.subTab}
                              href={item.href}
                              onClick={(e) => handleDirectNav(e, item.page, item.subTab)}
                              className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-orange-50"
                            >
                              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-100/80 text-[#FF6B2C] transition group-hover:bg-[#FF6B2C] group-hover:text-white">
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-extrabold text-slate-900 group-hover:text-[#FF6B2C]">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                                  {item.desc}
                                </p>
                              </div>
                            </a>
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
        <div className="flex items-center gap-2">
          {/* Nút chuyển ngôn ngữ 1 chạm: VI -> EN -> 简中 */}
          <LanguageSwitcher />

          <div ref={notifContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className={`relative rounded-full border p-2 transition ${
                notifOpen
                  ? 'border-[#FF6B2C] bg-orange-50 text-[#FF6B2C]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#FF6B2C] hover:bg-orange-50 hover:text-[#FF6B2C]'
              }`}
              title={t('nav.notifTitle')}
              aria-label={t('nav.notifTitle')}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white shadow-2xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="animate-dropdown-reveal absolute right-0 top-full z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">{t('nav.notifTitle')}</p>
                    <p className="text-[10px] text-slate-500">
                      {!canAccessInternal
                        ? 'IGNISIA PTNK'
                        : isBOD
                          ? `BOD • ${accessInfo?.department || 'IGNISIA PTNK'}`
                          : `${accessInfo?.department || 'IGNISIA PTNK'}`}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-[#FF6B2C] hover:bg-orange-100"
                    >
                      <CheckCheck className="h-3 w-3" />
                      <span>{t('nav.notifReadAll')}</span>
                    </button>
                  )}
                </div>
                <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-400">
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
                            handleDirectNav(e, item.page, item.subTab);
                          }}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-orange-50/50 ${
                            isUnread ? 'bg-orange-50/25' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              isUnread ? 'bg-[#FF6B2C]' : 'bg-slate-200'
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
              </div>
            )}
          </div>

          {currentUser ? (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={onOpenSidePanel}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-3.5 text-xs font-bold text-slate-800 hover:border-[#FF6B2C]"
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={`Ảnh đại diện ${currentUser.fullName}`}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6B2C] text-[11px] font-extrabold text-white">
                    {currentUser.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => onOpenAuth('register', false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
                {t('nav.register')}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login', false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                {t('nav.login')}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenDonate(null)}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF6B2C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e85a1d] active:scale-95 sm:px-5"
          >
            <Heart className="h-4 w-4 fill-white" aria-hidden="true" />
            {t('nav.donate')}
          </button>
        </div>
      </div>
    </header>
  );
}