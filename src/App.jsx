import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, HeartHandshake } from 'lucide-react';
import Navbar from './components/Navbar';
import SidePanel from './components/SidePanel';
import HeroSection from './components/HeroSection';
import CharityMapSection from './components/CharityMapSection';
import SubPageClubHeader from './components/SubPageClubHeader';
import CampaignSection from './components/CampaignSection';
import ClubScheduleSection from './components/ClubScheduleSection';
import Footer from './components/Footer';
import { CLUB_CONFIG } from './data/clubConfig';
import { MOCK_TRANSACTIONS } from './data/mockTransactions';
import { formatVnTime, getCampaignDaysLeft, useVnToday } from './lib/time';
import { translateNow } from './lib/i18n';
import { sortCampaignsByTime, sortScheduleItems } from './lib/sortByTime';
import { OPEN_AUTH_EVENT, applySupportCount, setEngagementUser } from './lib/engagement';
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
const CampaignEditorModal = lazy(() => import('./components/CampaignEditorModal'));
const MemberEditorModal = lazy(() => import('./components/MemberEditorModal'));
const ClubSettingsModal = lazy(() => import('./components/ClubSettingsModal'));
const IgnisiaChatbot = lazy(() => import('./components/IgnisiaChatbot'));

const CLUB_CONFIG_STORAGE_KEY = 'ignisia_ptnk_club_config_v1';
const CAMPAIGNS_STORAGE_KEY = 'ignisia_ptnk_campaigns_v1';
const ORG_MEMBERS_STORAGE_KEY = 'ignisia_ptnk_org_members_v2';
const CLUB_SCHEDULE_STORAGE_KEY = 'ignisia_ptnk_club_schedule_v2';
const INTERNAL_TASKS_STORAGE_KEY = 'ignisia_ptnk_internal_tasks_v1';
const INTERNAL_ANNS_STORAGE_KEY = 'ignisia_ptnk_internal_anns_v1';
const USER_SESSION_KEY = 'ignisia_ptnk_current_user_v1';

const SITE_ORIGIN = 'https://ignisia-ptnk-web.vercel.app';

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
  profile: 'Trang cá nhân',
  profileedit: 'Chỉnh sửa thông tin cá nhân',
  account: 'Cài đặt tài khoản',
  mysupport: 'Ủng hộ của tôi',
  leaderboard: 'Bảng xếp hạng',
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
      'Bản đồ Google Maps các điểm tiếp nhận quyên góp và nơi triển khai chiến dịch của IGNISIA PTNK.',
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
      'Câu chuyện từ Benignity đến Ignisia, sứ mệnh và các ban của câu lạc bộ thiện nguyện IGNISIA PTNK.',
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
};

