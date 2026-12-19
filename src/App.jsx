import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, HeartHandshake } from 'lucide-react';
import Navbar from './components/Navbar';
import SidePanel from './components/SidePanel';
import HeroSection from './components/HeroSection';
import SubPageClubHeader from './components/SubPageClubHeader';
import UpcomingEvents from './components/UpcomingEvents';
import { jumpToAnchor } from './lib/jump';
import Footer from './components/Footer';
import { CLUB_CONFIG } from './data/clubConfig';
import { applySeasonTheme } from './lib/season';
import { MOCK_TRANSACTIONS } from './data/mockTransactions';
import { formatVnTime, getCampaignDaysLeft, useVnToday } from './lib/time';
import { withCampaignPhotos } from './lib/campaignPhotoLayer';
import DialogHost from './components/DialogHost';
import ContentEditorHost from './components/content/ContentEditorHost';
import { SiteBanner, MaintenanceScreen, useMaintenanceOn } from './components/SiteBanner';
import { getContentAdmin, startContent } from './lib/contentApp';
import { getSection } from './data/contentRegistry';
import NotFoundPage from './components/NotFoundPage';
import { confirmDialog, noticeDialog } from './lib/dialog';
import { deleteConfirmed } from './lib/dbGuard';
import { parseUnsubToken, unsubscribeNewsletter } from './lib/newsletter';
import { EditAccessProvider, useEditGuard } from './lib/editAccess';
import { TIER, computeTier, needsAdminListWarning, proposalSentMessage } from './lib/permissions';
import { useEditScope } from './lib/editScope';
import { startBrandHighlight } from './lib/brandHighlight';
import { useTr } from './lib/tr';
import { buildLegalLinks, buildNavGroups } from './lib/navConfig';
import { SITE_ORIGIN, toCampaignSlug } from './lib/site';
import { PROPOSALS_CHANGED_EVENT, fetchProposals, proposalErrorMessage, reviewProposal, submitProposal, summarizeCampaignChange } from './lib/proposals';
import * as internalApi from './lib/internalApi';
import { useMyProfile } from './lib/profileApi';
import { fetchLinkedMembers, fetchMemberEmails } from './lib/clubApi';
import { sortCampaignsByTime, sortScheduleItems } from './lib/sortByTime';
import { OPEN_AUTH_EVENT, applySupportCount, setEngagementUser, startEngagementRealtime } from './lib/engagement';
import { countVisit } from './lib/statsApp';
import { askReauth, reauth } from './lib/reauth';
import { applyFundChange, fundErrorMessage } from './lib/fundLock';
import ReauthHost from './components/ReauthHost';
import { bankConfigChanged } from './lib/reauthCore';
import { consumeOAuthWelcome } from './lib/loginWelcome';
import { recordDailyLogin } from './lib/points';
import { INITIAL_CAMPAIGNS } from './data/campaigns';
import { INITIAL_ORG_MEMBERS } from './data/orgMembers';
import { INITIAL_CLUB_SCHEDULE } from './data/clubSchedule';
import {
  INITIAL_INTERNAL_ANNOUNCEMENTS,
  INITIAL_INTERNAL_TASKS,
} from './data/internalTasks';
import {
  checkIsAdminEmail,
  getUserAccessInfo,
  isSupabaseConfigured,
  supabase,
} from './lib/supabaseClient';

const loadStatementSection = () => import('./components/StatementSection');
// Phần nặng hoặc nằm dưới màn hình đầu: chỉ tải khi trang đó được mở (xem docs/BAO_CAO_TOC_DO.md).
const CharityMapSection = lazy(() => import('./components/CharityMapSection'));
const TrustedOrgsStrip = lazy(() => import('./components/TrustedOrgsStrip'));
const CampaignSection = lazy(() => import('./components/CampaignSection'));
const ClubScheduleSection = lazy(() => import('./components/ClubScheduleSection'));
const StatementSection = lazy(loadStatementSection);
const SocialFeedSection = lazy(() => import('./components/SocialFeedV2'));
const IntroPage = lazy(() => import('./components/IntroPage'));
const ProfilePage = lazy(() => import('./components/ProfilePage'));
const AboutOrgPage = lazy(() => import('./components/AboutOrgPage'));
const InternalWorkspaceSection = lazy(() => import('./components/InternalWorkspaceSection'));
const CampaignDetailModal = lazy(() => import('./components/CampaignDetailModal'));
const DonateModal = lazy(() => import('./components/DonateModal'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const MfaGate = lazy(() => import('./components/MfaGate'));
const WelcomeOverlay = lazy(() => import('./components/WelcomeOverlay'));
const LeaderboardPage = lazy(() => import('./components/LeaderboardPage'));
const FaqPage = lazy(() => import('./components/FaqPage'));
const SponsorPage = lazy(() => import('./components/SponsorPage'));
const CompanionPage = lazy(() => import('./components/CompanionPage'));
const EventListPanel = lazy(() => import('./components/EventListPanel'));
const FeedHighlights = lazy(() => import('./components/FeedHighlights'));
const CauseShortcuts = lazy(() => import('./components/CauseShortcuts'));
const RecentDonations = lazy(() => import('./components/RecentDonations'));
const SponsorProfilePage = lazy(() => import('./components/SponsorProfilePage'));
const SlideshowPage = lazy(() => import('./components/SlideshowPage'));
const TrustedOrgsPage = lazy(() => import('./components/TrustedOrgsPage'));
const CharityAccountPage = lazy(() => import('./components/CharityAccountPage'));
const ContentManagerPage = lazy(() => import('./components/ContentManagerPage'));
const CampaignEditorModal = lazy(() => import('./components/CampaignEditorModal'));
const MemberEditorModal = lazy(() => import('./components/MemberEditorModal'));
const ClubSettingsModal = lazy(() => import('./components/ClubSettingsModal'));
const IgnisiaChatbot = lazy(() => import('./components/IgnisiaChatbot'));
const SearchPalette = lazy(() => import('./components/SearchPaletteHost'));
const PolicyDialog = lazy(() => import('./components/PolicyDialog'));
const ProposalsInbox = lazy(() => import('./components/ProposalsInbox'));

const CLUB_CONFIG_STORAGE_KEY = 'ignisia_ptnk_club_config_v1';
const CAMPAIGNS_STORAGE_KEY = 'ignisia_ptnk_campaigns_v2';

// Bảng campaigns trên Supabase chỉ lưu số ngày còn lại (không tự giảm theo ngày) nên không đủ để biết chiến dịch đã
// kết thúc chưa. Các trường lịch / trạng thái dưới đây lấy từ dữ liệu gốc làm lớp nền thấp nhất; chi tiết Ban điều hành đã
// lưu trong club_settings và dữ liệu từ bảng campaigns vẫn được ưu tiên hơn.
const SCHEDULE_KEYS = ['endDate', 'eventDate', 'eventTime', 'eventAddress', 'soldOut', 'itemType'];
const SEED_SCHEDULE_BY_ID = Object.fromEntries(
  INITIAL_CAMPAIGNS.map((c) => [
    c.id,
    Object.fromEntries(SCHEDULE_KEYS.filter((k) => c[k] !== undefined && c[k] !== '').map((k) => [k, c[k]])),
  ])
);
const ORG_MEMBERS_STORAGE_KEY = 'ignisia_ptnk_org_members_v2';
const CLUB_SCHEDULE_STORAGE_KEY = 'ignisia_ptnk_club_schedule_v2';
const INTERNAL_TASKS_STORAGE_KEY = 'ignisia_ptnk_internal_tasks_v1';
const INTERNAL_ANNS_STORAGE_KEY = 'ignisia_ptnk_internal_anns_v1';
const USER_SESSION_KEY = 'ignisia_ptnk_current_user_v1';

const PATH_TO_ROUTE = {
  '/': { page: 'home', subTab: 'list' },
  '/chien-dich': { page: 'campaigns', subTab: 'list' },
  '/thoi-khoa-bieu': { page: 'campaigns', subTab: 'schedule' },
  '/sao-ke': { page: 'statement', subTab: 'list' },
  '/ban-do-thien-nguyen': { page: 'map', subTab: 'list' },
  '/mang-xa-hoi': { page: 'social', subTab: 'list' },
  '/ve-ignisia': { page: 'about', subTab: 'list' },
  '/noi-bo': { page: 'internal', subTab: 'all' },
  '/gioi-thieu': { page: 'intro', subTab: 'list' },
  '/trang-ca-nhan': { page: 'profile', subTab: 'self' },
  '/chinh-sua-ho-so': { page: 'profileedit', subTab: 'list' },
  '/cai-dat-tai-khoan': { page: 'account', subTab: 'list' },
  '/ung-ho-cua-toi': { page: 'mysupport', subTab: 'list' },
  '/bang-xep-hang': { page: 'leaderboard', subTab: 'list' },
  '/hoi-dap': { page: 'faq', subTab: 'list' },
  '/nha-tai-tro': { page: 'sponsor', subTab: 'list' },
  '/dong-hanh': { page: 'companion', subTab: 'list' },
  '/trinh-chieu': { page: 'slideshow', subTab: 'list' },
  '/to-chuc-tin-tuong': { page: 'orgs', subTab: 'list' },
  '/tai-khoan-thien-nguyen': { page: 'charity', subTab: 'list' },
  '/quan-ly': { page: 'manage', subTab: 'list' },
};

const LEGACY_HASH_TO_PATH = {
  '#chien-dich': '/chien-dich',
  '#thoi-khoa-bieu': '/thoi-khoa-bieu',
  '#sao-ke': '/sao-ke',
  '#ban-do-thien-nguyen': '/ban-do-thien-nguyen',
  '#mang-xa-hoi': '/mang-xa-hoi',
  '#ve-ignisia': '/ve-ignisia',
  '#noi-bo': '/noi-bo',
};

const PAGE_TITLES = {
  campaigns: 'Chiến dịch và lịch hoạt động',
  map: 'Bản đồ thiện nguyện',
  statement: 'Sao kê thu chi',
  social: 'Bảng tin và hoạt động',
  about: 'Tổ chức và nhân sự',
  internal: 'Không gian nội bộ',
  intro: 'Giới thiệu',
  notfound: 'Không tìm thấy trang',
  profile: 'Trang cá nhân',
  profileedit: 'Chỉnh sửa thông tin cá nhân',
  account: 'Cài đặt tài khoản',
  mysupport: 'Ủng hộ của tôi',
  leaderboard: 'Bảng xếp hạng',
  faq: 'Hỏi đáp',
  sponsor: 'Dành cho nhà tài trợ',
  companion: 'Đồng hành gây quỹ',
  orgs: 'Tổ chức tin tưởng',
  charity: 'Tài khoản thiện nguyện',
  manage: 'Quản lý nội dung',
  slideshow: 'Trình chiếu sự kiện',
  sponsorprofile: 'Đơn vị đồng hành',
};

// Tên trang (breadcrumb) cho các trang mới, đủ 3 ngôn ngữ [vi, en, zh].
const NEW_PAGE_TITLES = {
  faq: ['Hỏi đáp', 'FAQ', '常见问题'],
  sponsor: ['Dành cho nhà tài trợ', 'For sponsors', '赞助合作'],
  companion: ['Đồng hành gây quỹ', 'Fundraise with us', '同行筹款'],
  orgs: ['Tổ chức tin tưởng', 'Organisations that trust us', '信任我们的组织'],
  charity: ['Tài khoản thiện nguyện', 'Charity account', '公益账户'],
  manage: ['Quản lý nội dung', 'Content management', '内容管理'],
  sponsorprofile: ['Đơn vị đồng hành', 'Partner', '合作伙伴'],
};

const PAGE_SEO_META = {
  home: {
    path: '/',
    title: 'IGNISIA PTNK | Thiện nguyện và sao kê thu chi công khai',
    description:
      'Câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Nhận đóng góp qua VietQR, cập nhật thu chi từ Google Sheets và công khai biên bản bàn giao sau mỗi chuyến đi.',
  },
  campaigns: {
    path: '/chien-dich',
    title: 'Chiến dịch gây quỹ | IGNISIA PTNK',
    description:
      'Các chiến dịch thiện nguyện của IGNISIA PTNK: mục tiêu, tiến độ quyên góp và hồ sơ nghiệm thu.',
  },
  schedule: {
    path: '/thoi-khoa-bieu',
    title: 'Thời khóa biểu và lịch hoạt động | IGNISIA PTNK',
    description:
      'Lịch sinh hoạt, sự kiện gây quỹ và hoạt động thiện nguyện định kỳ của câu lạc bộ IGNISIA PTNK.',
  },
  map: {
    path: '/ban-do-thien-nguyen',
    title: 'Bản đồ thiện nguyện | IGNISIA PTNK',
    description:
      'Bản đồ các điểm tiếp nhận quyên góp và nơi triển khai chiến dịch của IGNISIA PTNK.',
  },
  statement: {
    path: '/sao-ke',
    title: 'Sao kê thu chi | IGNISIA PTNK',
    description:
      'Tra cứu từng giao dịch thu chi, số dư quỹ và chứng từ giải ngân của IGNISIA PTNK.',
  },
  social: {
    path: '/mang-xa-hoi',
    title: 'Bảng tin và hoạt động | IGNISIA PTNK',
    description:
      'Ảnh, bài viết Fanpage và video từ các chuyến đi thiện nguyện của học sinh Trường Phổ thông Năng khiếu.',
  },
  about: {
    path: '/ve-ignisia',
    title: 'Tổ chức và nhân sự | IGNISIA PTNK',
    description:
      'Sứ mệnh, các ban và Ban Điều Hành của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  internal: {
    path: '/noi-bo',
    title: 'Không gian nội bộ | IGNISIA PTNK',
    description: 'Khu vực điều phối công việc dành cho thành viên IGNISIA PTNK.',
    noindex: true,
  },
  intro: {
    path: '/gioi-thieu',
    title: 'Giới thiệu | IGNISIA PTNK',
    description:
      'Ngôi trường PTNK, đời sống câu lạc bộ học sinh, câu chuyện từ Benignity đến Ignisia và các ban của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  profile: {
    path: '/trang-ca-nhan',
    title: 'Trang cá nhân | IGNISIA PTNK',
    description: 'Trang cá nhân của thành viên và nhà hảo tâm IGNISIA PTNK.',
    noindex: true,
  },
  profileedit: {
    path: '/chinh-sua-ho-so',
    title: 'Chỉnh sửa thông tin cá nhân | IGNISIA PTNK',
    description: 'Cập nhật thông tin cá nhân.',
    noindex: true,
  },
  account: {
    path: '/cai-dat-tai-khoan',
    title: 'Cài đặt tài khoản | IGNISIA PTNK',
    description: 'Cài đặt tài khoản.',
    noindex: true,
  },
  mysupport: {
    path: '/ung-ho-cua-toi',
    title: 'Ủng hộ của tôi | IGNISIA PTNK',
    description: 'Các khoản ủng hộ của bạn.',
    noindex: true,
  },
  leaderboard: {
    path: '/bang-xep-hang',
    title: 'Bảng xếp hạng | IGNISIA PTNK',
    description: 'Bảng xếp hạng điểm đóng góp của các chiến sĩ IGNISIA PTNK.',
    noindex: true,
  },
  faq: {
    path: '/hoi-dap',
    title: 'Hỏi đáp thường gặp | IGNISIA PTNK',
    description:
      'Giải đáp nhanh về ủng hộ, sao kê minh bạch, chiến dịch, tuyển thành viên và cách dùng website của câu lạc bộ thiện nguyện IGNISIA PTNK.',
  },
  sponsor: {
    path: '/nha-tai-tro',
    title: 'Dành cho nhà tài trợ | IGNISIA PTNK',
    description:
      'Các hình thức đồng hành cùng IGNISIA PTNK: tài trợ chiến dịch, hiện vật, truyền thông. Mọi khoản đều được công khai trên trang sao kê.',
  },
  companion: {
    path: '/dong-hanh',
    title: 'Đồng hành gây quỹ | IGNISIA PTNK',
    description:
      'Chọn một chiến dịch của IGNISIA PTNK, viết lời kêu gọi của bạn rồi chia sẻ link và mã QR. Tiền ủng hộ vào thẳng tài khoản quỹ của câu lạc bộ.',
  },
  orgs: {
    path: '/to-chuc-tin-tuong',
    title: 'Tổ chức tin tưởng | IGNISIA PTNK',
    description: 'Các câu lạc bộ cùng trường Phổ thông Năng khiếu đồng hành và tin tưởng IGNISIA PTNK.',
  },
  charity: {
    path: '/tai-khoan-thien-nguyen',
    title: 'Tài khoản thiện nguyện | IGNISIA PTNK',
    description:
      'Thông tin tài khoản quỹ công khai của IGNISIA PTNK, tổng thu chi, cách tự kiểm chứng và bảng vinh danh người ủng hộ.',
  },
  manage: {
    path: '/quan-ly',
    title: 'Quản lý nội dung | IGNISIA PTNK',
    description: 'Khu vực quản trị nội dung dành cho Ban Điều hành và Ban Dev.',
    noindex: true,
  },
  slideshow: {
    path: '/trinh-chieu',
    title: 'Trình chiếu sự kiện | IGNISIA PTNK',
    description: 'Màn hình trình chiếu dùng tại sự kiện của câu lạc bộ.',
    noindex: true,
  },
  sponsorprofile: {
    path: '/nha-tai-tro',
    title: 'Đơn vị đồng hành | IGNISIA PTNK',
    description: 'Các hoạt động mà một đơn vị đã đồng hành cùng IGNISIA PTNK, đều công khai trên trang chiến dịch.',
  },
  notfound: {
    path: '/',
    title: 'Không tìm thấy trang | IGNISIA PTNK',
    description: 'Đường dẫn này không tồn tại hoặc đã được chuyển đi nơi khác.',
    noindex: true,
  },
};

function parseLocationRoute() {
  if (typeof window === 'undefined') {
    return { page: 'home', subTab: 'list', campaignSlug: null };
  }
  const rawHash = window.location.hash || '';
  if (LEGACY_HASH_TO_PATH[rawHash]) {
    const cleanPath = LEGACY_HASH_TO_PATH[rawHash];
    window.history.replaceState(null, '', cleanPath);
    return { ...PATH_TO_ROUTE[cleanPath], campaignSlug: null };
  }
  const normalizedPath =
    window.location.pathname.length > 1
      ? window.location.pathname.replace(/\/+$/, '').toLowerCase()
      : '/';
  if (normalizedPath.startsWith('/chien-dich/')) {
    const slug = decodeURIComponent(normalizedPath.slice('/chien-dich/'.length)).trim();
    return { page: 'campaigns', subTab: 'list', campaignSlug: slug || null };
  }
  if (normalizedPath.startsWith('/nha-tai-tro/')) {
    return { page: 'sponsorprofile', subTab: 'list', campaignSlug: null };
  }
  if (normalizedPath.startsWith('/u/')) {
    return { page: 'profile', subTab: 'view', campaignSlug: null };
  }
  if (normalizedPath === '/index.html') return { ...PATH_TO_ROUTE['/'], campaignSlug: null };
  const matched = PATH_TO_ROUTE[normalizedPath];
  // Đường dẫn lạ: hiện trang 404 thân thiện thay vì lặng lẽ chuyển về trang chủ.
  if (!matched) return { page: 'notfound', subTab: 'list', campaignSlug: null };
  return { ...matched, campaignSlug: null };
}

function StripSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="h-32 rounded-3xl bg-slate-100" />
    </div>
  );
}

function PageSectionSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-5 px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-8 w-64 rounded-2xl bg-slate-200/80" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-2xl bg-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-100" />
        <div className="h-28 rounded-2xl bg-slate-100" />
      </div>
      <div className="h-72 rounded-3xl bg-slate-100" />
    </div>
  );
}

function extractPublicClubConfig(cfg) {
  const {
    adminEmails: _adminEmails,
    memberAccessList: _memberAccessList,
    internalTasks: _internalTasks,
    internalAnnouncements: _internalAnnouncements,
    ...publicOnly
  } = cfg || {};
  return publicOnly;
}

function mergeClubConfig(base, override) {
  if (!override) return base;
  return {
    ...base,
    ...override,
    aboutPillars: {
      ...base.aboutPillars,
      ...(override.aboutPillars || {}),
    },
    fundAccount: {
      ...base.fundAccount,
      ...(override.fundAccount || {}),
    },
    socials: {
      ...base.socials,
      ...(override.socials || {}),
    },
    charityLocations: Array.isArray(override.charityLocations)
      ? override.charityLocations
      : base.charityLocations || [],
    executiveContacts: Array.isArray(override.executiveContacts)
      ? override.executiveContacts
      : base.executiveContacts || [],
    socialEmbeds: Array.isArray(override.socialEmbeds)
      ? override.socialEmbeds
      : base.socialEmbeds || [],
    adminEmails: Array.isArray(override.adminEmails)
      ? override.adminEmails
      : base.adminEmails || [],
    memberAccessList: Array.isArray(override.memberAccessList)
      ? override.memberAccessList
      : base.memberAccessList || [],
    campaignDetailsById:
      override.campaignDetailsById && typeof override.campaignDetailsById === 'object'
        ? override.campaignDetailsById
        : base.campaignDetailsById || {},
  };
}

function mapSupabaseUser(u, extraAdminEmails = []) {
  if (!u) return null;
  return {
    id: u.id,
    email: u.email || '',
    fullName:
      u.user_metadata?.full_name ||
      u.user_metadata?.name ||
      (u.email ? u.email.split('@')[0] : 'Thành viên IGNISIA'),
    phoneOrUnit: u.user_metadata?.phone_unit || '',
    roleLabel: u.user_metadata?.role_label || 'Thành viên',
    avatarUrl: u.user_metadata?.avatar_url || u.user_metadata?.picture || '',
    isAdmin: checkIsAdminEmail(u.email, extraAdminEmails),
  };
}

function mapOrgMemberRow(row, includePrivateFields = false) {
  return {
    id: row.id,
    department: row.department,
    role: row.role,
    secondaryRole: row.secondary_role || '',
    secondaryDepartment: row.secondary_department || '',
    fullName: row.full_name,
    gradeSchool: row.grade_school || '',
    studentId: includePrivateFields ? row.student_id || '' : '',
    avatarUrl: row.avatar_url || '',
    bio: row.bio || '',
    achievements: row.achievements || '',
    facebookUrl: row.facebook_url || '',
    tiktokUrl: row.tiktok_url || '',
    isPublic: row.is_public !== false,
  };
}

