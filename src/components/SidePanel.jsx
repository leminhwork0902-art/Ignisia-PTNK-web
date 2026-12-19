import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Handshake,
  Heart,
  HelpCircle,
  Inbox,
  Landmark,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { buildLegalLinks, buildNavGroups, groupIsActive, isNavItemActive } from '../lib/navConfig';
import { TIER, tierLabel } from '../lib/permissions';
import { useEditGuard } from '../lib/editAccess';
import { useEscapeKey } from '../lib/useEscapeKey';
import { useTr } from '../lib/tr';
import BrandWordmark from '../lib/brand';
import Avatar from './Avatar';
const PolicyDialog = lazy(() => import('./PolicyDialog'));

function inferPageFromPath(pathname = '') {
  const p = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (p === '/') return 'home';
  if (p.startsWith('/chien-dich') || p.startsWith('/thoi-khoa-bieu')) return 'campaigns';
  if (p.startsWith('/ban-do-thien-nguyen')) return 'map';
  if (p.startsWith('/sao-ke')) return 'statement';
  if (p.startsWith('/tai-khoan-thien-nguyen')) return 'charity';
  if (p.startsWith('/gioi-thieu')) return 'intro';
  if (p.startsWith('/ve-ignisia')) return 'about';
  if (p.startsWith('/mang-xa-hoi')) return 'social';
  if (p.startsWith('/bang-xep-hang')) return 'leaderboard';
  if (p.startsWith('/hoi-dap')) return 'faq';
  if (p.startsWith('/nha-tai-tro')) return 'sponsor';
  if (p.startsWith('/dong-hanh')) return 'companion';
  if (p.startsWith('/to-chuc-tin-tuong')) return 'orgs';
  if (p.startsWith('/noi-bo')) return 'internal';
  if (p.startsWith('/quan-ly')) return 'manage';
  return '';
}

/**
 * Thanh bên. Dùng chung cấu hình với thanh điều hướng trên cùng (src/lib/navConfig.js),
 * nên mục nào có ở một nơi thì có ở nơi kia. Mục Pháp lý chỉ nằm ở đây và ở chân trang.
 */
