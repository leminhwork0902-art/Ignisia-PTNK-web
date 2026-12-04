import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  FolderKanban,
  HardDrive,
  HeartHandshake,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  Megaphone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Telescope,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import PolicyDialog, { POLICY_TABS } from './PolicyDialog';

export default function SidePanel({
  clubConfig = CLUB_CONFIG,
  isOpen,
  onClose,
  currentUser,
  accessInfo,
  onNavigatePage,
  onOpenSchedule,
  onOpenClubSettings,
  onOpenAuth,
  onLogout,
  onOpenCreateCampaign,
  onOpenDonate,
  onOpenChat,
  onSelectSocialTab,
  onGlobalSearch,
}) {
  const isAdmin = Boolean(currentUser?.isAdmin || accessInfo?.isSuperManager);
  const canAccessInternal = Boolean(accessInfo?.isClubMember);
  const [openSection, setOpenSection] = useState('ungho');
  const [searchText, setSearchText] = useState('');
  const [policyModalTab, setPolicyModalTab] = useState(null);

  if (!isOpen) return null;

  const toggleSection = (key) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const goToPage = (page, subTab = null, callback = null) => {
    if (callback) callback();
    if (onNavigatePage) onNavigatePage(page, subTab);
    onClose();
  };

  const handleOpenScheduleDirect = () => {
    if (onOpenSchedule) {
      onOpenSchedule();
    } else if (onNavigatePage) {
      onNavigatePage('campaigns', 'schedule');
    }
    onClose();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onGlobalSearch(searchText);
    goToPage('statement');
  };

  const handleCreateCampaignClick = () => {
    onClose();
    if (isAdmin) {
      onOpenCreateCampaign();
    } else if (!currentUser) {
      onOpenAuth('login', true);
    } else {
      window.alert(
        'Tài khoản của bạn chưa có quyền tạo chiến dịch. Vui lòng liên hệ Ban Điều Hành hoặc Ban Web Developer.'
      );
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-ink/40"
        />
        <aside className="relative z-10 flex h-full w-[340px] max-w-[88vw] flex-col bg-white shadow-pop">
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
                className="h-9 w-9 rounded-full object-cover"
              />
              <span className="text-xl font-semibold tracking-tight text-ink">
                Ignisia<span className="text-ember">.ptnk</span>
              </span>
            </a>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Đóng thanh điều hướng"
            >
              <X className="h-6 w-6 stroke-[1.75]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-8">
            <form onSubmit={handleSearchSubmit} className="relative mt-2">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm trong sao kê"
                className="w-full rounded-md border border-line bg-white py-2.5 pl-4 pr-11 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-ember"
              />
              <button
                type="submit"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ember hover:opacity-80"
                aria-label="Tìm kiếm"
              >
                <Search className="h-5 w-5" />
              </button>
            </form>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCreateCampaignClick}
                className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ember-hover"
              >
                {isAdmin && <Plus className="h-4 w-4" />}
                Tạo chiến dịch
              </button>
              <button
                type="button"
                onClick={() => goToPage('home')}
                className="inline-flex items-center gap-1.5 rounded-md border border-line px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:border-ember hover:text-ember"
              >
                <LayoutGrid className="h-4 w-4 text-ember" />
                Tổng quan
              </button>
            </div>

            {canAccessInternal && (
              <div className="mt-4 rounded-md border border-line bg-paper p-3">
                <button
                  type="button"
                  onClick={() => goToPage('internal', 'all')}
                  className="flex w-full items-center justify-between text-left transition hover:opacity-90"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban className="h-5 w-5 text-ember" />
                    <div>
                      <span className="block text-xs font-semibold text-ink">
                        Không gian nội bộ
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        Drive tổng, bảng tin và công việc của ban
                      </span>
                    </div>
                  </span>
                </button>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'drive')}
                    className="flex flex-col items-center gap-1 rounded-md border border-line bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 transition-colors duration-150 hover:border-ember hover:text-ember"
                  >
                    <HardDrive className="h-3.5 w-3.5 text-ember" />
                    <span>Drive tổng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'feed')}
                    className="flex flex-col items-center gap-1 rounded-md border border-line bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 transition-colors duration-150 hover:border-ember hover:text-ember"
                  >
                    <Megaphone className="h-3.5 w-3.5 text-ember" />
                    <span>Bảng tin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'tasks')}
                    className="flex flex-col items-center gap-1 rounded-md border border-line bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 transition-colors duration-150 hover:border-ember hover:text-ember"
                  >
                    <ListChecks className="h-3.5 w-3.5 text-ember" />
                    <span>Công việc</span>
                  </button>
                </div>
              </div>
            )}

            <nav className="mt-5 space-y-1.5 select-none">
              {/* 1. Ủng hộ */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('ungho')}
                  className={`flex w-full items-center justify-between rounded-md px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'ungho'
                      ? 'bg-slate-100 text-ember'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <HeartHandshake
                      className={`h-5 w-5 ${
                        openSection === 'ungho' ? 'text-ember' : 'text-slate-700'
                      }`}
                    />
                    Ủng hộ
                  </span>
                  {openSection === 'ungho' ? (
                    <ChevronUp className="h-4 w-4 text-ember" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'ungho' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('campaigns', 'list')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Chiến dịch
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('map')}
                      className="flex w-full items-center justify-between rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      <span>Bản đồ thiện nguyện</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenScheduleDirect}
                      className="flex w-full items-center justify-between rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      <span>Thời khóa biểu câu lạc bộ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('statement')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Sao kê công khai
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenDonate(null);
                      }}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Quyên góp qua VietQR
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Về câu lạc bộ
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Khám phá */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('khampha')}
                  className={`flex w-full items-center justify-between rounded-md px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'khampha'
                      ? 'bg-slate-100 text-ember'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Telescope
                      className={`h-5 w-5 ${
                        openSection === 'khampha' ? 'text-ember' : 'text-slate-700'
                      }`}
                    />
                    Khám phá
                  </span>
                  {openSection === 'khampha' ? (
                    <ChevronUp className="h-4 w-4 text-ember" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'khampha' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('map')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Bản đồ thiện nguyện
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenScheduleDirect}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Thời khóa biểu câu lạc bộ
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('campaigns', 'list')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Chiến dịch và sự kiện
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('social', null, () => onSelectSocialTab('fb_posts'))}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Bảng tin Facebook
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('social', null, () => onSelectSocialTab('tiktok'))}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Video và TikTok
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Giới thiệu */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('gioithieu')}
                  className={`flex w-full items-center justify-between rounded-md px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'gioithieu'
                      ? 'bg-slate-100 text-ember'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Crown
                      className={`h-5 w-5 ${
                        openSection === 'gioithieu' ? 'text-ember' : 'text-slate-700'
                      }`}
                    />
                    Giới thiệu
                  </span>
                  {openSection === 'gioithieu' ? (
                    <ChevronUp className="h-4 w-4 text-ember" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'gioithieu' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Về IGNISIA PTNK {clubConfig.generation}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenChat();
                      }}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Hỏi Bé Lửa AI
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('statement')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Cách câu lạc bộ công khai thu chi
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-ember"
                    >
                      Cơ cấu và nhân sự
                    </button>
                  </div>
                )}
              </div>
            </nav>

            <div className="mt-5 border-t border-line pt-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pháp lý và dữ liệu cá nhân
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {POLICY_TABS.map((tab) => (
                  <li key={tab.id}>
                    <button
                      type="button"
                      onClick={() => setPolicyModalTab(tab.id)}
                      className="block w-full rounded-md px-3 py-2 text-left text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-paper-deep hover:text-ember"
                    >
                      {tab.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bottom Login / Register / User Profile */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              {currentUser ? (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2.5">
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.fullName}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ember text-sm font-bold text-white">
                        {currentUser.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {currentUser.fullName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-moss-700">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>{accessInfo?.roleLabel || currentUser.roleLabel}</span>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onOpenClubSettings) onOpenClubSettings();
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-ember-200 bg-ember-50 px-3 py-2 text-xs font-bold text-ember transition hover:bg-ember-100"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Cài đặt thông tin CLB</span>
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCreateCampaign();
                        }}
                        className="flex-1 rounded-lg bg-ember px-3 py-1.5 text-xs font-bold text-white hover:bg-ember-hover"
                      >
                        + Tạo chiến dịch
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-wine-600"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login', false);
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-[15px] font-semibold text-ember transition-colors duration-150 hover:bg-paper-deep"
                  >
                    <LogIn className="h-5 w-5" />
                    <span>Đăng nhập</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('register', false);
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-[15px] font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-ember"
                  >
                    <Plus className="h-5 w-5 text-ember" />
                    <span>Đăng ký tài khoản</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {policyModalTab && (
        <PolicyDialog
          activeTab={policyModalTab}
          onTabChange={setPolicyModalTab}
          onClose={() => setPolicyModalTab(null)}
          clubConfig={clubConfig}
        />
      )}
    </>
  );
}