export default function App() {
  const tr = useTr();
  const [clubConfig, setClubConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(CLUB_CONFIG_STORAGE_KEY);
      if (saved) {
        return mergeClubConfig(CLUB_CONFIG, extractPublicClubConfig(JSON.parse(saved)));
      }
    } catch {
      // ignore
    }
    return mergeClubConfig(CLUB_CONFIG, null);
  });
  // Cấu hình chỉ để HIỂN THỊ: mùa Noel đổi logo và banner sang ảnh Giáng sinh. Việc lưu cấu hình luôn dùng bản gốc clubConfig.
  const displayClubConfig = useMemo(() => applySeasonTheme(clubConfig), [clubConfig]);

  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');

  const initialRoute = useMemo(() => parseLocationRoute(), []);
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [campaignSubTab, setCampaignSubTab] = useState(initialRoute.subTab);
  const [pendingCampaignSlug, setPendingCampaignSlug] = useState(initialRoute.campaignSlug);
  // Đã nhận xong danh sách chiến dịch từ máy chủ chưa. Liên kết /chien-dich/<mã> (mã QR, bài chia sẻ) phải đợi tới lúc này mới biết có tìm thấy hay không.
  const [campaignsSynced, setCampaignsSynced] = useState(!isSupabaseConfigured);
  const [internalSubTab, setInternalSubTab] = useState('all');
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [socialTab, setSocialTab] = useState('all');
  const [externalSearch, setExternalSearch] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [legalTab, setLegalTab] = useState(null); // mở hộp thoại Pháp lý từ bất cứ đâu (tìm kiếm, thanh bên, chân trang)
  const [searchState, setSearchState] = useState({ open: false, q: '' });
  const [proposalsOpen, setProposalsOpen] = useState(false);
  const [proposalFeed, setProposalFeed] = useState([]); // đề xuất đang chờ (quản trị) hoặc đề xuất của chính mình
  const [internalMode, setInternalMode] = useState('pending'); // 'tables' | 'legacy' | 'pending'
  // Danh sách quyền truy cập đã tải xong chưa. Chưa xong thì chưa biết người này có phải thành viên, nên chưa vội đá khỏi /noi-bo.
  const [accessLoaded, setAccessLoaded] = useState(false);
  const [focusTarget, setFocusTarget] = useState(null); // { kind: 'schedule' | 'member' | 'map', id } để cuộn tới mục được liên kết

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem(USER_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authModal, setAuthModal] = useState({
    open: false,
    mode: 'login',
    redirectToCreate: false,
  });
  const [oauthWelcomeUser, setOauthWelcomeUser] = useState(null); // lời chào sau khi đăng nhập Google
  useEffect(() => {
    startContent();
    startEngagementRealtime();
    countVisit();
  }, []);
  const [mfaTick, setMfaTick] = useState(0); // tăng lên khi vừa nhập mã TOTP xong, để tải lại dữ liệu quản trị
  const [editorModal, setEditorModal] = useState({ open: false, campaign: null });
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [memberEditorModal, setMemberEditorModal] = useState({ open: false, member: null });
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [fundEditor, setFundEditor] = useState(null); // null = chưa biết / máy chủ chưa cài khóa quỹ; true/false theo quyền thật

  const [rawCampaigns, setRawCampaigns] = useState(() => {
    try {
      const saved = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_CAMPAIGNS;
  });

  const [orgMembers, setOrgMembers] = useState(() => {
    try {
      const saved = localStorage.getItem(ORG_MEMBERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_ORG_MEMBERS;
  });

  const [scheduleItems, setScheduleItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CLUB_SCHEDULE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_CLUB_SCHEDULE;
  });

  const [internalTasks, setInternalTasks] = useState(() => {
    try {
      const saved = sessionStorage.getItem(INTERNAL_TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_INTERNAL_TASKS;
  });

  const [internalAnnouncements, setInternalAnnouncements] = useState(() => {
    try {
      const saved = sessionStorage.getItem(INTERNAL_ANNS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_INTERNAL_ANNOUNCEMENTS;
  });

  const [causePick, setCausePick] = useState('all'); // lĩnh vực chọn ở trang chủ, dùng một lần khi mở danh sách chiến dịch
  const [donateState, setDonateState] = useState({ open: false, campaign: null });

  // Ngày hiện tại theo giờ Việt Nam. Đổi khi qua nửa đêm để số ngày còn lại được tính lại.
  const todayVn = useVnToday();

  const campaigns = useMemo(() => {
    const detailsMap = clubConfig.campaignDetailsById || {};
    const withDetails = rawCampaigns.map((camp) => {
      const merged = { ...(SEED_SCHEDULE_BY_ID[camp.id] || {}), ...(detailsMap[camp.id] || {}), ...camp };
      // Có ngày kết thúc thì tính số ngày còn lại theo giờ Việt Nam, không có thì giữ daysLeft đã lưu.
      const counted = withCampaignPhotos(applySupportCount(merged, transactions));
      return counted.endDate ? { ...counted, daysLeft: getCampaignDaysLeft(counted) } : counted;
    });
    // Workshop sắp diễn ra lên đầu, chiến dịch mới đăng tiếp theo, mục đã qua xuống cuối.
    return sortCampaignsByTime(withDetails, todayVn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCampaigns, clubConfig.campaignDetailsById, todayVn, transactions]);

  const selectedCampaignDetail = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  const accessInfo = useMemo(
    () => getUserAccessInfo(currentUser, orgMembers, clubConfig),
    [currentUser, orgMembers, clubConfig]
  );

  // Hồ sơ trên máy chủ là nguồn thật của ảnh đại diện / tên hiển thị: đổi ở đâu cũng hiện đủ mọi nơi.
  const { profile: myProfile } = useMyProfile(currentUser);
  const viewer = useMemo(() => {
    if (!currentUser) return null;
    return {
      ...currentUser,
      avatarUrl: myProfile?.avatar_url || currentUser.avatarUrl || '',
      fullName: myProfile?.display_name || currentUser.fullName,
      username: myProfile?.username || currentUser.username || '',
    };
  }, [currentUser, myProfile]);

  const editScope = useEditScope(currentUser?.email, mfaTick);
  const tier = computeTier(currentUser, accessInfo, clubConfig, editScope);
  const { mode: editMode, guard: guardEdit } = useEditGuard(tier);
  const isAdmin = tier === TIER.ADMIN;

  // Hộp Cài đặt CLB: hỏi máy chủ xem tài khoản này có được đổi nơi nhận tiền không (chưa cài dot-12d thì giữ nguyên hành vi cũ).
  useEffect(() => {
    if (!settingsModalOpen || !isSupabaseConfigured || !supabase) return undefined;
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('is_fund_editor');
        if (alive) setFundEditor(error || typeof data !== 'boolean' ? null : data);
      } catch {
        if (alive) setFundEditor(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [settingsModalOpen, currentUser?.email]);
  const maintenanceOn = useMaintenanceOn();
  const showMaintenance = maintenanceOn && !isAdmin;
  const canSeeInternal = Boolean(accessInfo.isClubMember);
  const navGroups = useMemo(() => buildNavGroups(tr, { isMember: canSeeInternal, isAdmin }), [tr, canSeeInternal, isAdmin]);
  const legalLinks = useMemo(() => buildLegalLinks(tr), [tr]);

  // Thẻ nhân sự nối với tài khoản qua email: ảnh đại diện + tên người dùng luôn là bản mới nhất của chủ tài khoản.
  const [linkedMap, setLinkedMap] = useState({});
  const [memberEmails, setMemberEmails] = useState({});
  const loadLinkedMembers = useCallback(async (force = false) => {
    setLinkedMap(await fetchLinkedMembers(force));
  }, []);
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    loadLinkedMembers();
    const onChanged = () => loadLinkedMembers(true);
    window.addEventListener('ignisia:profile-changed', onChanged);
    return () => window.removeEventListener('ignisia:profile-changed', onChanged);
  }, [loadLinkedMembers]);
  useEffect(() => {
    if (tier !== TIER.ADMIN) {
      setMemberEmails({});
      return;
    }
    fetchMemberEmails().then(setMemberEmails);
  }, [tier, mfaTick]);

  const membersLinked = useMemo(
    () =>
      orgMembers.map((m) => {
        const link = linkedMap[m.id];
        const email = memberEmails[m.id];
        if (!link && email === undefined) return m;
        return {
          ...m,
          avatarUrl: link?.avatarUrl || m.avatarUrl,
          username: link?.username || m.username || '',
          ...(email !== undefined ? { email } : {}),
        };
      }),
    [orgMembers, linkedMap, memberEmails]
  );

  // Trưởng/Phó ban Executive hoặc Web Developer chưa có trong danh sách quản trị: chỉ gửi được đề xuất.
  // Nhắc Ban điều hành ở Cài đặt > Phân quyền để thêm email nếu muốn họ sửa trực tiếp.
  const leadsNeedingAdmin = useMemo(() => {
    if (tier !== TIER.ADMIN) return [];
    const seen = new Set();
    const out = [];
    const consider = (email, name, role, department) => {
      const e = String(email || '').trim().toLowerCase();
      if (!e || seen.has(e)) return;
      const info = getUserAccessInfo({ email: e }, [], {
        adminEmails: clubConfig.adminEmails,
        memberAccessList: [{ email: e, role, department }],
      });
      if (computeTier({ email: e }, info, clubConfig) === TIER.LEAD && needsAdminListWarning(info, TIER.LEAD)) {
        seen.add(e);
        out.push({ email: e, name, department: String(department || '').toUpperCase() });
      }
    };
    (clubConfig.memberAccessList || []).forEach((m) => consider(m.email, m.name || m.fullName, m.role, m.department));
    membersLinked.forEach((m) => consider(m.email, m.fullName, m.role, m.department));
    return out;
  }, [tier, clubConfig, membersLinked]);

  const scheduleWithAddress = useMemo(() => {
    const addr = clubConfig.scheduleAddressById || {};
    return scheduleItems.map((s) => (addr[s.id] !== undefined ? { ...s, address: addr[s.id] } : s));
  }, [scheduleItems, clubConfig.scheduleAddressById]);

  const visiblePublicMembers = useMemo(() => {
    if (accessInfo.isClubMember) return membersLinked;
    return membersLinked
      .filter((m) => m.isPublic !== false || m.isMasked)
      .map((m) => ({ ...m, studentId: '', email: undefined }));
  }, [membersLinked, accessInfo.isClubMember]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(() => loadStatementSection(), { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(() => loadStatementSection(), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!pendingCampaignSlug || campaigns.length === 0) return;
    const matched = campaigns.find(
      (c) =>
        toCampaignSlug(c) === pendingCampaignSlug.toLowerCase() ||
        String(c.id).toLowerCase() === pendingCampaignSlug.toLowerCase()
    );
    if (matched) {
      setSelectedCampaignId(matched.id);
      setPendingCampaignSlug(null);
    } else if (campaignsSynced) {
      // Đã đồng bộ xong mà vẫn không có: bỏ qua (đường dẫn sai hoặc chiến dịch đã bị xóa).
      setPendingCampaignSlug(null);
    }
  }, [pendingCampaignSlug, campaigns, campaignsSynced]);

  useEffect(() => {
    const routeKey =
      activePage === 'campaigns' && campaignSubTab === 'schedule' ? 'schedule' : activePage;
    const baseMeta = PAGE_SEO_META[routeKey] || PAGE_SEO_META.home;
    const finalTitle = selectedCampaignDetail
      ? `${selectedCampaignDetail.title} | Chiến dịch IGNISIA PTNK`
      : baseMeta.title;
    const finalDescription = selectedCampaignDetail?.summary || baseMeta.description;
    const finalPath = selectedCampaignDetail
      ? `/chien-dich/${toCampaignSlug(selectedCampaignDetail)}`
      : baseMeta.path;
    const finalUrl = `${SITE_ORIGIN}${finalPath}`;

    document.title = finalTitle;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', finalDescription);
    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) canonicalTag.setAttribute('href', finalUrl);
    const ogUrlTag = document.querySelector('meta[property="og:url"]');
    if (ogUrlTag) ogUrlTag.setAttribute('content', finalUrl);
    const ogTitleTag = document.querySelector('meta[property="og:title"]');
    if (ogTitleTag) ogTitleTag.setAttribute('content', finalTitle);
    const ogDescTag = document.querySelector('meta[property="og:description"]');
    if (ogDescTag) ogDescTag.setAttribute('content', finalDescription);
    const twTitleTag = document.querySelector('meta[name="twitter:title"]');
    if (twTitleTag) twTitleTag.setAttribute('content', finalTitle);
    const twDescTag = document.querySelector('meta[name="twitter:description"]');
    if (twDescTag) twDescTag.setAttribute('content', finalDescription);
    const robotsTag = document.querySelector('meta[name="robots"]');
    if (robotsTag) {
      robotsTag.setAttribute(
        'content',
        baseMeta.noindex ? 'noindex, nofollow' : 'index, follow'
      );
    }
  }, [activePage, campaignSubTab, selectedCampaignDetail]);

  useEffect(() => {
    const settled = accessLoaded || !currentUser || !isSupabaseConfigured;
    if (activePage === 'internal' && settled && !accessInfo.isClubMember) {
      setActivePage('home');
      window.history.replaceState(null, '', '/');
    }
  }, [activePage, accessInfo.isClubMember, accessLoaded, currentUser]);

  const navigateToPage = useCallback((page, subTab = null) => {
    const nextPage = PAGE_SEO_META[page] ? page : 'home';
    setSelectedCampaignId(null);
    setActivePage(nextPage);
    let nextPath = '/';
    if (nextPage === 'campaigns') {
      const targetSub = subTab || 'list';
      setCampaignSubTab(targetSub);
      nextPath = targetSub === 'schedule' ? '/thoi-khoa-bieu' : '/chien-dich';
    } else if (nextPage === 'internal') {
      setInternalSubTab(subTab || 'all');
      nextPath = '/noi-bo';
    } else {
      nextPath = PAGE_SEO_META[nextPage].path;
    }
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // v2.0: cho bình luận / thả tim biết ai đang đăng nhập, và cho phép mở cửa sổ đăng nhập từ bất kỳ đâu.
  useEffect(() => {
    setEngagementUser(currentUser);
  }, [currentUser]);

  // Đợt 3: điểm danh đăng nhập (1 điểm mỗi ngày theo giờ Việt Nam). Máy chủ tự chặn cộng trùng.
  useEffect(() => {
    const uid = currentUser?.id;
    if (!uid) return undefined;
    recordDailyLogin(uid);
    const onVisible = () => {
      if (document.visibilityState === 'visible') recordDailyLogin(uid);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [currentUser?.id]);

  useEffect(() => {
    const onOpenAuth = (e) =>
      setAuthModal({ open: true, mode: e.detail?.mode || 'login', redirectToCreate: false });
    window.addEventListener(OPEN_AUTH_EVENT, onOpenAuth);
    return () => window.removeEventListener(OPEN_AUTH_EVENT, onOpenAuth);
  }, []);

  // Chữ PTNK màu xanh đậm ở mọi nơi (CSS Custom Highlight API, không đụng vào DOM của React).
  useEffect(() => startBrandHighlight(document.getElementById('root')), []);

  // Liên kết hủy bản tin trong thư: /?huy-ban-tin=<mã>. Hủy ngay khi mở, rồi gỡ mã khỏi thanh địa chỉ.
  useEffect(() => {
    const token = parseUnsubToken(window.location.search);
    if (!token) return;
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // bỏ qua
    }
    (async () => {
      const r = isSupabaseConfigured && supabase ? await unsubscribeNewsletter(supabase, token) : { ok: false, error: 'missing' };
      noticeDialog({
        title: tr('Hủy nhận bản tin', 'Newsletter unsubscribe', '退订简报'),
        message: r.ok
          ? r.changed
            ? tr('Đã hủy. Bạn sẽ không nhận bản tin của IGNISIA PTNK nữa. Bạn có thể đăng ký lại ở chân trang bất cứ lúc nào.', 'Done. You will no longer receive the IGNISIA PTNK newsletter. You can sign up again from the footer any time.', '已退订，您将不再收到 IGNISIA PTNK 简报。可随时在页脚重新订阅。')
            : tr('Địa chỉ này đã được hủy trước đó, bạn không cần làm gì thêm.', 'This address was already unsubscribed; nothing more to do.', '该邮箱此前已退订，无需再操作。')
          : tr('Chưa hủy được (liên kết không đúng hoặc mất kết nối). Bạn có thể nhắn Fanpage để được hỗ trợ.', 'Could not unsubscribe (bad link or connection lost). You can message our Fanpage for help.', '暂时无法退订（链接无效或网络中断）。您可以私信粉丝专页获取帮助。'),
        tone: r.ok ? 'success' : 'warning',
      });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ctrl/⌘ + K hoặc phím "/" mở ô tìm kiếm toàn site.
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        setSearchState((prev) => ({ open: !prev.open, q: '' }));
      } else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setSearchState({ open: true, q: '' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openScheduleTab = useCallback(() => {
    setSelectedCampaignId(null);
    setActivePage('campaigns');
    setCampaignSubTab('schedule');
    if (window.location.pathname !== '/thoi-khoa-bieu') {
      window.history.pushState(null, '', '/thoi-khoa-bieu');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenCampaignDetail = useCallback((camp) => {
    if (!camp) return;
    setSelectedCampaignId(camp.id);
    const slugPath = `/chien-dich/${toCampaignSlug(camp)}`;
    if (window.location.pathname !== slugPath) {
      window.history.pushState(null, '', slugPath);
    }
  }, []);

  const handleCloseCampaignDetail = useCallback(() => {
    setSelectedCampaignId(null);
    const fallbackPath =
      activePage === 'campaigns'
        ? campaignSubTab === 'schedule'
          ? '/thoi-khoa-bieu'
          : '/chien-dich'
        : PAGE_SEO_META[activePage]?.path || '/';
    if (window.location.pathname !== fallbackPath) {
      window.history.pushState(null, '', fallbackPath);
    }
  }, [activePage, campaignSubTab]);

  useEffect(() => {
    const onPopState = () => {
      if (
        window.location.hash.includes('access_token=') ||
        window.location.search.includes('code=')
      ) {
        return;
      }
      const next = parseLocationRoute();
      setActivePage(next.page);
      setCampaignSubTab(next.subTab);
      if (next.campaignSlug) {
        setPendingCampaignSlug(next.campaignSlug);
      } else {
        setSelectedCampaignId(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        const mapped = mapSupabaseUser(data.session.user, clubConfig.adminEmails);
        setCurrentUser(mapped);
        sessionStorage.setItem(USER_SESSION_KEY, JSON.stringify(mapped));
        if (consumeOAuthWelcome(true)) setOauthWelcomeUser(mapped);
      } else {
        consumeOAuthWelcome(false);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === 'MFA_CHALLENGE_VERIFIED') setMfaTick((n) => n + 1);
      if (session?.user) {
        const mapped = mapSupabaseUser(session.user, clubConfig.adminEmails);
        setCurrentUser(mapped);
        sessionStorage.setItem(USER_SESSION_KEY, JSON.stringify(mapped));
      } else {
        setCurrentUser(null);
        sessionStorage.removeItem(USER_SESSION_KEY);
        sessionStorage.removeItem(INTERNAL_TASKS_STORAGE_KEY);
        sessionStorage.removeItem(INTERNAL_ANNS_STORAGE_KEY);
      }
    });
    return () => subscription.unsubscribe();
  }, [clubConfig.adminEmails]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('club_settings')
      .select('config')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data?.config) {
          const publicConfig = extractPublicClubConfig(data.config);
          setClubConfig((prev) => {
            const merged = mergeClubConfig(prev, publicConfig);
            try {
              localStorage.setItem(
                CLUB_CONFIG_STORAGE_KEY,
                JSON.stringify(extractPublicClubConfig(merged))
              );
            } catch {
              // ignore
            }
            return merged;
          });
        }
      });
  }, []);

  // Danh sách quyền truy cập (email quản trị + thành viên) và dữ liệu nội bộ.
  const reloadInternal = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const result = await internalApi.loadInternal();
      if (result.mode === 'tables') {
        setInternalMode('tables');
        setInternalTasks(result.tasks);
        setInternalAnnouncements(result.announcements);
        return;
      }
    } catch {
      // Lỗi mạng tạm thời: giữ nguyên dữ liệu đang có, không đổi chế độ.
      return;
    }
    // Chưa chạy supabase/dot-6.sql: dùng cách lưu cũ (một khối JSON) để website vẫn chạy bình thường.
    setInternalMode('legacy');
    const { data, error } = await supabase
      .from('club_internal_data')
      .select('internal_tasks, internal_announcements')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) {
      if (Array.isArray(data.internal_tasks)) setInternalTasks(data.internal_tasks);
      if (Array.isArray(data.internal_announcements)) setInternalAnnouncements(data.internal_announcements);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser?.email) return;
    supabase
      .from('club_access_config')
      .select('admin_emails, member_access_list')
      .eq('id', 'default')
      .maybeSingle()
      .then((accessRes) => {
        setAccessLoaded(true);
        if (!accessRes.error && accessRes.data) {
          const nextAdmins = Array.isArray(accessRes.data.admin_emails) ? accessRes.data.admin_emails : [];
          const nextMembers = Array.isArray(accessRes.data.member_access_list) ? accessRes.data.member_access_list : [];
          setClubConfig((prev) => ({ ...prev, adminEmails: nextAdmins, memberAccessList: nextMembers }));
          setCurrentUser((prev) => (prev ? { ...prev, isAdmin: checkIsAdminEmail(prev.email, nextAdmins) } : prev));
          // Chỉ thành viên mới có quyền đọc dữ liệu nội bộ (RLS). Người ngoài CLB không gọi để khỏi tốn một lượt vô ích.
          const email = String(currentUser.email).trim().toLowerCase();
          const isMember =
            checkIsAdminEmail(email, nextAdmins) ||
            nextMembers.some((m) => String(m.email || '').trim().toLowerCase() === email);
          if (isMember) reloadInternal();
        }
      });
  }, [currentUser?.email, mfaTick, reloadInternal]);

  // Quay lại tab sau một lúc lâu thì tải lại dữ liệu nội bộ để không ghi đè lên thay đổi của người khác.
  useEffect(() => {
    if (!canSeeInternal || internalMode === 'pending') return undefined;
    let last = Date.now();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > 90000) {
        last = Date.now();
        reloadInternal();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [canSeeInternal, internalMode, reloadInternal]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('campaigns')
      .select(
        'id, title, code, category, location, goal, raised, supporters, days_left, image, summary, created_at'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        setCampaignsSynced(true);
        if (!error && Array.isArray(data)) {
          setRawCampaigns(
            data.map((row) => ({
              id: row.id,
              title: String(row.title ?? ''),
              code: String(row.code ?? ''),
              category: String(row.category ?? ''),
              location: String(row.location ?? ''),
              goal: Number(row.goal) || 0,
              raised: Number(row.raised) || 0,
              supporters: Number(row.supporters) || 0,
              daysLeft: Number.isFinite(Number(row.days_left)) ? Number(row.days_left) : 15,
              image: row.image || '',
              summary: row.summary || '',
              createdAt: row.created_at || '',
            }))
          );
        }
      });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const isVerifiedMember = Boolean(accessInfo.isClubMember);
    // Chỉ đọc các cột công khai. Mã số học sinh (student_id) là dữ liệu riêng tư nên
    // lấy riêng qua hàm RPC chỉ trả dữ liệu cho thành viên đã đăng nhập (xem supabase/security.sql).
    const publicCols =
      'id, department, role, secondary_role, full_name, grade_school, avatar_url, bio, achievements, facebook_url, tiktok_url';

    const loadPrivateStudentIds = async () => {
      const byId = {};
      const rpcRes = await supabase.rpc('org_member_student_ids');
      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        rpcRes.data.forEach((r) => {
          byId[r.id] = r.student_id;
        });
        return byId;
      }
      // CSDL cũ chưa tạo hàm RPC: thử đọc cột trực tiếp. Nếu cột bị khóa hoặc không tồn tại thì bỏ qua.
      const legacy = await supabase.from('org_members').select('id, student_id');
      if (!legacy.error && Array.isArray(legacy.data)) {
        legacy.data.forEach((r) => {
          byId[r.id] = r.student_id;
        });
      }
      return byId;
    };

    const loadMembers = async () => {
      // Thử từ đủ cột (có ban phụ) đến ít cột nhất: CSDL cũ chưa chạy dot-10.sql / chưa có is_public vẫn tải được danh sách.
      let res = await supabase.from('org_members').select(`${publicCols}, secondary_department, is_public`);
      if (res.error) res = await supabase.from('org_members').select(`${publicCols}, is_public`);
      if (res.error) {
        // Bảng chưa có cột is_public
        res = await supabase.from('org_members').select(publicCols);
      }
      if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
        const privateById = isVerifiedMember ? await loadPrivateStudentIds() : {};
        const mapped = res.data
          .filter((row) => isVerifiedMember || row.is_public !== false)
          .map((row) =>
            mapOrgMemberRow({ ...row, student_id: privateById[row.id] ?? '' }, isVerifiedMember)
          );
        // Khách chưa đăng nhập: thành viên chưa công khai tên vẫn hiện ban + chức vụ, tên chỉ còn chữ cái đầu (vd "V.A").
        // Hàm org_members_masked (dot-12.sql) không trả ảnh, tiểu sử, lớp hay liên kết; chưa chạy dot-12 thì bỏ qua lặng lẽ.
        let masked = [];
        if (!isVerifiedMember) {
          try {
            const mres = await supabase.rpc('org_members_masked');
            if (!mres.error && Array.isArray(mres.data)) {
              masked = mres.data.map((r) => ({
                id: String(r.id),
                department: r.department,
                role: r.role || 'Member',
                secondaryRole: r.secondary_role || '',
                secondaryDepartment: r.secondary_department || '',
                fullName: String(r.display_name || '?'),
                gradeSchool: '',
                studentId: '',
                avatarUrl: '',
                bio: '',
                achievements: '',
                facebookUrl: '',
                tiktokUrl: '',
                isPublic: false,
                isMasked: true,
              }));
            }
          } catch {
            // máy chủ chưa có hàm: giữ danh sách công khai như cũ
          }
        }
        setOrgMembers([...mapped, ...masked]);
      }
    };

    loadMembers();
  }, [accessInfo.isClubMember]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('club_schedule')
      .select('id, title, date, start_time, end_time, location, department, status, description')
      .order('date', { ascending: true })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) {
          setScheduleItems(
            sortScheduleItems(data.map((row) => ({
              id: row.id,
              title: row.title,
              date: row.date,
              startTime: row.start_time || '',
              endTime: row.end_time || '',
              location: row.location || '',
              department: row.department || 'Toàn CLB',
              status: row.status || 'upcoming',
              description: row.description || '',
            })))
          );
        }
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(campaigns));
    } catch {
      // ignore
    }
  }, [campaigns]);

  useEffect(() => {
    try {
      const safeToCache = orgMembers.map((m) => ({ ...m, studentId: '' }));
      localStorage.setItem(ORG_MEMBERS_STORAGE_KEY, JSON.stringify(safeToCache));
    } catch {
      // ignore
    }
  }, [orgMembers]);

  useEffect(() => {
    try {
      localStorage.setItem(CLUB_SCHEDULE_STORAGE_KEY, JSON.stringify(scheduleItems));
    } catch {
      // ignore
    }
  }, [scheduleItems]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      sessionStorage.setItem(INTERNAL_TASKS_STORAGE_KEY, JSON.stringify(internalTasks));
    } catch {
      // ignore
    }
  }, [internalTasks, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      sessionStorage.setItem(INTERNAL_ANNS_STORAGE_KEY, JSON.stringify(internalAnnouncements));
    } catch {
      // ignore
    }
  }, [internalAnnouncements, currentUser]);

  const fetchStatement = useCallback(async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: sbRows, error: sbError } = await supabase
          .from('transactions')
          .select(
            'transaction_id, tx_date, tx_type, sender, note, campaign, amount, receipt_url'
          )
          .order('tx_date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(1000);
        if (!sbError && Array.isArray(sbRows) && sbRows.length > 0) {
          setTransactions(
            sbRows.map((row) => ({
              id: row.transaction_id,
              date: row.tx_date,
              type: row.tx_type,
              sender: row.sender,
              note: row.note,
              campaign: row.campaign,
              amount: Number(row.amount) || 0,
              receiptUrl: row.receipt_url || '',
            }))
          );
          setIsLive(true);
          setLastUpdated(formatVnTime());
          return;
        }
      }
      const scriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
      if (!scriptUrl) {
        setTransactions(MOCK_TRANSACTIONS);
        setIsLive(false);
        setLastUpdated(formatVnTime());
        return;
      }
      // Quá 15 giây không có phản hồi thì hủy, tránh treo biểu tượng đang tải mãi
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let res;
      try {
        res = await fetch(scriptUrl, { signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) throw new Error('Không thể tải dữ liệu từ Apps Script');
      const data = await res.json();
      if (Array.isArray(data.transactions) && data.transactions.length > 0) {
        setTransactions(
          data.transactions.map((tx) => ({
            ...tx,
            receiptUrl:
              tx.receiptUrl || tx.receipt || tx.chung_tu || tx.hoa_don || tx.proof || '',
          }))
        );
        setIsLive(true);
      } else {
        setTransactions([]);
        setIsLive(false);
      }
      setLastUpdated(formatVnTime());
    } catch {
      // Lỗi mạng tạm thời: giữ nguyên số liệu đang hiển thị và mốc cập nhật cũ,
      // không xóa trắng sao kê và không ghi giờ cập nhật giả.
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatement();
  }, [fetchStatement]);

  const stats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let inCount = 0;
    let outCount = 0;
    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'IN') {
        totalIn += amt;
        inCount += 1;
      } else {
        totalOut += amt;
        outCount += 1;
      }
    });
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
      inCount,
      outCount,
    };
  }, [transactions]);

  const failNotice = (err, kind = 'save') => {
    const msg = String(err?.message || err || '');
    const text =
      kind === 'proposal'
        ? proposalErrorMessage(err, tr)
        : kind === 'delete'
          ? tr(
              'Chưa xóa được trên máy chủ (mạng lỗi, phiên hết hạn hoặc tài khoản chưa đủ quyền). Chưa có gì bị xóa, bạn đăng nhập lại bằng tài khoản có quyền rồi thử lại.',
              'Could not delete on the server (network error, expired session or not enough permission). Nothing was deleted, so sign in with an account that has permission and retry.',
              '未能在服务器上删除（网络错误、会话过期或权限不足）。没有任何内容被删除，请用有权限的账号重新登录后重试。'
            )
        : kind === 'internal'
          ? internalApi.internalErrorMessage(err, tr)
          : kind === 'keep'
            ? msg.includes('row-level security') || err?.code === '42501'
              ? tr(
                  'Máy chủ từ chối lưu vì tài khoản này chưa có quyền chỉnh sửa. Hãy đăng nhập lại bằng tài khoản quản trị. Nội dung trong cửa sổ vẫn còn nguyên.',
                  'The server refused to save because this account is not allowed to edit. Sign in with an admin account. What you typed is still in the window.',
                  '服务器拒绝保存，因为该账号没有编辑权限。请用管理员账号重新登录。窗口中的内容仍然保留。'
                )
              : tr(
                  'Chưa lưu được lên máy chủ, chưa có gì bị thay đổi. Bạn kiểm tra mạng rồi bấm Lưu lại, nội dung trong cửa sổ vẫn còn nguyên.',
                  'Could not save to the server, nothing was changed. Check your connection and press Save again; what you typed is still in the window.',
                  '未能保存到服务器，没有任何更改。请检查网络后再次点击保存，窗口中的内容仍然保留。'
                )
          : msg.includes('row-level security') || err?.code === '42501'
            ? tr(
                'Máy chủ từ chối lưu vì tài khoản này chưa có quyền chỉnh sửa. Thay đổi chỉ hiện tạm trên máy bạn, tải lại trang sẽ mất.',
                'The server refused to save because this account is not allowed to edit. The change only shows on your device and will be lost on reload.',
                '服务器拒绝保存，因为该账号没有编辑权限。更改仅暂时显示在你的设备上，刷新后会丢失。'
              )
            : tr(
                'Chưa lưu được lên máy chủ. Thay đổi chỉ hiện tạm trên máy bạn, hãy kiểm tra mạng rồi thử lại.',
                'Could not save to the server. The change only shows on your device for now, check your connection and try again.',
                '未能保存到服务器。更改暂时仅显示在你的设备上，请检查网络后重试。'
              );
    return noticeDialog({ title: tr('Chưa lưu được', 'Could not save', '未能保存'), message: text, tone: 'error' });
  };

  const dbOk = async (promise) => {
    const { error } = await promise;
    if (error) throw error;
  };

  // Lưu theo cấp quyền: Ban điều hành + Dev lưu thẳng, Trưởng/Phó ban (và thành viên với vài loại) gửi đề xuất,
  // người còn lại bị khóa. Quyền thật nằm ở RLS trên máy chủ; đây chỉ là lớp giao diện cho khớp.
  // Trả về true khi đã lưu / gửi đề xuất xong, false khi lỗi hoặc bị khóa quyền (cửa sổ nhập dựa vào đây để giữ lại nội dung).
  // failKind = 'keep': dùng cho nơi chỉ cập nhật giao diện SAU khi máy chủ đã nhận (không có thay đổi tạm trên máy).
  const runEdit = async (kind, { target = '', summary = '', payload = {}, apply, failKind = 'save' }) => {
    const m = editMode(kind);
    if (m === 'direct') {
      try {
        await apply();
        return true;
      } catch (err) {
        await failNotice(err, failKind);
        return false;
      }
    }
    if (m === 'propose') {
      try {
        await submitProposal({ kind, target, summary, payload });
        await noticeDialog({
          title: tr('Đã gửi đề xuất', 'Proposal sent', '提案已提交'),
          message: proposalSentMessage(tr),
          tone: 'success',
        });
        refreshProposalFeed();
        return true;
      } catch (err) {
        await failNotice(err, 'proposal');
        return false;
      }
    }
    guardEdit(kind);
    return false;
  };

  // Xóa: hỏi xác nhận trước, rồi mới lưu / gửi đề xuất.
  const runDelete = async (kind, { message, target, summary, apply }) => {
    const m = editMode(kind);
    if (m === 'locked' || m === 'hidden') {
      guardEdit(kind);
      return;
    }
    const ok = await confirmDialog({
      title: tr('Xác nhận xóa', 'Confirm deletion', '确认删除'),
      message,
      confirmLabel: m === 'propose' ? tr('Gửi đề xuất xóa', 'Send deletion proposal', '提交删除提案') : tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    await runEdit(kind, { target, summary, payload: { id: target }, apply, failKind: 'delete' });
  };

  const handleSaveClubConfig = async (updatedConfig) => {
    // Đổi nơi nhận tiền (tài khoản ngân hàng, nội dung chuyển khoản, mã VietQR) cần xác nhận lại bằng mã OTP gửi về email.
    if (bankConfigChanged(clubConfig, updatedConfig)) {
      const ok = await askReauth({
        email: currentUser?.email || '',
        reason: tr(
          'Bạn đang đổi nơi nhận tiền của câu lạc bộ (tài khoản ngân hàng hoặc mã VietQR). Để tránh bị đổi nhầm hoặc bị người khác lợi dụng, hãy nhập mã gửi về email của bạn.',
          'You are changing where the club receives money (bank account or VietQR code). To prevent mistakes or misuse, enter the code sent to your email.',
          '您正在更改社团的收款方式（银行账户或 VietQR 二维码）。为防止误操作或被他人冒用，请输入发送到您邮箱的验证码。'
        ),
      });
      if (!ok) {
        await noticeDialog({
          title: tr('Chưa đổi nơi nhận tiền', 'Payment details not changed', '收款信息未更改'),
          message: tr('Chưa xác nhận được mã OTP nên thay đổi này chưa được lưu.', 'The one-time code was not confirmed, so this change was not saved.', '验证码未通过确认，因此此更改未保存。'),
          tone: 'warning',
        });
        return;
      }
      // Máy chủ chỉ nhận đổi tài khoản quỹ / ảnh QR qua hàm set_fund_config, kèm phiên OTP vừa xác nhận (supabase/dot-12d-fund-lock.sql).
      if (isSupabaseConfigured && supabase) {
        const applied = await applyFundChange({ proof: reauth.proofClient(), prev: clubConfig, next: updatedConfig });
        if (!applied.ok) {
          await noticeDialog({
            title: tr('Chưa đổi nơi nhận tiền', 'Payment details not changed', '收款信息未更改'),
            message: fundErrorMessage(applied.error, tr),
            tone: 'warning',
          });
          return;
        }
      }
    }
    const merged = mergeClubConfig(CLUB_CONFIG, {
      ...clubConfig,
      ...updatedConfig,
    });
    const publicOnly = extractPublicClubConfig(merged);
    setClubConfig(merged);
    try {
      localStorage.setItem(CLUB_CONFIG_STORAGE_KEY, JSON.stringify(publicOnly));
    } catch {
      // ignore
    }
    if (isSupabaseConfigured && supabase) {
      try {
        await dbOk(
          supabase.from('club_settings').upsert({
            id: 'default',
            config: publicOnly,
            updated_at: new Date().toISOString(),
          })
        );
        if (Array.isArray(updatedConfig.adminEmails) || Array.isArray(updatedConfig.memberAccessList)) {
          await dbOk(
            supabase.from('club_access_config').upsert({
              id: 'default',
              admin_emails: merged.adminEmails || [],
              member_access_list: merged.memberAccessList || [],
              updated_at: new Date().toISOString(),
            })
          );
        }
      } catch (err) {
        if (String(err?.message || err).includes('fund_locked')) {
          await noticeDialog({
            title: tr('Chưa đổi nơi nhận tiền', 'Payment details not changed', '收款信息未更改'),
            message: fundErrorMessage('locked', tr),
            tone: 'warning',
          });
        } else {
          await failNotice(err);
        }
      }
    }
  };

  const applySaveCharityLocation = async (savedLoc) => {
    const currentList = Array.isArray(clubConfig.charityLocations) ? clubConfig.charityLocations : [];
    const exists = currentList.some((item) => item.id === savedLoc.id);
    const nextList = exists
      ? currentList.map((item) => (item.id === savedLoc.id ? savedLoc : item))
      : [savedLoc, ...currentList];
    await handleSaveClubConfig({ ...clubConfig, charityLocations: nextList });
  };

  const applyDeleteCharityLocation = async (locId) => {
    const currentList = Array.isArray(clubConfig.charityLocations) ? clubConfig.charityLocations : [];
    await handleSaveClubConfig({
      ...clubConfig,
      charityLocations: currentList.filter((item) => item.id !== locId),
    });
  };

  const handleSaveCharityLocation = (savedLoc) =>
    runEdit('hub', {
      target: savedLoc.id,
      summary: tr(`Điểm trên bản đồ: ${savedLoc.title}`, `Map location: ${savedLoc.title}`, `地图地点：${savedLoc.title}`),
      payload: { location: savedLoc },
      apply: () => applySaveCharityLocation(savedLoc),
    });

  const handleDeleteCharityLocation = (locId) => {
    const loc = (clubConfig.charityLocations || []).find((l) => l.id === locId);
    return runDelete('hub_delete', {
      message: tr('Bạn có chắc muốn xóa điểm tiếp nhận này khỏi bản đồ không?', 'Are you sure you want to remove this location from the map?', '确定要从地图上移除这个地点吗？'),
      target: locId,
      summary: tr(`Xóa điểm bản đồ: ${loc?.title || locId}`, `Remove map location: ${loc?.title || locId}`, `删除地图地点：${loc?.title || locId}`),
      apply: () => applyDeleteCharityLocation(locId),
    });
  };

  const handleResetClubConfig = async () => {
    const resetConfig = mergeClubConfig(CLUB_CONFIG, null);
    const publicOnly = extractPublicClubConfig(resetConfig);
    setClubConfig((prev) => ({
      ...publicOnly,
      adminEmails: prev.adminEmails || [],
      memberAccessList: prev.memberAccessList || [],
    }));
    try {
      localStorage.removeItem(CLUB_CONFIG_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (isSupabaseConfigured && supabase) {
      try {
        await dbOk(
          supabase.from('club_settings').upsert({
            id: 'default',
            config: publicOnly,
            updated_at: new Date().toISOString(),
          })
        );
      } catch (err) {
        await failNotice(err);
      }
    }
  };

  const handleAddSocialEmbed = async (newEmbed) => {
    await handleSaveClubConfig({
      ...clubConfig,
      socialEmbeds: [newEmbed, ...(clubConfig.socialEmbeds || [])],
    });
  };

  const handleDeleteSocialEmbed = async (embedId) => {
    await handleSaveClubConfig({
      ...clubConfig,
      socialEmbeds: (clubConfig.socialEmbeds || []).filter((item) => item.id !== embedId),
    });
  };

  const handleUpdateMemberAccessList = async (updatedList) => {
    setClubConfig((prev) => ({
      ...prev,
      memberAccessList: updatedList,
    }));
    if (isSupabaseConfigured && supabase) {
      try {
        await dbOk(
          supabase.from('club_access_config').upsert({
            id: 'default',
            admin_emails: clubConfig.adminEmails || [],
            member_access_list: updatedList,
            updated_at: new Date().toISOString(),
          })
        );
      } catch (err) {
        await failNotice(err);
      }
    }
  };

  /* ------------------------------------------------ Nội bộ: công việc & bảng tin */
  const patchTaskState = (saved) =>
    setInternalTasks((prev) =>
      prev.some((t) => t.id === saved.id)
        ? prev.map((t) => (t.id === saved.id ? { ...t, ...saved } : t))
        : [saved, ...prev]
    );

  const saveLegacyBlob = async (nextTasks, nextAnns) => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      await dbOk(
        supabase.from('club_internal_data').upsert({
          id: 'default',
          internal_tasks: nextTasks,
          internal_announcements: nextAnns,
          updated_at: new Date().toISOString(),
        })
      );
    } catch (err) {
      await failNotice(err, 'internal');
    }
  };

  const handleSaveInternalTask = async (savedTask) => {
    if (internalMode === 'tables') {
      try {
        patchTaskState(await internalApi.saveTaskRow(savedTask));
      } catch (err) {
        await failNotice(err, 'internal');
        reloadInternal();
      }
      return;
    }
    const nextTasks = internalTasks.some((t) => t.id === savedTask.id)
      ? internalTasks.map((t) => (t.id === savedTask.id ? savedTask : t))
      : [savedTask, ...internalTasks];
    setInternalTasks(nextTasks);
    await saveLegacyBlob(nextTasks, internalAnnouncements);
  };

  // Người được giao / thành viên cùng ban cập nhật tiến độ (trạng thái + checklist) mà không cần quyền sửa nội dung việc.
  const handleTaskProgress = async (taskId, status, checklist) => {
    try {
      const saved = await internalApi.setTaskProgress(taskId, status, checklist);
      if (saved) patchTaskState(saved);
      return saved;
    } catch (err) {
      await failNotice(err, 'internal');
      reloadInternal();
      return null;
    }
  };

  const handleDeleteInternalTask = async (taskId) => {
    const ok = await confirmDialog({
      title: tr('Xóa đầu việc', 'Delete task', '删除任务'),
      message: tr('Bạn có chắc muốn xóa đầu việc này không?', 'Are you sure you want to delete this task?', '确定要删除这个任务吗？'),
      confirmLabel: tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    const nextTasks = internalTasks.filter((t) => t.id !== taskId);
    if (internalMode === 'tables') {
      try {
        await internalApi.deleteTaskRow(taskId);
        setInternalTasks(nextTasks);
      } catch (err) {
        await failNotice(err, 'internal');
      }
      return;
    }
    setInternalTasks(nextTasks);
    await saveLegacyBlob(nextTasks, internalAnnouncements);
  };

  const handleSaveInternalAnnouncement = async (savedAnn) => {
    if (internalMode === 'tables') {
      try {
        const saved = await internalApi.saveAnnouncementRow(savedAnn, { isNew: true });
        setInternalAnnouncements((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
      } catch (err) {
        await failNotice(err, 'internal');
      }
      return;
    }
    const nextAnns = [savedAnn, ...internalAnnouncements];
    setInternalAnnouncements(nextAnns);
    await saveLegacyBlob(internalTasks, nextAnns);
  };

  const handleUpdateInternalAnnouncement = async (updatedAnn) => {
    const prev = internalAnnouncements.find((a) => a.id === updatedAnn.id);
    const nextAnns = internalAnnouncements.map((a) => (a.id === updatedAnn.id ? updatedAnn : a));
    setInternalAnnouncements(nextAnns);
    if (internalMode === 'tables') {
      try {
        const likesChanged = JSON.stringify(prev?.likes || []) !== JSON.stringify(updatedAnn.likes || []);
        const bodyChanged =
          !prev ||
          ['title', 'content', 'pinned', 'department', 'imageUrl', 'bgTheme', 'feeling', 'location', 'taggedPeople', 'milestone'].some(
            (k) => (prev?.[k] ?? '') !== (updatedAnn?.[k] ?? '')
          );
        if (likesChanged) {
          const likes = await internalApi.toggleAnnouncementLike(updatedAnn.id);
          if (likes) setInternalAnnouncements((cur) => cur.map((a) => (a.id === updatedAnn.id ? { ...a, likes } : a)));
        }
        if (bodyChanged) {
          const saved = await internalApi.saveAnnouncementRow(updatedAnn, { isNew: false });
          setInternalAnnouncements((cur) => cur.map((a) => (a.id === saved.id ? { ...a, ...saved, likes: a.likes } : a)));
        }
      } catch (err) {
        await failNotice(err, 'internal');
        reloadInternal();
      }
      return;
    }
    await saveLegacyBlob(internalTasks, nextAnns);
  };

  const handleDeleteInternalAnnouncement = async (annId) => {
    const ok = await confirmDialog({
      title: tr('Xóa thông báo', 'Delete announcement', '删除公告'),
      message: tr('Bạn có chắc muốn xóa thông báo này không?', 'Are you sure you want to delete this announcement?', '确定要删除这条公告吗？'),
      confirmLabel: tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    const nextAnns = internalAnnouncements.filter((a) => a.id !== annId);
    if (internalMode === 'tables') {
      try {
        await internalApi.deleteAnnouncementRow(annId);
        setInternalAnnouncements(nextAnns);
      } catch (err) {
        await failNotice(err, 'internal');
      }
      return;
    }
    setInternalAnnouncements(nextAnns);
    await saveLegacyBlob(internalTasks, nextAnns);
  };

  const handleAuthSuccess = (userProfile, redirectToCreate) => {
    const enrichedProfile = {
      ...userProfile,
      isAdmin: checkIsAdminEmail(userProfile.email, clubConfig.adminEmails),
    };
    setCurrentUser(enrichedProfile);
    sessionStorage.setItem(USER_SESSION_KEY, JSON.stringify(enrichedProfile));
    setAuthModal({ open: false, mode: 'login', redirectToCreate: false });
    const nextAccess = getUserAccessInfo(enrichedProfile, orgMembers, clubConfig);
    if (redirectToCreate && enrichedProfile.isAdmin) {
      setEditorModal({ open: true, campaign: null });
    } else if (nextAccess.isClubMember && activePage === 'home') {
      navigateToPage('internal');
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setInternalMode('pending');
    setProposalFeed([]);
    setInternalTasks(INITIAL_INTERNAL_TASKS);
    setInternalAnnouncements(INITIAL_INTERNAL_ANNOUNCEMENTS);
    setClubConfig((prev) => ({
      ...prev,
      adminEmails: [],
      memberAccessList: [],
    }));
    sessionStorage.removeItem(USER_SESSION_KEY);
    sessionStorage.removeItem(INTERNAL_TASKS_STORAGE_KEY);
    sessionStorage.removeItem(INTERNAL_ANNS_STORAGE_KEY);
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_ALL_CACHES' });
    }
    if (activePage === 'internal') {
      navigateToPage('home');
    }
  };

  /* ------------------------------------------------ Chiến dịch */
  // Lưu chiến dịch: máy chủ nhận xong rồi mới cập nhật giao diện, nên lỗi thì không có gì thay đổi nửa vời trên máy.
  // Thứ tự: (1) phần chi tiết trong club_settings, (2) dòng chính trong bảng campaigns. Lỗi ở bước 1 thì chưa ghi gì;
  // lỗi ở bước 2 thì phần chi tiết thừa vô hại, bấm Lưu lại sẽ ghi đè cùng một mã nên không bị trùng.
  const applySaveCampaign = async (savedItem) => {
    const details = {
      itemType: savedItem.itemType || 'project',
      gen: savedItem.gen || '',
      genLabel: savedItem.genLabel || '',
      endDate: savedItem.endDate || '',
      eventDate: savedItem.eventDate || '',
      eventTime: savedItem.eventTime || '',
      eventAddress: savedItem.eventAddress || '',
      placeSlug: savedItem.placeSlug || '',
      journeySlug: savedItem.journeySlug || '',
      registrationUrl: savedItem.registrationUrl || '',
      bookletUrl: savedItem.bookletUrl || '',
      recipientOrg: savedItem.recipientOrg || '',
      recipientAddress: savedItem.recipientAddress || '',
      imageDescription: savedItem.imageDescription || '',
      storyTitle: savedItem.storyTitle || '',
      storyContent: savedItem.storyContent || '',
      contentBlocks: Array.isArray(savedItem.contentBlocks) ? savedItem.contentBlocks : [],
      activities: Array.isArray(savedItem.activities) ? savedItem.activities : [],
      expenseBreakdown: Array.isArray(savedItem.expenseBreakdown) ? savedItem.expenseBreakdown : [],
      sponsors: Array.isArray(savedItem.sponsors) ? savedItem.sponsors : [],
      causes: Array.isArray(savedItem.causes) ? savedItem.causes : [],
      socialUrl: savedItem.socialUrl || '',
      postUrl: savedItem.postUrl || '',
      impactUnitLabel: savedItem.impactUnitLabel || '',
      impactUnitCost: Number(savedItem.impactUnitCost) > 0 ? Number(savedItem.impactUnitCost) : 0,
      postReport: savedItem.postReport || null,
    };
    if (isSupabaseConfigured && supabase) {
      // Đọc cấu hình mới nhất trên máy chủ rồi chỉ thay phần của chiến dịch này, để không đè lên thay đổi
      // (thông báo, liên kết mạng xã hội...) mà người khác vừa lưu sau khi trang này được tải.
      const { data: row, error: readError } = await supabase
        .from('club_settings')
        .select('config')
        .eq('id', 'default')
        .maybeSingle();
      if (readError) throw readError;
      const serverConfig = row?.config && typeof row.config === 'object' && !Array.isArray(row.config) ? row.config : null;
      const base = serverConfig || extractPublicClubConfig(clubConfig);
      const serverNext = {
        ...base,
        campaignDetailsById: { ...(base.campaignDetailsById || {}), [savedItem.id]: details },
      };
      await dbOk(
        supabase.from('club_settings').upsert({
          id: 'default',
          config: serverNext,
          updated_at: new Date().toISOString(),
        })
      );
      await dbOk(
        supabase.from('campaigns').upsert({
          id: savedItem.id,
          title: savedItem.title,
          code: savedItem.code,
          category: savedItem.category,
          location: savedItem.location,
          goal: savedItem.goal,
          raised: savedItem.raised,
          supporters: savedItem.supporters,
          days_left: savedItem.daysLeft,
          image: savedItem.image,
          summary: savedItem.summary,
        })
      );
    }
    setRawCampaigns((prev) => {
      const exists = prev.some((c) => c.id === savedItem.id);
      if (exists) {
        // Giữ nguyên ngày tạo cũ để mục không nhảy vị trí khi chỉnh sửa.
        return prev.map((c) =>
          c.id === savedItem.id ? { ...savedItem, createdAt: c.createdAt || savedItem.createdAt } : c
        );
      }
      return [{ ...savedItem, createdAt: savedItem.createdAt || new Date().toISOString() }, ...prev];
    });
    setClubConfig((prev) => ({
      ...prev,
      campaignDetailsById: { ...(prev.campaignDetailsById || {}), [savedItem.id]: details },
    }));
  };

  const applyDeleteCampaign = async (id) => {
    // Máy chủ xác nhận trước, giao diện cập nhật sau (RLS chặn thì delete trả 0 dòng mà không báo lỗi).
    if (isSupabaseConfigured && supabase) {
      await deleteConfirmed(supabase, 'campaigns', id);
    }
    setRawCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (selectedCampaignId === id) {
      handleCloseCampaignDetail();
    }
  };

  const handleSaveCampaign = (savedItem) => {
    const prev = campaigns.find((c) => c.id === savedItem.id) || null;
    return runEdit('campaign', {
      target: savedItem.id,
      summary: summarizeCampaignChange(prev, savedItem, tr),
      payload: { campaign: savedItem },
      apply: () => applySaveCampaign(savedItem),
      failKind: 'keep',
    });
  };

  const handleDeleteCampaign = (id) => {
    const camp = campaigns.find((c) => c.id === id);
    return runDelete('campaign_delete', {
      message: tr('Bạn có chắc muốn xóa chiến dịch này khỏi danh sách không?', 'Are you sure you want to remove this campaign from the list?', '确定要从列表中删除这个项目吗？'),
      target: id,
      summary: tr(`Xóa chiến dịch “${camp?.title || id}”`, `Delete campaign “${camp?.title || id}”`, `删除项目“${camp?.title || id}”`),
      apply: () => applyDeleteCampaign(id),
    });
  };

  // Thành viên gửi ảnh hậu trường cho một chiến dịch: chờ Ban điều hành duyệt rồi mới hiện trong mục ảnh nghiệm thu.
  const handleSubmitCampaignPhoto = async (campaign, photo) => {
    if (!campaign?.id || !photo?.url) return false;
    const m = editMode('campaign_photo');
    if (m === 'direct') {
      try {
        await applyCampaignPhoto({ campaignId: campaign.id, url: photo.url, caption: photo.caption || '' });
        await noticeDialog({ title: tr('Đã thêm ảnh', 'Photo added', '照片已添加'), message: tr('Ảnh đã được thêm vào chiến dịch.', 'The photo was added to the campaign.', '照片已添加到项目中。'), tone: 'success' });
        return true;
      } catch (err) {
        await failNotice(err);
        return false;
      }
    }
    if (m === 'propose') {
      try {
        await submitProposal({
          kind: 'campaign_photo',
          target: `${campaign.id}:${Date.now()}`,
          summary: tr(`Ảnh hậu trường cho “${campaign.title}”`, `Behind-the-scenes photo for “${campaign.title}”`, `“${campaign.title}”的幕后照片`),
          payload: { campaignId: campaign.id, url: photo.url, caption: photo.caption || '' },
        });
        await noticeDialog({ title: tr('Đã gửi ảnh', 'Photo sent', '照片已提交'), message: proposalSentMessage(tr), tone: 'success' });
        refreshProposalFeed();
        return true;
      } catch (err) {
        await failNotice(err, 'proposal');
        return false;
      }
    }
    guardEdit('campaign_photo');
    return false;
  };

  const applyCampaignPhoto = async ({ campaignId, url, caption }) => {
    const camp = campaigns.find((c) => c.id === campaignId);
    if (!camp) throw new Error('not_found');
    const report = camp.postReport && typeof camp.postReport === 'object' ? camp.postReport : {};
    const photos = Array.isArray(report.acceptancePhotos) ? report.acceptancePhotos : [];
    if (photos.some((p) => p?.url === url)) return;
    await applySaveCampaign({
      ...camp,
      postReport: { ...report, enabled: report.enabled ?? true, acceptancePhotos: [...photos, { id: `ph-${Date.now()}`, url, caption: caption || '' }] },
    });
  };

  /* ------------------------------------------------ Nhân sự */
  const applySaveMember = async (savedMember) => {
    const normalizedMember = {
      ...savedMember,
      isPublic: savedMember.isPublic !== false,
    };
    setOrgMembers((prev) => {
      const exists = prev.some((m) => m.id === normalizedMember.id);
      if (exists) {
        return prev.map((m) => (m.id === normalizedMember.id ? normalizedMember : m));
      }
      return [normalizedMember, ...prev];
    });
    if (isSupabaseConfigured && supabase) {
      const basePayload = {
        id: normalizedMember.id,
        department: normalizedMember.department,
        role: normalizedMember.role,
        secondary_role: normalizedMember.secondaryRole || '',
        full_name: normalizedMember.fullName,
        grade_school: normalizedMember.gradeSchool,
        student_id: normalizedMember.studentId,
        avatar_url: normalizedMember.avatarUrl,
        bio: normalizedMember.bio,
        achievements: normalizedMember.achievements,
        facebook_url: normalizedMember.facebookUrl,
        tiktok_url: normalizedMember.tiktokUrl,
      };
      // email dùng để nối thẻ với tài khoản (ảnh + tên người dùng), chỉ ghi khi có và cột đã tồn tại.
      const withEmail = normalizedMember.email !== undefined ? { ...basePayload, email: String(normalizedMember.email || '').trim().toLowerCase() } : basePayload;
      // Ban phụ: ghi khi cột đã có (dot-10.sql). Chưa có thì tự lùi về cách ghi cũ, không báo lỗi.
      const secondaryDept = String(normalizedMember.secondaryDepartment || '').trim();
      let { error } = await supabase
        .from('org_members')
        .upsert({ ...withEmail, secondary_department: secondaryDept || null, is_public: normalizedMember.isPublic });
      if (error) ({ error } = await supabase.from('org_members').upsert({ ...withEmail, is_public: normalizedMember.isPublic }));
      if (error) ({ error } = await supabase.from('org_members').upsert({ ...basePayload, is_public: normalizedMember.isPublic }));
      if (error) ({ error } = await supabase.from('org_members').upsert(basePayload));
      if (error) throw error;
      loadLinkedMembers(true);
    }
  };

  const applyDeleteMember = async (id) => {
    if (isSupabaseConfigured && supabase) {
      await deleteConfirmed(supabase, 'org_members', id);
    }
    setOrgMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveMember = (savedMember) =>
    runEdit('member', {
      target: savedMember.id,
      summary: tr(`Thẻ nhân sự: ${savedMember.fullName}`, `Member card: ${savedMember.fullName}`, `成员资料：${savedMember.fullName}`),
      // Mã số học sinh là dữ liệu riêng tư, không đưa vào đề xuất.
      payload: { member: { ...savedMember, studentId: '' } },
      apply: () => applySaveMember(savedMember),
    });

  const handleDeleteMember = (id) => {
    const mem = orgMembers.find((m) => m.id === id);
    return runDelete('member_delete', {
      message: tr('Bạn có chắc muốn xóa thành viên này khỏi danh sách tổ chức không?', 'Are you sure you want to remove this member from the organisation list?', '确定要从组织名单中移除该成员吗？'),
      target: id,
      summary: tr(`Xóa thẻ nhân sự: ${mem?.fullName || id}`, `Remove member card: ${mem?.fullName || id}`, `删除成员资料：${mem?.fullName || id}`),
      apply: () => applyDeleteMember(id),
    });
  };

  /* ------------------------------------------------ Thời khóa biểu */
  const applySaveScheduleItem = async (savedItem) => {
    setScheduleItems((prev) => {
      const exists = prev.some((s) => s.id === savedItem.id);
      if (exists) {
        return sortScheduleItems(prev.map((s) => (s.id === savedItem.id ? savedItem : s)));
      }
      return sortScheduleItems([...prev, savedItem]);
    });
    if (isSupabaseConfigured && supabase) {
      const base = {
        id: savedItem.id,
        title: savedItem.title,
        date: savedItem.date,
        start_time: savedItem.startTime,
        end_time: savedItem.endTime,
        location: savedItem.location,
        department: savedItem.department,
        status: savedItem.status,
        description: savedItem.description,
      };
      await dbOk(supabase.from('club_schedule').upsert(base));
      // Địa chỉ cụ thể của hoạt động được giữ trong cấu hình công khai (không cần thêm cột mới vào bảng).
      if (savedItem.address !== undefined) {
        const nextConfig = {
          ...clubConfig,
          scheduleAddressById: { ...(clubConfig.scheduleAddressById || {}), [savedItem.id]: savedItem.address || '' },
        };
        setClubConfig(nextConfig);
        await dbOk(
          supabase.from('club_settings').upsert({ id: 'default', config: extractPublicClubConfig(nextConfig), updated_at: new Date().toISOString() })
        );
      }
    }
  };

  const applyDeleteScheduleItem = async (id) => {
    if (isSupabaseConfigured && supabase) {
      await deleteConfirmed(supabase, 'club_schedule', id);
    }
    setScheduleItems((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveScheduleItem = (savedItem) => {
    const isNew = !scheduleItems.some((s) => s.id === savedItem.id);
    return runEdit('schedule', {
      // Thành viên thường chỉ được đề xuất hoạt động MỚI (mã bắt đầu bằng "new-").
      target: isNew ? `new-${savedItem.id}` : savedItem.id,
      summary: isNew
        ? tr(`Đề xuất hoạt động mới: ${savedItem.title}`, `New activity proposal: ${savedItem.title}`, `新活动提案：${savedItem.title}`)
        : tr(`Sửa hoạt động: ${savedItem.title}`, `Edit activity: ${savedItem.title}`, `修改活动：${savedItem.title}`),
      payload: { item: savedItem },
      apply: () => applySaveScheduleItem(savedItem),
    });
  };

  const handleDeleteScheduleItem = (id) => {
    const item = scheduleItems.find((s) => s.id === id);
    return runDelete('schedule_delete', {
      message: tr('Bạn có chắc muốn xóa hoạt động này khỏi thời khóa biểu CLB không?', 'Are you sure you want to remove this activity from the club schedule?', '确定要从社团日程中删除这个活动吗？'),
      target: id,
      summary: tr(`Xóa hoạt động: ${item?.title || id}`, `Remove activity: ${item?.title || id}`, `删除活动：${item?.title || id}`),
      apply: () => applyDeleteScheduleItem(id),
    });
  };

  /* ------------------------------------------------ Hộp thư đề xuất */
  const refreshProposalFeed = useCallback(async () => {
    if (!currentUser?.id || tier === TIER.GUEST || tier === TIER.USER) {
      setProposalFeed([]);
      return;
    }
    try {
      setProposalFeed(await fetchProposals({ limit: 60 }));
    } catch {
      // thông báo đề xuất là phần phụ, lỗi mạng thì bỏ qua
    }
  }, [currentUser?.id, tier]);

  useEffect(() => {
    refreshProposalFeed();
  }, [refreshProposalFeed, mfaTick]);

  useEffect(() => {
    const onChanged = () => refreshProposalFeed();
    window.addEventListener(PROPOSALS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(PROPOSALS_CHANGED_EVENT, onChanged);
  }, [refreshProposalFeed]);

  const applyProposal = async (p) => {
    const pl = p.payload || {};
    switch (p.kind) {
      case 'campaign':
        return applySaveCampaign(pl.campaign);
      case 'campaign_delete':
        return applyDeleteCampaign(pl.id || p.target_id);
      case 'campaign_photo':
        return applyCampaignPhoto(pl);
      case 'schedule':
        return applySaveScheduleItem(pl.item);
      case 'schedule_delete':
        return applyDeleteScheduleItem(pl.id || p.target_id);
      case 'hub':
        return applySaveCharityLocation(pl.location);
      case 'hub_delete':
        return applyDeleteCharityLocation(pl.id || p.target_id);
      case 'member': {
        // Giữ lại mã số học sinh đang có (đề xuất không mang theo dữ liệu riêng tư).
        const current = orgMembers.find((m) => m.id === pl.member?.id);
        return applySaveMember({ ...pl.member, studentId: current?.studentId || '' });
      }
      case 'member_delete':
        return applyDeleteMember(pl.id || p.target_id);
      case 'site_content': {
        const key = String(pl.key || p.target_id || '').trim();
        if (!key || pl.value === undefined) throw new Error('invalid_site_content');
        const sec = getSection(key);
        const res = await getContentAdmin(tr).publish(key, pl.value, sec?.base);
        if (!res?.ok) {
          const err = new Error(res?.reason || 'publish_failed');
          if (res?.message) err.userMessage = res.message;
          throw err;
        }
        return;
      }
      default:
        throw new Error('unknown_proposal');
    }
  };

  const handleApproveProposal = async (p, note = '') => {
    try {
      await applyProposal(p);
      await reviewProposal(p.id, 'approved', note);
      refreshProposalFeed();
      return true;
    } catch (err) {
      await failNotice(err, 'proposal');
      return false;
    }
  };

  const handleRejectProposal = async (p, note = '') => {
    try {
      await reviewProposal(p.id, 'rejected', note);
      refreshProposalFeed();
      return true;
    } catch (err) {
      await failNotice(err, 'proposal');
      return false;
    }
  };

  /* ------------------------------------------------ Điều hướng từ ô tìm kiếm / liên kết chéo */
  const openDonate = (camp, companion = null) =>
    setDonateState({ open: true, campaign: camp, companion: companion?.code ? companion : null });
  const openAuth = (mode, redirect) => setAuthModal({ open: true, mode, redirectToCreate: redirect });

  // Dữ liệu nền cho ô tìm kiếm (câu hỏi thường gặp, trang Giới thiệu, bài đăng, CLB, hành trình được nạp thêm trong SearchPaletteHost).
  const searchBase = useMemo(
    () =>
      searchState.open
        ? { navGroups, legalLinks, campaigns, scheduleItems: scheduleWithAddress, members: visiblePublicMembers, transactions }
        : null,
    [searchState.open, navGroups, legalLinks, campaigns, scheduleWithAddress, visiblePublicMembers, transactions]
  );

  const runAction = (name) => {
    if (name === 'donate') openDonate(null);
    else if (name === 'chat') setChatOpen(true);
  };

  const handleSearchSelect = (action) => {
    if (!action) return;
    if (action.kind === 'page') navigateToPage(action.page, action.subTab || null);
    else if (action.kind === 'action') runAction(action.name);
    else if (action.kind === 'legal') setLegalTab(action.tab);
    else if (action.kind === 'campaign') {
      const camp = campaigns.find((c) => c.id === action.id);
      if (camp) handleOpenCampaignDetail(camp);
    } else if (action.kind === 'schedule') {
      setFocusTarget({ kind: 'schedule', id: action.id });
      openScheduleTab();
    } else if (action.kind === 'member') {
      setFocusTarget({ kind: 'member', id: action.id });
      navigateToPage('about');
    } else if (action.kind === 'faq') {
      navigateToPage('faq');
      jumpToAnchor(`faq-${action.id}`);
    } else if (action.kind === 'anchor') {
      navigateToPage(action.page);
      jumpToAnchor(action.anchor);
    } else if (action.kind === 'post') {
      navigateToPage('social');
      jumpToAnchor(`bai-${action.id}`);
    } else if (action.kind === 'orgs') {
      navigateToPage('orgs');
    }
  };

  // Liên kết chéo: từ thẻ chiến dịch / lịch sang bản đồ và ngược lại.
  const openMapAt = (target) => {
    setFocusTarget(target ? { kind: 'map', ...target } : null);
    navigateToPage('map');
  };
  const openScheduleAt = (id) => {
    setFocusTarget(id ? { kind: 'schedule', id } : null);
    openScheduleTab();
  };

  // Rời danh sách chiến dịch thì bỏ lĩnh vực đã chọn ở trang chủ, lần mở sau hiện đủ.
  useEffect(() => {
    if (activePage !== 'campaigns') setCausePick('all');
  }, [activePage]);

  // Trang Đồng hành gây quỹ, chọn sẵn chiến dịch đang xem (?cd=<mã>).
  const openCompanion = (camp) => {
    navigateToPage('companion');
    if (camp) window.history.replaceState(null, '', `/dong-hanh?cd=${encodeURIComponent(toCampaignSlug(camp))}`);
  };

  const pendingProposals = proposalFeed.filter((p) => p.status === 'pending');

  // Trình chiếu sự kiện: toàn màn hình, không thanh menu, không khung chat.
  if (activePage === 'slideshow') {
    return (
      <Suspense fallback={<PageSectionSkeleton />}>
        <SlideshowPage campaigns={campaigns} clubConfig={displayClubConfig} onExit={() => navigateToPage('home')} />
      </Suspense>
    );
  }

  return (
    <EditAccessProvider tier={tier} accessInfo={accessInfo}>
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar
        clubConfig={displayClubConfig}
        currentUser={viewer}
        accessInfo={accessInfo}
        tier={tier}
        activePage={activePage}
        campaigns={campaigns}
        tasks={internalTasks}
        announcements={internalAnnouncements}
        proposalFeed={proposalFeed}
        onNavigatePage={navigateToPage}
        onOpenSidePanel={() => setSidePanelOpen(true)}
        onOpenDonate={openDonate}
        onOpenAuth={openAuth}
        onOpenSearch={() => setSearchState({ open: true, q: '' })}
        onOpenChat={() => setChatOpen(true)}
        onOpenProposals={() => setProposalsOpen(true)}
        onRefreshNotifications={refreshProposalFeed}
        onLogout={handleLogout}
      />

      <SidePanel
        clubConfig={displayClubConfig}
        isOpen={sidePanelOpen}
        onClose={() => setSidePanelOpen(false)}
        currentUser={viewer}
        accessInfo={accessInfo}
        tier={tier}
        pendingProposals={pendingProposals.length}
        onNavigatePage={navigateToPage}
        onOpenSchedule={openScheduleTab}
        onOpenClubSettings={() => guardEdit('settings', () => setSettingsModalOpen(true))}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
        onOpenCreateCampaign={() => guardEdit('campaign', () => setEditorModal({ open: true, campaign: null }))}
        onOpenDonate={openDonate}
        onOpenChat={() => setChatOpen(true)}
        onOpenSearch={(q) => setSearchState({ open: true, q: q || '' })}
        onOpenLegal={setLegalTab}
        legalOpen={Boolean(legalTab)}
        onOpenProposals={() => setProposalsOpen(true)}
      />

      <SiteBanner />

      {showMaintenance && (
        <div className="flex-1">
          <MaintenanceScreen />
        </div>
      )}

      {/* Đang bảo trì: nội dung vẫn nạp nhưng bị ẩn với người ngoài; Ban Điều hành / Ban Dev vẫn thấy bình thường. */}
      <main className={showMaintenance ? 'hidden' : 'flex-1'}>
        {activePage !== 'home' && activePage !== 'about' && activePage !== 'notfound' && (
          <div className="border-b border-slate-200/80 bg-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
              <button
                onClick={() => navigateToPage('home')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Quay lại Tổng quan</span>
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Tổng quan</span>
                <span>/</span>
                <span className="font-bold text-brand">
                  {activePage === 'campaigns' && campaignSubTab === 'schedule'
                    ? 'Thời khóa biểu câu lạc bộ'
                    : NEW_PAGE_TITLES[activePage]
                      ? tr(...NEW_PAGE_TITLES[activePage])
                      : PAGE_TITLES[activePage]}
                </span>
              </div>
            </div>
          </div>
        )}

        {activePage === 'notfound' && <NotFoundPage onNavigatePage={navigateToPage} onOpenSearch={() => setSearchState({ open: true, q: '' })} />}

        {activePage === 'home' && (
          <>
            <HeroSection
              clubConfig={displayClubConfig}
              stats={stats}
              campaignsCount={campaigns.length}
              transactionsCount={transactions.length}
              membersCount={visiblePublicMembers.length}
              campaigns={campaigns}
              onSelectCampaign={handleOpenCampaignDetail}
              onOpenDonate={openDonate}
              onNavigatePage={navigateToPage}
            />
            <UpcomingEvents
              scheduleItems={scheduleWithAddress}
              campaigns={campaigns}
              todayIso={todayVn}
              onOpenCampaign={handleOpenCampaignDetail}
              onOpenSchedule={openScheduleAt}
              onOpenMap={openMapAt}
            />
            <Suspense fallback={null}>
              <CauseShortcuts
                campaigns={campaigns}
                onPick={(id) => {
                  setCausePick(id);
                  navigateToPage('campaigns', 'list');
                }}
              />
              <RecentDonations transactions={transactions} todayIso={todayVn} onNavigatePage={navigateToPage} />
            </Suspense>
            <Suspense fallback={<PageSectionSkeleton />}>
              <CharityMapSection
                featuredHome
                clubConfig={displayClubConfig}
                campaigns={campaigns}
                scheduleItems={scheduleWithAddress}
                editMode={editMode('hub')}
                onSelectCampaign={handleOpenCampaignDetail}
                onOpenSchedule={openScheduleAt}
                onOpenDonate={openDonate}
                onSaveLocation={handleSaveCharityLocation}
                onDeleteLocation={handleDeleteCharityLocation}
                onNavigateMapPage={() => navigateToPage('map')}
              />
            </Suspense>
            <Suspense fallback={<StripSkeleton />}>
              <TrustedOrgsStrip onNavigatePage={navigateToPage} campaigns={campaigns} />
            </Suspense>
          </>
        )}

        {activePage === 'campaigns' && (
          <div className="bg-slate-50/40">
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={
                campaignSubTab === 'schedule'
                  ? 'Thời khóa biểu câu lạc bộ'
                  : 'Chiến dịch gây quỹ'
              }
              sectionSubtitle="Theo dõi các dự án thiện nguyện, kế hoạch hoạt động và tiến độ thực hiện của IGNISIA PTNK"
            />
            <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
              <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCampaignSubTab('list');
                    if (window.location.pathname !== '/chien-dich') {
                      window.history.pushState(null, '', '/chien-dich');
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    campaignSubTab === 'list'
                      ? 'bg-orange-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4" />
                  <span>Chiến dịch gây quỹ ({campaigns.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCampaignSubTab('schedule');
                    if (window.location.pathname !== '/thoi-khoa-bieu') {
                      window.history.pushState(null, '', '/thoi-khoa-bieu');
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    campaignSubTab === 'schedule'
                      ? 'bg-orange-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
                  }`}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Thời khóa biểu câu lạc bộ ({scheduleItems.length})</span>
                </button>
              </div>
            </div>
            {campaignSubTab === 'schedule' ? (
              <Suspense fallback={<PageSectionSkeleton />}>
                <ClubScheduleSection
                  scheduleItems={scheduleWithAddress}
                  editMode={editMode('schedule')}
                  focusId={focusTarget?.kind === 'schedule' ? focusTarget.id : null}
                  onFocusDone={() => setFocusTarget(null)}
                  onSaveItem={handleSaveScheduleItem}
                  onDeleteItem={handleDeleteScheduleItem}
                  onOpenMap={openMapAt}
                />
                <EventListPanel
                  scheduleItems={scheduleWithAddress}
                  campaigns={campaigns}
                  todayIso={todayVn}
                  onOpenCampaign={handleOpenCampaignDetail}
                  onOpenSchedule={openScheduleAt}
                  currentUser={viewer}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<PageSectionSkeleton />}>
                <CampaignSection
                  clubConfig={displayClubConfig}
                  campaigns={campaigns}
                  transactions={transactions}
                  editMode={editMode('campaign')}
                  initialCause={causePick}
                  onOpenDonate={openDonate}
                  onSelectCampaign={handleOpenCampaignDetail}
                  onOpenLogin={(redirect) => openAuth('login', redirect)}
                  onOpenCreate={() => guardEdit('campaign', () => setEditorModal({ open: true, campaign: null }))}
                  onEditCampaign={(camp) => guardEdit('campaign', () => setEditorModal({ open: true, campaign: camp }))}
                  onDeleteCampaign={handleDeleteCampaign}
                  onOpenMap={openMapAt}
                />
              </Suspense>
            )}
          </div>
        )}

        {activePage === 'map' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel="Bản đồ thiện nguyện"
              sectionSubtitle="Vị trí các chiến dịch, mái ấm và điểm tiếp nhận quyên góp của IGNISIA PTNK trên bản đồ"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <CharityMapSection
                clubConfig={displayClubConfig}
                campaigns={campaigns}
                scheduleItems={scheduleWithAddress}
                editMode={editMode('hub')}
                focus={focusTarget?.kind === 'map' ? focusTarget : null}
                onFocusDone={() => setFocusTarget(null)}
                onSelectCampaign={handleOpenCampaignDetail}
                onOpenSchedule={openScheduleAt}
                onOpenDonate={openDonate}
                onSaveLocation={handleSaveCharityLocation}
                onDeleteLocation={handleDeleteCharityLocation}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'statement' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel="Sao kê thu chi"
              sectionSubtitle="Mọi khoản thu, chi và chứng từ giải ngân, cập nhật từ Google Sheets mỗi 15 phút"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <StatementSection
                transactions={transactions}
                isLive={isLive}
                loading={loading}
                lastUpdated={lastUpdated}
                externalSearch={externalSearch}
                onRefresh={fetchStatement}
                campaigns={campaigns}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'social' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel="Bảng tin và hoạt động"
              sectionSubtitle="Ảnh, bài viết fanpage và video từ các chuyến đi thiện nguyện của IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <SocialFeedSection
                clubConfig={displayClubConfig}
                activeTab={socialTab}
                onChangeTab={setSocialTab}
                isAdmin={isAdmin}
                tier={tier}
                socialEmbeds={clubConfig.socialEmbeds || []}
                onAddSocialEmbed={handleAddSocialEmbed}
                onDeleteSocialEmbed={handleDeleteSocialEmbed}
              />
              <FeedHighlights
                campaigns={campaigns}
                scheduleItems={scheduleWithAddress}
                todayIso={todayVn}
                onOpenCampaign={handleOpenCampaignDetail}
                onOpenSchedule={openScheduleAt}
                onNavigatePage={navigateToPage}
                onSeeEvents={() => navigateToPage('campaigns', 'schedule')}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'about' && (
          <Suspense fallback={<PageSectionSkeleton />}>
            <AboutOrgPage
              clubConfig={displayClubConfig}
              members={visiblePublicMembers}
              campaigns={campaigns}
              stats={stats}
              onSelectCampaign={handleOpenCampaignDetail}
              memberEditMode={editMode('member')}
              settingsEditMode={editMode('settings')}
              isClubMember={accessInfo.isClubMember}
              focusMemberId={focusTarget?.kind === 'member' ? focusTarget.id : null}
              onFocusDone={() => setFocusTarget(null)}
              onBackHome={() => navigateToPage('home')}
              onOpenDonate={openDonate}
              onOpenClubSettings={() => guardEdit('settings', () => setSettingsModalOpen(true))}
              onAddMember={() => guardEdit('member', () => setMemberEditorModal({ open: true, member: null }))}
              onEditMember={(member) => guardEdit('member', () => setMemberEditorModal({ open: true, member }))}
              onDeleteMember={handleDeleteMember}
              onNavigatePage={navigateToPage}
            />
          </Suspense>
        )}

        {activePage === 'intro' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel="Giới thiệu câu lạc bộ"
              sectionSubtitle="Câu chuyện, sứ mệnh và những con người của IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <IntroPage
                clubConfig={displayClubConfig}
                onNavigatePage={navigateToPage}
                onOpenDonate={openDonate}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'faq' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Hỏi đáp', 'FAQ', '常见问题')}
              sectionSubtitle={tr('Giải đáp nhanh về ủng hộ, minh bạch, chiến dịch và cách dùng web', 'Quick answers about giving, transparency, campaigns and using the site', '关于捐赠、透明公开、项目与网站使用的快速解答')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <FaqPage isMember={canSeeInternal} onOpenChat={() => setChatOpen(true)} />
            </Suspense>
          </div>
        )}

        {activePage === 'sponsor' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Dành cho nhà tài trợ', 'For sponsors', '赞助合作')}
              sectionSubtitle={tr('Các cách đồng hành cùng IGNISIA PTNK, mọi khoản đều công khai', 'Ways to partner with IGNISIA PTNK, every contribution is public', '与 IGNISIA PTNK 合作的方式，所有款项公开透明')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <SponsorPage clubConfig={displayClubConfig} campaigns={campaigns} onNavigatePage={navigateToPage} onOpenDonate={openDonate} />
            </Suspense>
          </div>
        )}

        {activePage === 'companion' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Đồng hành gây quỹ', 'Fundraise with us', '同行筹款')}
              sectionSubtitle={tr('Kêu gọi bạn bè cùng góp cho chiến dịch bạn quan tâm', 'Rally friends around a campaign you care about', '号召朋友支持你关心的项目')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <CompanionPage
                campaigns={campaigns}
                currentUser={viewer}
                onOpenLogin={() => openAuth('login', false)}
                onOpenDonate={openDonate}
                onNavigatePage={navigateToPage}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'sponsorprofile' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Đơn vị đồng hành', 'Partner', '合作伙伴')}
              sectionSubtitle={tr('Những hoạt động đã đồng hành cùng IGNISIA PTNK', 'Activities supported together with IGNISIA PTNK', '与 IGNISIA PTNK 同行的活动')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <SponsorProfilePage campaigns={campaigns} onNavigatePage={navigateToPage} />
            </Suspense>
          </div>
        )}

        {activePage === 'orgs' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Tổ chức tin tưởng', 'Organisations that trust us', '信任我们的组织')}
              sectionSubtitle={tr('Các CLB cùng trường PTNK', 'Fellow clubs at PTNK', '同在 PTNK 的社团')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <TrustedOrgsPage campaigns={campaigns} />
            </Suspense>
          </div>
        )}

        {activePage === 'charity' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Tài khoản thiện nguyện', 'Charity account', '公益账户')}
              sectionSubtitle={tr('Tài khoản quỹ công khai, số liệu tổng và cách tự kiểm chứng', 'The public fund account, totals and how to verify them', '公开的基金账户、总览数据与核对方法')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <CharityAccountPage clubConfig={displayClubConfig} transactions={transactions} onOpenDonate={openDonate} onNavigatePage={navigateToPage} />
            </Suspense>
          </div>
        )}

        {activePage === 'manage' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel={tr('Quản lý nội dung', 'Content management', '内容管理')}
              sectionSubtitle={tr('Dành cho Ban Điều hành và Ban Dev', 'For the Executive Board and Dev department', '仅限执行委员会与技术组')}
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <ContentManagerPage campaigns={campaigns} isDev={Boolean(editScope?.dev)} />
            </Suspense>
          </div>
        )}

        {activePage === 'leaderboard' && (
          <div>
            <SubPageClubHeader
              clubConfig={displayClubConfig}
              sectionLabel="Bảng xếp hạng"
              sectionSubtitle="Điểm đóng góp của các chiến sĩ IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <LeaderboardPage
                currentUser={viewer}
                isAdmin={isAdmin}
                onNavigatePage={navigateToPage}
              />
            </Suspense>
          </div>
        )}

        {['profile', 'profileedit', 'account', 'mysupport'].includes(activePage) && (
          <Suspense fallback={<PageSectionSkeleton />}>
            <ProfilePage
              view={activePage}
              currentUser={viewer}
              clubConfig={displayClubConfig}
              transactions={transactions}
              campaigns={campaigns}
              onNavigatePage={navigateToPage}
              onOpenDonate={openDonate}
            />
          </Suspense>
        )}

        {activePage === 'internal' && accessInfo.isClubMember && (
          <Suspense fallback={<PageSectionSkeleton />}>
            <InternalWorkspaceSection
              clubConfig={displayClubConfig}
              currentUser={viewer}
              accessInfo={accessInfo}
              tier={tier}
              orgMembers={membersLinked}
              tasks={internalTasks}
              announcements={internalAnnouncements}
              backendMode={internalMode}
              activeSubTab={internalSubTab}
              onChangeSubTab={setInternalSubTab}
              onSaveTask={handleSaveInternalTask}
              onDeleteTask={handleDeleteInternalTask}
              onTaskProgress={handleTaskProgress}
              onSaveAnnouncement={handleSaveInternalAnnouncement}
              onUpdateAnnouncement={handleUpdateInternalAnnouncement}
              onDeleteAnnouncement={handleDeleteInternalAnnouncement}
              onUpdateMemberAccessList={handleUpdateMemberAccessList}
              onReload={reloadInternal}
              onNavigatePage={navigateToPage}
            />
          </Suspense>
        )}
      </main>

      <Footer clubConfig={displayClubConfig} onNavigatePage={navigateToPage} onOpenLegal={setLegalTab} onOpenDonate={openDonate} />

      <Suspense fallback={null}>
        {selectedCampaignDetail && (
          <CampaignDetailModal
            key={selectedCampaignDetail.id}
            campaign={selectedCampaignDetail}
            clubConfig={displayClubConfig}
            transactions={transactions}
            campaigns={campaigns}
            currentUser={viewer}
            tier={tier}
            onClose={handleCloseCampaignDetail}
            onOpenDonate={openDonate}
            onOpenMap={openMapAt}
            onOpenLogin={(mode) => openAuth(mode || 'login', false)}
            onSubmitPhoto={handleSubmitCampaignPhoto}
            onSelectCampaign={handleOpenCampaignDetail}
            onSeeAllCampaigns={() => navigateToPage('campaigns')}
            onOpenCompanion={openCompanion}
          />
        )}
        {donateState.open && (
          <DonateModal
            clubConfig={displayClubConfig}
            currentUser={viewer}
            isOpen={donateState.open}
            campaign={donateState.campaign}
            companion={donateState.companion}
            onClose={() => setDonateState({ open: false, campaign: null })}
          />
        )}
        {authModal.open && (
          <AuthModal
            isOpen={authModal.open}
            initialMode={authModal.mode}
            redirectToCreate={authModal.redirectToCreate}
            onClose={() => setAuthModal({ open: false, mode: 'login', redirectToCreate: false })}
            onAuthSuccess={handleAuthSuccess}
          />
        )}
        {currentUser && <MfaGate user={currentUser} suppress={authModal.open} onSignOut={handleLogout} />}
        {currentUser && oauthWelcomeUser && (
          <WelcomeOverlay user={oauthWelcomeUser} onClose={() => setOauthWelcomeUser(null)} />
        )}
        {editorModal.open && (
          <CampaignEditorModal
            isOpen={editorModal.open}
            initialCampaign={editorModal.campaign}
            proposeMode={editMode('campaign') === 'propose'}
            onClose={() => setEditorModal({ open: false, campaign: null })}
            onSave={handleSaveCampaign}
          />
        )}
        {memberEditorModal.open && (
          <MemberEditorModal
            isOpen={memberEditorModal.open}
            initialMember={memberEditorModal.member}
            canEditEmail={tier === TIER.ADMIN}
            proposeMode={editMode('member') === 'propose'}
            onClose={() => setMemberEditorModal({ open: false, member: null })}
            onSave={handleSaveMember}
          />
        )}
        {settingsModalOpen && tier === TIER.ADMIN && (
          <ClubSettingsModal
            isOpen={settingsModalOpen}
            initialConfig={clubConfig}
            leadsNeedingAdmin={leadsNeedingAdmin}
            fundLocked={fundEditor === false}
            onClose={() => setSettingsModalOpen(false)}
            onSave={handleSaveClubConfig}
            onReset={handleResetClubConfig}
          />
        )}
        {proposalsOpen && (
          <ProposalsInbox
            tier={tier}
            items={proposalFeed}
            onClose={() => setProposalsOpen(false)}
            onRefresh={refreshProposalFeed}
            onApprove={handleApproveProposal}
            onReject={handleRejectProposal}
            currentUserId={currentUser?.id}
          />
        )}
        {legalTab && (
          <PolicyDialog
            activeTab={legalTab}
            onTabChange={setLegalTab}
            onClose={() => setLegalTab(null)}
            clubConfig={displayClubConfig}
          />
        )}
        <SearchPalette
          open={searchState.open}
          initialQuery={searchState.q}
          base={searchBase}
          isMember={canSeeInternal}
          onClose={() => setSearchState((prev) => ({ ...prev, open: false }))}
          onSelect={handleSearchSelect}
          onSearchStatement={(q) => {
            setExternalSearch(q);
            navigateToPage('statement');
          }}
        />
        <IgnisiaChatbot
          isOpen={chatOpen}
          onToggle={setChatOpen}
          campaigns={campaigns}
          clubConfig={displayClubConfig}
          stats={stats}
          scheduleItems={scheduleWithAddress}
          orgMembers={visiblePublicMembers}
        />
      </Suspense>
      <DialogHost />
      <ReauthHost />
      <ContentEditorHost />
    </div>
    </EditAccessProvider>
  );
}