export default function SidePanel({
  clubConfig = CLUB_CONFIG,
  isOpen,
  onClose,
  currentUser,
  accessInfo,
  tier: tierProp,
  activePage: activePageProp = '',
  pendingProposals = 0,
  onNavigatePage,
  onOpenSchedule,
  onOpenClubSettings,
  onOpenAuth,
  onLogout,
  onOpenCreateCampaign,
  onOpenDonate,
  onOpenChat,
  onOpenSearch,
  onOpenLegal,
  legalOpen = false,
  onOpenProposals,
}) {
  const tr = useTr();
  const tier = tierProp || (currentUser ? (accessInfo?.isClubMember ? TIER.MEMBER : TIER.USER) : TIER.GUEST);
  const { mode: editMode, guard } = useEditGuard(tier);
  const isAdmin = tier === TIER.ADMIN;
  const canAccessInternal = Boolean(accessInfo?.isClubMember);
  const currentPathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const activePage = activePageProp || inferPageFromPath(currentPathname);
  const [openSection, setOpenSection] = useState('campaigns');
  const [localLegalTab, setLocalLegalTab] = useState(null);
  const legalTab = onOpenLegal ? null : localLegalTab;
  const openLegal = onOpenLegal || setLocalLegalTab;

  // Hộp thoại pháp lý đang mở (do App giữ) thì Esc chỉ đóng hộp thoại, thanh bên vẫn ở lại.
  useEscapeKey(() => {
    if (localLegalTab) setLocalLegalTab(null);
    else onClose();
  }, isOpen && !legalOpen);

  const groups = useMemo(() => buildNavGroups(tr, { isMember: canAccessInternal, isAdmin }), [tr, canAccessInternal, isAdmin]);
  const legalLinks = useMemo(() => buildLegalLinks(tr), [tr]);

  const utilityShortcuts = useMemo(
    () => [
      { id: 'sc-charity', page: 'charity', icon: Landmark, label: tr('Tài khoản quỹ', 'Fund account', '公益账户') },
      { id: 'sc-faq', page: 'faq', icon: HelpCircle, label: tr('Hỏi đáp', 'FAQ', '问答') },
      { id: 'sc-leaderboard', page: 'leaderboard', icon: Trophy, label: tr('Xếp hạng', 'Leaderboard', '排行榜') },
      { id: 'sc-orgs', page: 'orgs', icon: Building2, label: tr('Tổ chức tin tưởng', 'Trusted orgs', '合作组织') },
      { id: 'sc-sponsor', page: 'sponsor', icon: Handshake, label: tr('Nhà tài trợ', 'Sponsors', '赞助方') },
    ],
    [tr]
  );

  // Khi mở thanh bên, tự mở đúng nhóm chứa trang hiện tại để người dùng dễ định vị.
  useEffect(() => {
    if (!isOpen) return;
    const matched = groups.find((g) => !g.pill && groupIsActive(g, activePage));
    if (matched) setOpenSection(matched.key);
  }, [isOpen, activePage, groups]);

  if (!isOpen) return null;

  const accordionGroups = groups.filter((g) => !g.pill);
  const internalGroup = groups.find((g) => g.key === 'internal');
  const manageItem = groups.find((g) => g.key === 'manage')?.items?.[0] || null;

  const goToPage = (page, subTab = null) => {
    if (onNavigatePage) onNavigatePage(page, subTab);
    else if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    onClose();
  };

  const runItem = (item) => {
    if (item.action === 'donate') {
      onClose();
      onOpenDonate?.(null);
    } else if (item.action === 'chat') {
      onClose();
      onOpenChat?.();
    } else if (item.page === 'campaigns' && item.subTab === 'schedule' && onOpenSchedule) {
      onOpenSchedule();
      onClose();
    } else {
      goToPage(item.page, item.subTab);
    }
  };

  const createMode = editMode('campaign');
  const createLabel =
    createMode === 'propose'
      ? tr('Đề xuất chiến dịch', 'Propose a campaign', '提议新项目')
      : tr('Tạo chiến dịch', 'Create campaign', '创建项目');
  const goProfile = () => goToPage('profile');

  return (
    <>
      <div className="fixed inset-0 z-50 flex">
        <div onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity" />
        <aside
          aria-label={tr('Menu điều hướng', 'Navigation menu', '导航菜单')}
          className="relative z-10 flex h-full w-[340px] max-w-[88vw] flex-col bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between px-6 pb-4 pt-6">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                goToPage('home');
              }}
              className="flex items-center gap-2.5"
            >
              <img
                src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                alt="IGNISIA PTNK"
                width="36"
                height="36"
                decoding="async"
                className="h-9 w-9 rounded-full object-cover ring-2 ring-brand/30"
              />
              <BrandWordmark size="md" />
            </a>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label={tr('Đóng thanh điều hướng', 'Close navigation', '关闭导航')}
            >
              <X className="h-6 w-6 stroke-[1.75]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-8">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSearch?.('');
              }}
              className="mt-2 flex w-full items-center justify-between rounded-full border border-slate-300 bg-white py-2.5 pl-5 pr-4 text-left text-sm text-slate-500 transition hover:border-brand"
            >
              <span>{tr('Tìm trên website…', 'Search the website…', '搜索网站…')}</span>
              <span className="flex items-center gap-2">
                <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-bold text-slate-500 sm:inline">Ctrl K</kbd>
                <Search className="h-5 w-5 text-brand" aria-hidden="true" />
              </span>
            </button>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDonate?.(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-800 active:scale-95"
              >
                <Heart className="h-4 w-4 fill-white" aria-hidden="true" />
                {tr('Ủng hộ ngay', 'Donate now', '立即捐赠')}
              </button>
              <button
                type="button"
                onClick={() => goToPage('home')}
                aria-current={activePage === 'home' ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                  activePage === 'home'
                    ? 'border-brand bg-orange-50 text-brand'
                    : 'border-slate-200 text-slate-700 hover:border-brand hover:text-brand'
                }`}
              >
                <LayoutGrid className="h-4 w-4 text-brand" aria-hidden="true" />
                {tr('Tổng quan', 'Overview', '总览')}
              </button>
              {/* Khách và người chưa thuộc CLB không thấy nút chỉnh sửa. Thành viên thấy nút nhưng bị khóa. */}
              {createMode !== 'hidden' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    guard('campaign', () => onOpenCreateCampaign?.());
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-bold text-brand-ember transition hover:bg-orange-100"
                >
                  {createMode === 'locked' ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                  {createLabel}
                </button>
              )}
            </div>

            {canAccessInternal && internalGroup && (
              <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3">
                <button
                  type="button"
                  onClick={() => goToPage('internal', 'all')}
                  className="flex w-full items-center justify-between text-left transition hover:opacity-90"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban className="h-5 w-5 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-xs font-extrabold text-slate-900">{tr('Không gian Nội bộ CLB', 'Club workspace', '社团内部空间')}</span>
                      <span className="block text-[10px] font-semibold text-brand">
                        {tr('Drive tổng, bảng tin & công việc ban', 'Main Drive, feed & department tasks', '总云盘、公告栏与部门任务')}
                      </span>
                    </span>
                  </span>
                  <span className="rounded-full bg-orange-700 px-2 py-0.5 text-[10px] font-extrabold text-white">{tr('Nội bộ', 'Internal', '内部')}</span>
                </button>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-orange-200/70 pt-2.5">
                  {internalGroup.items.map((it) => {
                    const Icon = it.icon;
                    const short = { 'internal-drive': tr('Drive tổng', 'Drive', '云盘'), 'internal-feed': tr('Bảng tin', 'Feed', '公告'), 'internal-tasks': tr('Công việc', 'Tasks', '任务') }[it.id] || it.label;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => goToPage(it.page, it.subTab)}
                        className="flex flex-col items-center gap-1 rounded-xl bg-white/90 px-2 py-2 text-[10px] font-extrabold text-slate-700 shadow-2xs transition hover:bg-orange-700 hover:text-white"
                      >
                        <Icon className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        <span>{short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {manageItem && (
              <button
                type="button"
                onClick={() => goToPage(manageItem.page, manageItem.subTab)}
                aria-current={activePage === 'manage' ? 'page' : undefined}
                className={`mt-3 flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                  activePage === 'manage'
                    ? 'border-brand bg-orange-50'
                    : 'border-orange-200 bg-white hover:bg-orange-50'
                }`}
                data-testid="side-manage"
              >
                <span className="flex items-center gap-2.5">
                  <manageItem.icon className="h-5 w-5 text-brand" aria-hidden="true" />
                  <span>
                    <span className="block text-xs font-extrabold text-slate-900">{manageItem.label}</span>
                    <span className="block text-[10px] font-semibold text-slate-500">{manageItem.desc}</span>
                  </span>
                </span>
                <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-white">{tr('Quản trị', 'Admin', '管理')}</span>
              </button>
            )}

            {/* Lối tắt nhanh tới các trang tiện ích */}
            <div className="mt-4">
              <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {tr('Lối tắt nhanh', 'Quick shortcuts', '快捷入口')}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {utilityShortcuts.map((sc) => {
                  const Icon = sc.icon;
                  const isCurrent = activePage === sc.page;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => goToPage(sc.page)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        isCurrent
                          ? 'border-brand bg-orange-50 text-brand'
                          : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-brand hover:bg-orange-50 hover:text-brand'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                      <span>{sc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <nav className="mt-4 space-y-1.5 select-none" aria-label={tr('Các mục chính', 'Main sections', '主要栏目')}>
              {accordionGroups.map((g) => {
                const open = openSection === g.key;
                const isGroupCurrent = groupIsActive(g, activePage);
                const items = g.items.filter((it) => it.where.includes('side'));
                return (
                  <div key={g.key}>
                    <button
                      type="button"
                      onClick={() => setOpenSection((prev) => (prev === g.key ? null : g.key))}
                      aria-expanded={open}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition ${
                        open || isGroupCurrent ? 'bg-slate-100 text-brand' : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span>{g.label}</span>
                      {open ? <ChevronUp className="h-4 w-4 text-brand" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
                    </button>
                    {open && (
                      <div className="mt-1 space-y-0.5 px-1">
                        {items.map((it, idx) => {
                          const Icon = it.icon;
                          const prevSubGroup = idx > 0 ? items[idx - 1].subGroup : null;
                          const showSubHeader = Boolean(it.subGroupLabel && it.subGroup !== prevSubGroup);
                          const activeItem = isNavItemActive(it, activePage, currentPathname);
                          return (
                            <React.Fragment key={it.id}>
                              {showSubHeader && (
                                <p className={`${idx > 0 ? 'mt-2 border-t border-slate-100 pt-2' : 'pt-1'} px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400`}>
                                  {it.subGroupLabel}
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={() => runItem(it)}
                                aria-current={activeItem ? 'page' : undefined}
                                className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                  activeItem
                                    ? 'bg-orange-50/90 ring-1 ring-orange-200/80'
                                    : 'hover:bg-orange-50'
                                }`}
                              >
                                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                                <span className="min-w-0">
                                  <span className={`block text-sm font-semibold ${activeItem ? 'text-brand' : 'text-slate-800'}`}>
                                    {it.label}
                                  </span>
                                  <span className="block text-[11px] leading-snug text-slate-500">{it.desc}</span>
                                </span>
                              </button>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Pháp lý & Quyền dữ liệu: đủ cả 6 tab của hộp thoại pháp lý */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="flex items-center gap-1.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('Pháp lý & Quyền dữ liệu', 'Legal & data rights', '法律与数据权利')}
              </p>
              <div className="mt-1.5 space-y-0.5">
                {legalLinks.map((l) => {
                  const Icon = l.icon;
                  return (
                    <button
                      key={l.tab}
                      type="button"
                      onClick={() => openLegal(l.tab)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-orange-50/70 hover:text-brand"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      <span>{l.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              {currentUser ? (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  {/* Bấm vào ảnh hoặc tên là mở trang cá nhân */}
                  <button
                    type="button"
                    onClick={goProfile}
                    aria-label={tr('Xem trang cá nhân', 'View profile', '查看个人主页')}
                    className="flex w-full items-center gap-2.5 rounded-xl text-left transition hover:opacity-80"
                  >
                    <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size={40} className="ring-2 ring-brand/30" />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-extrabold text-slate-900">{currentUser.fullName}</span>
                      <span className="block truncate text-[11px] text-slate-500">{currentUser.email}</span>
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {tierLabel(tier, tr)}
                      {accessInfo?.department && canAccessInternal && accessInfo.department !== 'ALL' ? ` • ${accessInfo.department}` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={goProfile} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand">
                      <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                      {tr('Trang cá nhân', 'Profile', '个人主页')}
                    </button>
                    <button type="button" onClick={() => goToPage('profileedit')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand">
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {tr('Sửa hồ sơ', 'Edit profile', '编辑资料')}
                    </button>
                  </div>
                  {(tier === TIER.ADMIN || tier === TIER.LEAD || tier === TIER.MEMBER) && onOpenProposals && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProposals();
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-brand-ember transition hover:bg-orange-100"
                    >
                      <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAdmin ? tr('Đề xuất chờ duyệt', 'Proposals to review', '待审核提案') : tr('Đề xuất của tôi', 'My proposals', '我的提案')}</span>
                      {pendingProposals > 0 && (
                        <span
                          className={`rounded-full px-1.5 text-[10px] font-extrabold text-white ${
                            isAdmin ? 'bg-red-600' : 'bg-amber-600'
                          }`}
                        >
                          {pendingProposals}
                        </span>
                      )}
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenClubSettings?.();
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-brand transition hover:bg-orange-100"
                    >
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tr('Cài đặt thông tin CLB', 'Club settings', '社团设置')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      onClose();
                    }}
                    className="flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    {tr('Đăng xuất', 'Sign out', '退出登录')}
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login', false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-[#EF4444] transition hover:bg-red-50/60"
                  >
                    <LogIn className="h-5 w-5" aria-hidden="true" />
                    <span>{tr('Đăng nhập', 'Sign in', '登录')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('register', false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-brand"
                  >
                    <Plus className="h-5 w-5 text-brand" aria-hidden="true" />
                    <span>{tr('Đăng ký tài khoản', 'Create account', '注册账号')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {legalTab && (
        <Suspense fallback={null}>
          <PolicyDialog activeTab={legalTab} onTabChange={setLocalLegalTab} onClose={() => setLocalLegalTab(null)} clubConfig={clubConfig} />
        </Suspense>
      )}
    </>
  );
}