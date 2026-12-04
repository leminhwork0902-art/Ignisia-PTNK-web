import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  ExternalLink,
  FileText,
  FolderKanban,
  HardDrive,
  HeartHandshake,
  LayoutGrid,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Telescope,
  UserX,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';

import { safeUrl } from '../lib/safeUrl';
import { translateNow } from '../lib/i18n';
import { useEscapeKey } from '../lib/useEscapeKey';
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
  useEscapeKey(() => {
    if (policyModalTab) setPolicyModalTab(null);
    else onClose();
  }, isOpen);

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
        translateNow(
          'Tài khoản của bạn hiện chưa có quyền tạo chiến dịch công khai. Vui lòng liên hệ Ban Điều Hành / Ban Web Dev.'
        )
      );
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity"
        />
        <aside className="relative z-10 flex h-full w-[340px] max-w-[88vw] flex-col bg-white shadow-2xl">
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
                className="h-9 w-9 rounded-full object-cover ring-2 ring-[#FF6B2C]/30"
              />
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Ignisia<span className="text-[#FF6B2C]">.ptnk</span>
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
                placeholder="Tìm kiếm sao kê..."
                className="w-full rounded-full border border-slate-300 bg-white py-2.5 pl-5 pr-11 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-[#FF6B2C]"
              />
              <button
                type="submit"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#FF6B2C] hover:opacity-80"
                aria-label="Tìm kiếm"
              >
                <Search className="h-5 w-5" />
              </button>
            </form>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCreateCampaignClick}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B2C] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e85a1d] active:scale-95"
              >
                {isAdmin && <Plus className="h-4 w-4" />}
                Tạo chiến dịch
              </button>
              <button
                type="button"
                onClick={() => goToPage('home')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                <LayoutGrid className="h-4 w-4 text-[#FF6B2C]" />
                Tổng quan
              </button>
            </div>

            {canAccessInternal && (
              <div className="mt-4 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50/70 p-3">
                <button
                  type="button"
                  onClick={() => goToPage('internal', 'all')}
                  className="flex w-full items-center justify-between text-left transition hover:opacity-90"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban className="h-5 w-5 text-[#FF6B2C]" />
                    <div>
                      <span className="block text-xs font-extrabold text-slate-900">
                        Không gian Nội bộ CLB
                      </span>
                      <span className="block text-[10px] font-semibold text-[#FF6B2C]">
                        Drive tổng, bảng tin &amp; công việc ban
                      </span>
                    </div>
                  </span>
                  <span className="rounded-full bg-[#FF6B2C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    Nội bộ
                  </span>
                </button>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-orange-200/70 pt-2.5">
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'drive')}
                    className="flex flex-col items-center gap-1 rounded-xl bg-white/90 px-2 py-2 text-[10px] font-extrabold text-slate-700 shadow-2xs transition hover:bg-[#FF6B2C] hover:text-white"
                  >
                    <HardDrive className="h-3.5 w-3.5 text-[#FF6B2C]" />
                    <span>Drive tổng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'feed')}
                    className="flex flex-col items-center gap-1 rounded-xl bg-white/90 px-2 py-2 text-[10px] font-extrabold text-slate-700 shadow-2xs transition hover:bg-[#FF6B2C] hover:text-white"
                  >
                    <Megaphone className="h-3.5 w-3.5 text-[#FF6B2C]" />
                    <span>Bảng tin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage('internal', 'tasks')}
                    className="flex flex-col items-center gap-1 rounded-xl bg-white/90 px-2 py-2 text-[10px] font-extrabold text-slate-700 shadow-2xs transition hover:bg-[#FF6B2C] hover:text-white"
                  >
                    <ListChecks className="h-3.5 w-3.5 text-[#FF6B2C]" />
                    <span>Task ban</span>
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
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'ungho'
                      ? 'bg-slate-100 text-[#FF6B2C]'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <HeartHandshake
                      className={`h-5 w-5 ${
                        openSection === 'ungho' ? 'text-[#FF6B2C]' : 'text-slate-700'
                      }`}
                    />
                    Ủng hộ
                  </span>
                  {openSection === 'ungho' ? (
                    <ChevronUp className="h-4 w-4 text-[#FF6B2C]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'ungho' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('campaigns', 'list')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Chiến dịch
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('map')}
                      className="flex w-full items-center justify-between rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      <span>Bản đồ thiện nguyện</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        Maps
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenScheduleDirect}
                      className="flex w-full items-center justify-between rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      <span>Thời khóa biểu câu lạc bộ</span>
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#FF6B2C]">
                        Lịch
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('statement')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Sao kê thu chi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenDonate(null);
                      }}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Quyên góp qua VietQR
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Tổ chức gây quỹ
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Khám phá */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('khampha')}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'khampha'
                      ? 'bg-slate-100 text-[#FF6B2C]'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Telescope
                      className={`h-5 w-5 ${
                        openSection === 'khampha' ? 'text-[#FF6B2C]' : 'text-slate-700'
                      }`}
                    />
                    Khám phá
                  </span>
                  {openSection === 'khampha' ? (
                    <ChevronUp className="h-4 w-4 text-[#FF6B2C]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'khampha' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('map')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Bản đồ điểm thiện nguyện
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenScheduleDirect}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Thời khóa biểu câu lạc bộ
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('campaigns', 'list')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Sự kiện thiện nguyện
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('social', null, () => onSelectSocialTab('fb_posts'))}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Bảng tin Facebook
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('social', null, () => onSelectSocialTab('tiktok'))}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Video &amp; TikTok
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Giới thiệu */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('gioithieu')}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition ${
                    openSection === 'gioithieu'
                      ? 'bg-slate-100 text-[#FF6B2C]'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Crown
                      className={`h-5 w-5 ${
                        openSection === 'gioithieu' ? 'text-[#FF6B2C]' : 'text-slate-700'
                      }`}
                    />
                    Giới thiệu
                  </span>
                  {openSection === 'gioithieu' ? (
                    <ChevronUp className="h-4 w-4 text-[#FF6B2C]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                {openSection === 'gioithieu' && (
                  <div className="mt-1 space-y-1 pl-11 pr-2">
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Về IGNISIA PTNK ({clubConfig.generation})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenChat();
                      }}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Hỏi đáp cùng Bé Lửa AI
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('statement')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Quy tắc minh bạch quỹ
                    </button>
                    <button
                      type="button"
                      onClick={() => goToPage('about')}
                      className="block w-full rounded-lg py-2 text-left text-[15px] font-medium text-slate-700 transition hover:text-[#FF6B2C]"
                    >
                      Cơ cấu &amp; Nhân sự CLB
                    </button>
                  </div>
                )}
              </div>
            </nav>

            {/* Pháp lý & Quyền dữ liệu */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Pháp lý &amp; Quyền dữ liệu
              </p>
              <div className="mt-1.5 space-y-1">
                <button
                  type="button"
                  onClick={() => setPolicyModalTab('privacy')}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-orange-50/70 hover:text-[#FF6B2C]"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" />
                  <span>Chính sách quyền riêng tư</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPolicyModalTab('terms')}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-orange-50/70 hover:text-[#FF6B2C]"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" />
                  <span>Điều khoản &amp; Minh bạch quỹ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPolicyModalTab('deletion')}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-orange-50/70 hover:text-[#FF6B2C]"
                >
                  <UserX className="h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" />
                  <span>Hướng dẫn ẩn danh &amp; xóa dữ liệu</span>
                </button>
              </div>
            </div>

            {/* Bottom Login / Register / User Profile */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              {currentUser ? (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2.5">
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.fullName}
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-[#FF6B2C]/30"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF6B2C] text-sm font-extrabold text-white">
                        {currentUser.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {currentUser.fullName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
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
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-[#FF6B2C] transition hover:bg-orange-100"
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
                        className="flex-1 rounded-lg bg-[#FF6B2C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#e85a1d]"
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
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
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
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-[#EF4444] transition hover:bg-red-50/60"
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
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#FF6B2C]"
                  >
                    <Plus className="h-5 w-5 text-[#FF6B2C]" />
                    <span>Đăng ký tài khoản</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Hộp thoại Chính sách & Quyền dữ liệu người dùng */}
      {policyModalTab && (
        <div
          onClick={() => setPolicyModalTab(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hộp thoại quy định và quyền dữ liệu"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Quy định, Minh bạch &amp; Quyền dữ liệu cá nhân
                </h3>
                <p className="text-xs text-slate-500">{clubConfig.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModalTab(null)}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-6 py-2.5">
              {[
                { id: 'privacy', label: 'Chính sách quyền riêng tư', icon: Lock },
                { id: 'terms', label: 'Điều khoản & Minh bạch quỹ', icon: FileText },
                { id: 'deletion', label: 'Ẩn danh & Xóa dữ liệu', icon: UserX },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = policyModalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPolicyModalTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#FF6B2C] text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-orange-50 hover:text-[#FF6B2C]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-slate-600">
              {policyModalTab === 'privacy' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Mục đích thu thập và sử dụng thông tin
                  </h4>
                  <p>
                    Cổng thông tin <strong>{clubConfig.name}</strong> chỉ thu thập thông tin cơ bản
                    khi bạn chủ động đăng nhập bằng Google/Email (họ tên, địa chỉ email, ảnh đại
                    diện công khai) để xác thực thành viên câu lạc bộ và phân quyền quản trị nội bộ.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Dữ liệu sao kê giao dịch cộng đồng
                  </h4>
                  <p>
                    Trang sao kê chỉ lấy tên người gửi và nội dung chuyển khoản do ngân hàng hoặc ví điện tử cung cấp, để đối soát thu chi. Chúng tôi không thu thập số dư tài khoản cá nhân hay mật khẩu ngân hàng, và không bán dữ liệu cho bên thứ ba.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    3. Lưu trữ và bảo mật
                  </h4>
                  <p>
                    Dữ liệu được lưu trữ có phân quyền bảo mật trên hạ tầng Supabase và kết nối mã
                    hóa HTTPS. Phiên đăng nhập cá nhân tự động xóa khỏi bộ nhớ tạm khi bạn đăng xuất.
                  </p>
                </>
              )}
              {policyModalTab === 'terms' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Nguyên tắc tiếp nhận và giải ngân quỹ
                  </h4>
                  <p>
                    Mọi khoản đóng góp qua tài khoản chính thức{' '}
                    <span className="font-mono font-bold text-slate-800">
                      {clubConfig.fundAccount.accountNumber}
                    </span>{' '}
                    ({clubConfig.fundAccount.owner}) được ghi nhận trên bảng sao kê công khai và sử
                    dụng đúng mục đích thiện nguyện của từng chiến dịch.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Cú pháp chuyển khoản và xử lý chuyển nhầm
                  </h4>
                  <p>
                    Nhà hảo tâm vui lòng ghi đúng mã chiến dịch (VD:{' '}
                    <span className="font-mono font-semibold text-[#FF6B2C]">
                      {clubConfig.fundAccount.defaultSyntax}
                    </span>
                    ). Trường hợp chuyển khoản không ghi mã chiến dịch, khoản đóng góp sẽ được phân
                    bổ vào Quỹ chung IGNISIA để hỗ trợ các dự án cộng đồng đang triển khai. Nếu
                    chuyển nhầm số tiền, vui lòng liên hệ Fanpage trong vòng 48 giờ kèm biên lai giao
                    dịch để được đối soát hoàn trả.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    3. Nghiệm thu và chứng từ
                  </h4>
                  <p>
                    Sau khi kết thúc mỗi dự án, Ban Điều Hành công bố đầy đủ hóa đơn giải ngân,
                    hình ảnh trao tặng và thư cảm ơn tại thẻ chiến dịch tương ứng.
                  </p>
                </>
              )}
              {policyModalTab === 'deletion' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Yêu cầu ẩn tên trên bảng sao kê
                  </h4>
                  <p>
                    Nếu bạn muốn đóng góp ẩn danh hoặc ẩn họ tên hiển thị trên lịch sử giao dịch
                    công khai, vui lòng nhắn tin trực tiếp tới Fanpage chính thức của{' '}
                    <strong>{clubConfig.name}</strong> kèm mã giao dịch và thời gian chuyển khoản.
                    Ban Điều Hành sẽ cập nhật sang trạng thái <em>&ldquo;Nhà hảo tâm ẩn danh&rdquo;</em>{' '}
                    trong vòng 24 giờ.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Yêu cầu xóa tài khoản và dữ liệu cá nhân
                  </h4>
                  <p>
                    Thành viên hoặc người dùng đã đăng ký tài khoản bằng Google/Email có quyền yêu cầu
                    xóa vĩnh viễn hồ sơ đăng nhập khỏi hệ thống bất cứ lúc nào bằng cách gửi yêu cầu
                    qua Fanpage Facebook chính thức của CLB. Toàn bộ dữ liệu định danh sẽ được gỡ bỏ
                    trong vòng 48 giờ làm việc.
                  </p>
                  {clubConfig.socials?.facebook && (
                    <div className="pt-2">
                      <a
                        href={safeUrl(clubConfig.socials.facebook)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#e85a1d]"
                      >
                        <span>Liên hệ Fanpage IGNISIA PTNK</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}