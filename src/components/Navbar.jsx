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
  UserPlus,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useLanguage } from '../lib/i18n';
import LanguageSwitcher from './LanguageSwitcher';

const READ_NOTIFS_KEY = 'ignisia_ptnk_read_notifs_v1';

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
        badgeClass: 'bg-ember-50 text-ember',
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
          badgeClass: 'bg-slate-50 text-slate-700',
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
          badgeClass: 'bg-moss-50 text-moss-700',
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
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Hamburger + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidePanel}
            className="rounded-md border border-slate-200 p-2 text-slate-700 transition hover:border-ember hover:bg-ember-50 hover:text-ember"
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
              className="h-9 w-9 rounded-full object-cover ring-2 ring-ember/30"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Ignisia<span className="text-ember">.ptnk</span>
                </span>
                <ShieldCheck className="h-4 w-4 text-moss-500" aria-hidden="true" />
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
                ? 'font-bold text-ember'
                : 'font-semibold text-slate-600 hover:text-ember'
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
                      ? `inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                          group.isActive || isOpen
                            ? 'bg-ember text-white'
                            : 'border border-ember-200 bg-ember-50 text-ember hover:bg-ember-100'
                        }`
                      : `inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm transition ${
                          group.isActive || isOpen
                            ? 'bg-ember-50/80 font-bold text-ember'
                            : 'font-semibold text-slate-600 hover:text-ember'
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
                  <div className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-2">
                    <div className="animate-dropdown-reveal relative overflow-hidden rounded-lg border border-line bg-white p-1.5 shadow-pop">
                      <div className="space-y-0.5">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <a
                              key={item.href + item.subTab}
                              href={item.href}
                              onClick={(e) => handleDirectNav(e, item.page, item.subTab)}
                              className="group flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors duration-150 hover:bg-paper-deep"
                            >
                              <Icon
                                className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft transition-colors duration-150 group-hover:text-ember"
                                aria-hidden="true"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-ink group-hover:text-ember">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-xs leading-snug text-ink-soft">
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
                  ? 'border-ember bg-ember-50 text-ember'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-ember hover:bg-ember-50 hover:text-ember'
              }`}
              title={t('nav.notifTitle')}
              aria-label={t('nav.notifTitle')}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-wine-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="animate-dropdown-reveal absolute right-0 top-full z-50 mt-2.5 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-pop sm:w-96">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{t('nav.notifTitle')}</p>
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
                      className="inline-flex items-center gap-1 rounded-md bg-ember-50 px-2.5 py-1 text-[10px] font-bold text-ember hover:bg-ember-100"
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
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-ember-50/50 ${
                            isUnread ? 'bg-ember-50/25' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              isUnread ? 'bg-ember' : 'bg-slate-200'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${item.badgeClass}`}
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
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-3.5 text-xs font-bold text-slate-800 hover:border-ember"
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={`Ảnh đại diện ${currentUser.fullName}`}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ember text-[11px] font-bold text-white">
                    {currentUser.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-wine-200 hover:bg-wine-50 hover:text-wine-600"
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
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-ember hover:text-ember"
              >
                <UserPlus className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                {t('nav.register')}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login', false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-ember hover:text-ember"
              >
                <LogIn className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                {t('nav.login')}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenDonate(null)}
            className="inline-flex items-center gap-2 rounded-md bg-ember px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ember-hover sm:px-5"
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            {t('nav.donate')}
          </button>
        </div>
      </div>
    </header>
  );
}