function toCampaignSlug(camp) {
  return String(camp?.code || camp?.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
}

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
  if (normalizedPath.startsWith('/u/')) {
    return { page: 'profile', subTab: 'view', campaignSlug: null };
  }
  const matched = PATH_TO_ROUTE[normalizedPath] || PATH_TO_ROUTE['/'];
  return { ...matched, campaignSlug: null };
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

  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');

  const initialRoute = useMemo(() => parseLocationRoute(), []);
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [campaignSubTab, setCampaignSubTab] = useState(initialRoute.subTab);
  const [pendingCampaignSlug, setPendingCampaignSlug] = useState(initialRoute.campaignSlug);
  const [internalSubTab, setInternalSubTab] = useState('all');
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [socialTab, setSocialTab] = useState('fb_posts');
  const [externalSearch, setExternalSearch] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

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
  const [mfaTick, setMfaTick] = useState(0); // tăng lên khi vừa nhập mã TOTP xong, để tải lại dữ liệu quản trị
  const [editorModal, setEditorModal] = useState({ open: false, campaign: null });
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [memberEditorModal, setMemberEditorModal] = useState({ open: false, member: null });
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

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

  const [donateState, setDonateState] = useState({ open: false, campaign: null });

  // Ngày hiện tại theo giờ Việt Nam. Đổi khi qua nửa đêm để số ngày còn lại được tính lại.
  const todayVn = useVnToday();

  const campaigns = useMemo(() => {
    const detailsMap = clubConfig.campaignDetailsById || {};
    const withDetails = rawCampaigns.map((camp) => {
      const merged = { ...(detailsMap[camp.id] || {}), ...camp };
      // Có ngày kết thúc thì tính số ngày còn lại theo giờ Việt Nam, không có thì giữ daysLeft đã lưu.
      const counted = applySupportCount(merged, transactions);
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

  const visiblePublicMembers = useMemo(() => {
    if (accessInfo.isClubMember) return orgMembers;
    return orgMembers
      .filter((m) => m.isPublic !== false)
      .map((m) => ({ ...m, studentId: '' }));
  }, [orgMembers, accessInfo.isClubMember]);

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
    }
    setPendingCampaignSlug(null);
  }, [pendingCampaignSlug, campaigns]);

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
    if (activePage === 'internal' && !accessInfo.isClubMember) {
      setActivePage('home');
      window.history.replaceState(null, '', '/');
    }
  }, [activePage, accessInfo.isClubMember]);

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

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser?.email) return;
    Promise.all([
      supabase
        .from('club_access_config')
        .select('admin_emails, member_access_list')
        .eq('id', 'default')
        .maybeSingle(),
      supabase
        .from('club_internal_data')
        .select('internal_tasks, internal_announcements')
        .eq('id', 'default')
        .maybeSingle(),
    ]).then(([accessRes, internalRes]) => {
      if (!accessRes.error && accessRes.data) {
        const nextAdmins = Array.isArray(accessRes.data.admin_emails)
          ? accessRes.data.admin_emails
          : [];
        const nextMembers = Array.isArray(accessRes.data.member_access_list)
          ? accessRes.data.member_access_list
          : [];
        setClubConfig((prev) => ({
          ...prev,
          adminEmails: nextAdmins,
          memberAccessList: nextMembers,
        }));
        setCurrentUser((prev) =>
          prev ? { ...prev, isAdmin: checkIsAdminEmail(prev.email, nextAdmins) } : prev
        );
      }
      if (!internalRes.error && internalRes.data) {
        if (Array.isArray(internalRes.data.internal_tasks)) {
          setInternalTasks(internalRes.data.internal_tasks);
        }
        if (Array.isArray(internalRes.data.internal_announcements)) {
          setInternalAnnouncements(internalRes.data.internal_announcements);
        }
      }
    });
  }, [currentUser?.email, mfaTick]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('campaigns')
      .select(
        'id, title, code, category, location, goal, raised, supporters, days_left, image, summary, created_at'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) {
          setRawCampaigns(
            data.map((row) => ({
              id: row.id,
              title: row.title,
              code: row.code,
              category: row.category,
              location: row.location,
              goal: Number(row.goal) || 0,
              raised: Number(row.raised) || 0,
              supporters: Number(row.supporters) || 0,
              daysLeft: Number.isFinite(Number(row.days_left)) ? Number(row.days_left) : 15,
              image: row.image,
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
      let res = await supabase.from('org_members').select(`${publicCols}, is_public`);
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
        setOrgMembers(mapped);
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

  const handleSaveClubConfig = async (updatedConfig) => {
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
      await supabase.from('club_settings').upsert({
        id: 'default',
        config: publicOnly,
        updated_at: new Date().toISOString(),
      });
      if (Array.isArray(updatedConfig.adminEmails) || Array.isArray(updatedConfig.memberAccessList)) {
        await supabase.from('club_access_config').upsert({
          id: 'default',
          admin_emails: merged.adminEmails || [],
          member_access_list: merged.memberAccessList || [],
          updated_at: new Date().toISOString(),
        });
      }
    }
  };

  const handleSaveCharityLocation = async (savedLoc) => {
    const currentList = Array.isArray(clubConfig.charityLocations)
      ? clubConfig.charityLocations
      : [];
    const exists = currentList.some((item) => item.id === savedLoc.id);
    const nextList = exists
      ? currentList.map((item) => (item.id === savedLoc.id ? savedLoc : item))
      : [savedLoc, ...currentList];
    await handleSaveClubConfig({
      ...clubConfig,
      charityLocations: nextList,
    });
  };

  const handleDeleteCharityLocation = async (locId) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa điểm tiếp nhận này khỏi bản đồ không?'))) return;
    const currentList = Array.isArray(clubConfig.charityLocations)
      ? clubConfig.charityLocations
      : [];
    await handleSaveClubConfig({
      ...clubConfig,
      charityLocations: currentList.filter((item) => item.id !== locId),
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
      await supabase.from('club_settings').upsert({
        id: 'default',
        config: publicOnly,
        updated_at: new Date().toISOString(),
      });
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
      await supabase.from('club_access_config').upsert({
        id: 'default',
        admin_emails: clubConfig.adminEmails || [],
        member_access_list: updatedList,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleSaveInternalTask = async (savedTask) => {
    const nextTasks = internalTasks.some((t) => t.id === savedTask.id)
      ? internalTasks.map((t) => (t.id === savedTask.id ? savedTask : t))
      : [savedTask, ...internalTasks];
    setInternalTasks(nextTasks);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_internal_data').upsert({
        id: 'default',
        internal_tasks: nextTasks,
        internal_announcements: internalAnnouncements,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleDeleteInternalTask = async (taskId) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa đầu việc này không?'))) return;
    const nextTasks = internalTasks.filter((t) => t.id !== taskId);
    setInternalTasks(nextTasks);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_internal_data').upsert({
        id: 'default',
        internal_tasks: nextTasks,
        internal_announcements: internalAnnouncements,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleSaveInternalAnnouncement = async (savedAnn) => {
    const nextAnns = [savedAnn, ...internalAnnouncements];
    setInternalAnnouncements(nextAnns);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_internal_data').upsert({
        id: 'default',
        internal_tasks: internalTasks,
        internal_announcements: nextAnns,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleUpdateInternalAnnouncement = async (updatedAnn) => {
    const nextAnns = internalAnnouncements.map((a) =>
      a.id === updatedAnn.id ? updatedAnn : a
    );
    setInternalAnnouncements(nextAnns);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_internal_data').upsert({
        id: 'default',
        internal_tasks: internalTasks,
        internal_announcements: nextAnns,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleDeleteInternalAnnouncement = async (annId) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa thông báo này không?'))) return;
    const nextAnns = internalAnnouncements.filter((a) => a.id !== annId);
    setInternalAnnouncements(nextAnns);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_internal_data').upsert({
        id: 'default',
        internal_tasks: internalTasks,
        internal_announcements: nextAnns,
        updated_at: new Date().toISOString(),
      });
    }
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

  const handleSaveCampaign = async (savedItem) => {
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
    const nextDetailsMap = {
      ...(clubConfig.campaignDetailsById || {}),
      [savedItem.id]: {
        itemType: savedItem.itemType || 'project',
        endDate: savedItem.endDate || '',
        eventDate: savedItem.eventDate || '',
        registrationUrl: savedItem.registrationUrl || '',
        recipientOrg: savedItem.recipientOrg || '',
        storyTitle: savedItem.storyTitle || '',
        storyContent: savedItem.storyContent || '',
        contentBlocks: Array.isArray(savedItem.contentBlocks) ? savedItem.contentBlocks : [],
        activities: savedItem.activities || [],
        expenseBreakdown: savedItem.expenseBreakdown || [],
        postReport: savedItem.postReport || null,
      },
    };
    const nextConfig = {
      ...clubConfig,
      campaignDetailsById: nextDetailsMap,
    };
    setClubConfig(nextConfig);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('campaigns').upsert({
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
      });
      await supabase.from('club_settings').upsert({
        id: 'default',
        config: extractPublicClubConfig(nextConfig),
        updated_at: new Date().toISOString(),
      });
    }
  };

  const handleDeleteCampaign = async (id) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa chiến dịch này khỏi danh sách không?'))) return;
    setRawCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (selectedCampaignId === id) {
      handleCloseCampaignDetail();
    }
    if (isSupabaseConfigured && supabase) {
      await supabase.from('campaigns').delete().eq('id', id);
    }
  };

  const handleSaveMember = async (savedMember) => {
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
      const { error } = await supabase.from('org_members').upsert({
        ...basePayload,
        is_public: normalizedMember.isPublic,
      });
      if (error) {
        await supabase.from('org_members').upsert(basePayload);
      }
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa thành viên này khỏi danh sách tổ chức không?'))) return;
    setOrgMembers((prev) => prev.filter((m) => m.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('org_members').delete().eq('id', id);
    }
  };

  const handleSaveScheduleItem = async (savedItem) => {
    setScheduleItems((prev) => {
      const exists = prev.some((s) => s.id === savedItem.id);
      if (exists) {
        return sortScheduleItems(prev.map((s) => (s.id === savedItem.id ? savedItem : s)));
      }
      return sortScheduleItems([...prev, savedItem]);
    });
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_schedule').upsert({
        id: savedItem.id,
        title: savedItem.title,
        date: savedItem.date,
        start_time: savedItem.startTime,
        end_time: savedItem.endTime,
        location: savedItem.location,
        department: savedItem.department,
        status: savedItem.status,
        description: savedItem.description,
      });
    }
  };

  const handleDeleteScheduleItem = async (id) => {
    if (!window.confirm(translateNow('Bạn có chắc muốn xóa hoạt động này khỏi thời khóa biểu CLB không?'))) return;
    setScheduleItems((prev) => prev.filter((s) => s.id !== id));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('club_schedule').delete().eq('id', id);
    }
  };

  const isAdmin = Boolean(
    currentUser && checkIsAdminEmail(currentUser.email, clubConfig.adminEmails)
  );
  const canEditOrg = Boolean(isAdmin || accessInfo.isManager);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar
        clubConfig={clubConfig}
        currentUser={currentUser}
        accessInfo={accessInfo}
        activePage={activePage}
        campaigns={campaigns}
        tasks={internalTasks}
        announcements={internalAnnouncements}
        onNavigatePage={navigateToPage}
        onOpenSidePanel={() => setSidePanelOpen(true)}
        onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
        onOpenAuth={(mode, redirect) =>
          setAuthModal({ open: true, mode, redirectToCreate: redirect })
        }
        onLogout={handleLogout}
      />

      <SidePanel
        clubConfig={clubConfig}
        isOpen={sidePanelOpen}
        onClose={() => setSidePanelOpen(false)}
        currentUser={currentUser}
        accessInfo={accessInfo}
        onNavigatePage={navigateToPage}
        onOpenSchedule={openScheduleTab}
        onOpenClubSettings={() => setSettingsModalOpen(true)}
        onOpenAuth={(mode, redirect) =>
          setAuthModal({ open: true, mode, redirectToCreate: redirect })
        }
        onLogout={handleLogout}
        onOpenCreateCampaign={() => setEditorModal({ open: true, campaign: null })}
        onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
        onOpenChat={() => setChatOpen(true)}
        onSelectSocialTab={(tab) => setSocialTab(tab)}
        onGlobalSearch={(q) => setExternalSearch(q)}
      />

      <main className="flex-1">
        {activePage !== 'home' && activePage !== 'about' && (
          <div className="border-b border-slate-200/80 bg-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
              <button
                onClick={() => navigateToPage('home')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Quay lại Tổng quan</span>
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Tổng quan</span>
                <span>/</span>
                <span className="font-bold text-[#FF6B2C]">
                  {activePage === 'campaigns' && campaignSubTab === 'schedule'
                    ? 'Thời khóa biểu câu lạc bộ'
                    : PAGE_TITLES[activePage]}
                </span>
              </div>
            </div>
          </div>
        )}

        {activePage === 'home' && (
          <>
            <HeroSection
              clubConfig={clubConfig}
              stats={stats}
              campaignsCount={campaigns.length}
              transactionsCount={transactions.length}
              membersCount={visiblePublicMembers.length}
              campaigns={campaigns}
              onSelectCampaign={handleOpenCampaignDetail}
              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
              onOpenSidePanel={() => setSidePanelOpen(true)}
              onNavigatePage={navigateToPage}
            />
            <CharityMapSection
              featuredHome
              clubConfig={clubConfig}
              campaigns={campaigns}
              scheduleItems={scheduleItems}
              isAdmin={isAdmin}
              onSelectCampaign={handleOpenCampaignDetail}
              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
              onSaveLocation={handleSaveCharityLocation}
              onDeleteLocation={handleDeleteCharityLocation}
              onNavigateMapPage={() => navigateToPage('map')}
            />
          </>
        )}

        {activePage === 'campaigns' && (
          <div className="bg-slate-50/40">
            <SubPageClubHeader
              clubConfig={clubConfig}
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
                      ? 'bg-[#FF6B2C] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#FF6B2C]'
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
                      ? 'bg-[#FF6B2C] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#FF6B2C]'
                  }`}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Thời khóa biểu câu lạc bộ ({scheduleItems.length})</span>
                </button>
              </div>
            </div>
            {campaignSubTab === 'schedule' ? (
              <ClubScheduleSection
                scheduleItems={scheduleItems}
                isAdmin={isAdmin}
                onSaveItem={handleSaveScheduleItem}
                onDeleteItem={handleDeleteScheduleItem}
              />
            ) : (
              <CampaignSection
                clubConfig={clubConfig}
                campaigns={campaigns}
                isAdmin={isAdmin}
                onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
                onSelectCampaign={handleOpenCampaignDetail}
                onOpenLogin={(redirect) =>
                  setAuthModal({ open: true, mode: 'login', redirectToCreate: redirect })
                }
                onOpenCreate={() => setEditorModal({ open: true, campaign: null })}
                onEditCampaign={(camp) => setEditorModal({ open: true, campaign: camp })}
                onDeleteCampaign={handleDeleteCampaign}
              />
            )}
          </div>
        )}

        {activePage === 'map' && (
          <div>
            <SubPageClubHeader
              clubConfig={clubConfig}
              sectionLabel="Bản đồ thiện nguyện"
              sectionSubtitle="Vị trí các chiến dịch, mái ấm và điểm tiếp nhận quyên góp của IGNISIA PTNK trên Google Maps"
            />
            <CharityMapSection
              clubConfig={clubConfig}
              campaigns={campaigns}
              scheduleItems={scheduleItems}
              isAdmin={isAdmin}
              onSelectCampaign={handleOpenCampaignDetail}
              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
              onSaveLocation={handleSaveCharityLocation}
              onDeleteLocation={handleDeleteCharityLocation}
            />
          </div>
        )}

        {activePage === 'statement' && (
          <div>
            <SubPageClubHeader
              clubConfig={clubConfig}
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
              />
            </Suspense>
          </div>
        )}

        {activePage === 'social' && (
          <div>
            <SubPageClubHeader
              clubConfig={clubConfig}
              sectionLabel="Bảng tin và hoạt động"
              sectionSubtitle="Ảnh, bài viết fanpage và video từ các chuyến đi thiện nguyện của IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <SocialFeedSection
                clubConfig={clubConfig}
                activeTab={socialTab}
                onChangeTab={setSocialTab}
                isAdmin={isAdmin}
                socialEmbeds={clubConfig.socialEmbeds || []}
                onAddSocialEmbed={handleAddSocialEmbed}
                onDeleteSocialEmbed={handleDeleteSocialEmbed}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'about' && (
          <Suspense fallback={<PageSectionSkeleton />}>
            <AboutOrgPage
              clubConfig={clubConfig}
              members={visiblePublicMembers}
              isAdmin={canEditOrg}
              isClubMember={accessInfo.isClubMember}
              onBackHome={() => navigateToPage('home')}
              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
              onOpenClubSettings={() => setSettingsModalOpen(true)}
              onAddMember={() => setMemberEditorModal({ open: true, member: null })}
              onEditMember={(member) => setMemberEditorModal({ open: true, member })}
              onDeleteMember={handleDeleteMember}
            />
          </Suspense>
        )}

        {activePage === 'intro' && (
          <div>
            <SubPageClubHeader
              clubConfig={clubConfig}
              sectionLabel="Giới thiệu câu lạc bộ"
              sectionSubtitle="Câu chuyện, sứ mệnh và những con người của IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <IntroPage
                clubConfig={clubConfig}
                onNavigatePage={navigateToPage}
                onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
              />
            </Suspense>
          </div>
        )}

        {activePage === 'leaderboard' && (
          <div>
            <SubPageClubHeader
              clubConfig={clubConfig}
              sectionLabel="Bảng xếp hạng"
              sectionSubtitle="Điểm đóng góp của các chiến sĩ IGNISIA PTNK"
            />
            <Suspense fallback={<PageSectionSkeleton />}>
              <LeaderboardPage
                currentUser={currentUser}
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
              currentUser={currentUser}
              clubConfig={clubConfig}
              transactions={transactions}
              campaigns={campaigns}
              onNavigatePage={navigateToPage}
              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
            />
          </Suspense>
        )}

        {activePage === 'internal' && accessInfo.isClubMember && (
          <Suspense fallback={<PageSectionSkeleton />}>
            <InternalWorkspaceSection
              clubConfig={clubConfig}
              currentUser={currentUser}
              accessInfo={accessInfo}
              orgMembers={orgMembers}
              tasks={internalTasks}
              announcements={internalAnnouncements}
              activeSubTab={internalSubTab}
              onChangeSubTab={setInternalSubTab}
              onSaveTask={handleSaveInternalTask}
              onDeleteTask={handleDeleteInternalTask}
              onSaveAnnouncement={handleSaveInternalAnnouncement}
              onUpdateAnnouncement={handleUpdateInternalAnnouncement}
              onDeleteAnnouncement={handleDeleteInternalAnnouncement}
              onUpdateMemberAccessList={handleUpdateMemberAccessList}
            />
          </Suspense>
        )}
      </main>

      <Footer clubConfig={clubConfig} onNavigatePage={navigateToPage} />

      <Suspense fallback={null}>
        {selectedCampaignDetail && (
          <CampaignDetailModal
            campaign={selectedCampaignDetail}
            clubConfig={clubConfig}
            transactions={transactions}
            onClose={handleCloseCampaignDetail}
            onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}
          />
        )}
        {donateState.open && (
          <DonateModal
            clubConfig={clubConfig}
            currentUser={currentUser}
            isOpen={donateState.open}
            campaign={donateState.campaign}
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
            onClose={() => setEditorModal({ open: false, campaign: null })}
            onSave={handleSaveCampaign}
          />
        )}
        {memberEditorModal.open && (
          <MemberEditorModal
            isOpen={memberEditorModal.open}
            initialMember={memberEditorModal.member}
            onClose={() => setMemberEditorModal({ open: false, member: null })}
            onSave={handleSaveMember}
          />
        )}
        {settingsModalOpen && (
          <ClubSettingsModal
            isOpen={settingsModalOpen}
            initialConfig={clubConfig}
            onClose={() => setSettingsModalOpen(false)}
            onSave={handleSaveClubConfig}
            onReset={handleResetClubConfig}
          />
        )}
        <IgnisiaChatbot
          isOpen={chatOpen}
          onToggle={setChatOpen}
          campaigns={campaigns}
          clubConfig={clubConfig}
          stats={stats}
          scheduleItems={scheduleItems}
          orgMembers={visiblePublicMembers}
        />
      </Suspense>
    </div>
  );
}