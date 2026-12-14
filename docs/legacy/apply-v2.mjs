#!/usr/bin/env node
/*
 * apply-v2.mjs — vá code cũ của IGNISIA PTNK cho bản nâng cấp v2.0.
 *
 * Cách dùng (chạy ở thư mục gốc của dự án, nơi có package.json):
 *     node apply-v2.mjs            vá thật (có sao lưu)
 *     node apply-v2.mjs --dry      chỉ kiểm tra, không ghi gì
 *     node apply-v2.mjs --partial  nếu một số chỗ không khớp thì vá các chỗ khớp và in ra chỗ cần làm tay
 *
 * Nguyên tắc: chỉ THÊM hoặc thay đúng các dòng cần thiết, không viết lại cả file.
 * Chạy lại nhiều lần vẫn an toàn (chỗ nào đã vá thì bỏ qua). Mặc định "được ăn cả, ngã về không":
 * nếu có bất kỳ chỗ nào không khớp, script KHÔNG sửa file nào cả.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = new Set(process.argv.slice(2));
const DRY = args.has('--dry');
const PARTIAL = args.has('--partial');
const ROOT = process.cwd();

const log = (...a) => console.log(...a);
const die = (msg) => {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
};

if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src', 'App.jsx'))) {
  die('Hãy chạy lệnh này ở thư mục gốc của dự án (nơi có package.json và thư mục src).');
}

/* ---- 1. Các file MỚI phải có mặt trước khi vá (bạn đã chép từ gói v2.0 vào dự án) ---- */
const REQUIRED_NEW_FILES = [
  'supabase/social-v2.sql',
  'api/extract-social.js',
  'public/images/benignity-to-ignisia.jpg',
  'src/data/introContent.js',
  'src/lib/tr.js',
  'src/lib/socialUtil.js',
  'src/lib/engagement.js',
  'src/lib/profileApi.js',
  'src/lib/authOtp.js',
  'src/lib/socialUpload.js',
  'src/lib/i18nV2.js',
  'src/components/Avatar.jsx',
  'src/components/SocialIcons.jsx',
  'src/components/HeartButton.jsx',
  'src/components/CommentThread.jsx',
  'src/components/CampaignEngagement.jsx',
  'src/components/FeaturedCampaigns.jsx',
  'src/components/SocialFeedV2.jsx',
  'src/components/IntroPage.jsx',
  'src/components/ProfilePage.jsx',
  'src/components/ProfileForms.jsx',
  'src/components/UserMenu.jsx',
  'src/components/OtpInput.jsx',
  'src/components/AuthOtpStep.jsx',
  'src/components/AuthWelcomeStep.jsx',
];
const missingNew = REQUIRED_NEW_FILES.filter((f) => !fs.existsSync(path.join(ROOT, f)));
if (missingNew.length) {
  die(
    'Còn thiếu các file mới sau (hãy chép toàn bộ thư mục từ gói v2.0 vào dự án, chọn "gộp"):\n  - ' +
      missingNew.join('\n  - ')
  );
}

/* ---- 2. Danh sách các chỗ cần vá ---- */
const lit = (text) => () => text;
const after = (text) => (m) => m[0] + text;
const before = (text) => (m) => text + m[0];

const PATCHES = [
  /* ============================ src/App.jsx ============================ */
  {
    file: 'src/App.jsx',
    steps: [
      {
        id: 'app-import-engagement',
        marker: "from './lib/engagement'",
        find: /import \{ translateNow \} from '\.\/lib\/i18n';/,
        replace: after("\nimport { OPEN_AUTH_EVENT, applySupportCount, setEngagementUser } from './lib/engagement';"),
      },
      {
        id: 'app-lazy-pages',
        marker: "import('./components/SocialFeedV2')",
        find: /const SocialFeedSection = lazy\(\(\) => import\('\.\/components\/SocialFeedSection'\)\);/,
        replace: lit(
          "const SocialFeedSection = lazy(() => import('./components/SocialFeedV2'));\n" +
            "const IntroPage = lazy(() => import('./components/IntroPage'));\n" +
            "const ProfilePage = lazy(() => import('./components/ProfilePage'));"
        ),
      },
      {
        id: 'app-routes',
        marker: "'/gioi-thieu'",
        find: /'\/noi-bo': \{ page: 'internal', subTab: 'all' \},/,
        replace: after(
          "\n  '/gioi-thieu': { page: 'intro', subTab: 'list' },\n" +
            "  '/trang-ca-nhan': { page: 'profile', subTab: 'self' },\n" +
            "  '/chinh-sua-ho-so': { page: 'profileedit', subTab: 'list' },\n" +
            "  '/cai-dat-tai-khoan': { page: 'account', subTab: 'list' },\n" +
            "  '/ung-ho-cua-toi': { page: 'mysupport', subTab: 'list' },"
        ),
      },
      {
        id: 'app-page-titles',
        marker: "intro: 'Giới thiệu',",
        find: /internal: 'Không gian nội bộ',/,
        replace: after(
          "\n  intro: 'Giới thiệu',\n" +
            "  profile: 'Trang cá nhân',\n" +
            "  profileedit: 'Chỉnh sửa thông tin cá nhân',\n" +
            "  account: 'Cài đặt tài khoản',\n" +
            "  mysupport: 'Ủng hộ của tôi',"
        ),
      },
      {
        id: 'app-seo-meta',
        marker: "path: '/gioi-thieu',",
        find: /internal: \{\s*path: '\/noi-bo',[\s\S]*?noindex: true,\s*\},/,
        replace: after(
          "\n  intro: {\n" +
            "    path: '/gioi-thieu',\n" +
            "    title: 'Giới thiệu | IGNISIA PTNK',\n" +
            "    description:\n" +
            "      'Câu chuyện từ Benignity đến Ignisia, sứ mệnh và các ban của câu lạc bộ thiện nguyện IGNISIA PTNK.',\n" +
            "  },\n" +
            "  profile: {\n" +
            "    path: '/trang-ca-nhan',\n" +
            "    title: 'Trang cá nhân | IGNISIA PTNK',\n" +
            "    description: 'Trang cá nhân của thành viên và nhà hảo tâm IGNISIA PTNK.',\n" +
            "    noindex: true,\n" +
            "  },\n" +
            "  profileedit: {\n" +
            "    path: '/chinh-sua-ho-so',\n" +
            "    title: 'Chỉnh sửa thông tin cá nhân | IGNISIA PTNK',\n" +
            "    description: 'Cập nhật thông tin cá nhân.',\n" +
            "    noindex: true,\n" +
            "  },\n" +
            "  account: {\n" +
            "    path: '/cai-dat-tai-khoan',\n" +
            "    title: 'Cài đặt tài khoản | IGNISIA PTNK',\n" +
            "    description: 'Cài đặt tài khoản.',\n" +
            "    noindex: true,\n" +
            "  },\n" +
            "  mysupport: {\n" +
            "    path: '/ung-ho-cua-toi',\n" +
            "    title: 'Ủng hộ của tôi | IGNISIA PTNK',\n" +
            "    description: 'Các khoản ủng hộ của bạn.',\n" +
            "    noindex: true,\n" +
            "  },"
        ),
      },
      {
        id: 'app-route-public-profile',
        marker: "startsWith('/u/')",
        find: /const matched = PATH_TO_ROUTE\[normalizedPath\] \|\| PATH_TO_ROUTE\['\/'\];/,
        replace: before(
          "if (normalizedPath.startsWith('/u/')) {\n" +
            "    return { page: 'profile', subTab: 'view', campaignSlug: null };\n" +
            "  }\n  "
        ),
      },
      {
        id: 'app-support-count',
        marker: 'applySupportCount(merged',
        find: /return merged\.endDate\s*\?\s*\{\s*\.\.\.merged,\s*daysLeft:\s*getCampaignDaysLeft\(merged\)\s*\}\s*:\s*merged;/,
        replace: lit(
          'const counted = applySupportCount(merged, transactions);\n' +
            '      return counted.endDate ? { ...counted, daysLeft: getCampaignDaysLeft(counted) } : counted;'
        ),
      },
      {
        id: 'app-support-count-deps',
        marker: 'clubConfig.campaignDetailsById, todayVn, transactions]',
        find: /\}, \[rawCampaigns, clubConfig\.campaignDetailsById, todayVn\]\);/,
        replace: lit('}, [rawCampaigns, clubConfig.campaignDetailsById, todayVn, transactions]);'),
      },
      {
        id: 'app-effects',
        marker: 'setEngagementUser(currentUser)',
        find: /const openScheduleTab = useCallback\(/,
        replace: before(
          '// v2.0: cho bình luận / thả tim biết ai đang đăng nhập, và cho phép mở cửa sổ đăng nhập từ bất kỳ đâu.\n' +
            '  useEffect(() => {\n' +
            '    setEngagementUser(currentUser);\n' +
            '  }, [currentUser]);\n\n' +
            '  useEffect(() => {\n' +
            '    const onOpenAuth = (e) =>\n' +
            "      setAuthModal({ open: true, mode: e.detail?.mode || 'login', redirectToCreate: false });\n" +
            '    window.addEventListener(OPEN_AUTH_EVENT, onOpenAuth);\n' +
            '    return () => window.removeEventListener(OPEN_AUTH_EVENT, onOpenAuth);\n' +
            '  }, []);\n\n  '
        ),
      },
      {
        id: 'app-hero-props',
        marker: /<HeroSection(?:(?!\/>)[\s\S])*onSelectCampaign=/,
        find: /membersCount=\{visiblePublicMembers\.length\}/,
        replace: after('\n              campaigns={campaigns}\n              onSelectCampaign={handleOpenCampaignDetail}'),
      },
      {
        id: 'app-render-pages',
        marker: "activePage === 'intro'",
        find: /\{activePage === 'internal' && accessInfo\.isClubMember && \(/,
        replace: before(
          "{activePage === 'intro' && (\n" +
            '          <div>\n' +
            '            <SubPageClubHeader\n' +
            '              clubConfig={clubConfig}\n' +
            '              sectionLabel="Giới thiệu câu lạc bộ"\n' +
            '              sectionSubtitle="Câu chuyện, sứ mệnh và những con người của IGNISIA PTNK"\n' +
            '            />\n' +
            '            <Suspense fallback={<PageSectionSkeleton />}>\n' +
            '              <IntroPage\n' +
            '                clubConfig={clubConfig}\n' +
            '                onNavigatePage={navigateToPage}\n' +
            '                onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}\n' +
            '              />\n' +
            '            </Suspense>\n' +
            '          </div>\n' +
            '        )}\n\n' +
            "        {['profile', 'profileedit', 'account', 'mysupport'].includes(activePage) && (\n" +
            '          <Suspense fallback={<PageSectionSkeleton />}>\n' +
            '            <ProfilePage\n' +
            '              view={activePage}\n' +
            '              currentUser={currentUser}\n' +
            '              clubConfig={clubConfig}\n' +
            '              transactions={transactions}\n' +
            '              campaigns={campaigns}\n' +
            '              onNavigatePage={navigateToPage}\n' +
            '              onOpenDonate={(camp) => setDonateState({ open: true, campaign: camp })}\n' +
            '            />\n' +
            '          </Suspense>\n' +
            '        )}\n\n        '
        ),
      },
    ],
  },

  /* ============================ Navbar ============================ */
  {
    file: 'src/components/Navbar.jsx',
    steps: [
      {
        id: 'navbar-icon',
        marker: '  BookOpen,',
        find: /\n  Bell,/,
        replace: after('\n  BookOpen,'),
      },
      {
        id: 'navbar-import',
        marker: "from './UserMenu'",
        find: /import LanguageSwitcher from '\.\/LanguageSwitcher';/,
        replace: after("\nimport UserMenu from './UserMenu';"),
      },
      {
        id: 'navbar-intro-item',
        marker: "href: '/gioi-thieu'",
        find: /key: 'club',\s*label: t\('nav\.clubIgnisia'\),\s*isActive: activePage === 'social' \|\| activePage === 'about',\s*items: \[/,
        replace: lit(
          "key: 'club',\n" +
            "      label: t('nav.clubIgnisia'),\n" +
            "      isActive: activePage === 'social' || activePage === 'about' || activePage === 'intro',\n" +
            '      items: [\n' +
            '        {\n' +
            "          label: 'Giới thiệu',\n" +
            "          desc: 'Câu chuyện từ Benignity đến Ignisia',\n" +
            "          href: '/gioi-thieu',\n" +
            '          icon: BookOpen,\n' +
            "          page: 'intro',\n" +
            '          subTab: null,\n' +
            '        },'
        ),
      },
      {
        id: 'navbar-user-menu',
        marker: '<UserMenu',
        find: /<button\s+type="button"\s+onClick=\{onOpenSidePanel\}\s+className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1\.5 pl-2 pr-3\.5[^"]*"\s*>[\s\S]*?<\/button>/,
        replace: lit('<UserMenu currentUser={currentUser} onNavigatePage={onNavigatePage} onLogout={onLogout} />'),
      },
    ],
  },

  /* ============================ Footer ============================ */
  {
    file: 'src/components/Footer.jsx',
    steps: [
      {
        id: 'footer-import',
        marker: "from './SocialIcons'",
        find: /import \{ useEscapeKey \} from '\.\.\/lib\/useEscapeKey';/,
        replace: after("\nimport { FacebookIcon, FooterContactLinks, TikTokIcon } from './SocialIcons';"),
      },
      {
        id: 'footer-facebook-icon',
        marker: '<FacebookIcon',
        find: /<span>Facebook<\/span>/,
        replace: lit('<FacebookIcon className="h-3.5 w-3.5" />\n                    <span>Facebook</span>'),
      },
      {
        id: 'footer-tiktok-and-contacts',
        marker: '<FooterContactLinks',
        find: /<span>TikTok<\/span>([\s\S]*?<\/a>\s*\)\})/,
        replace: (m) =>
          '<TikTokIcon className="h-3.5 w-3.5" />\n                    <span>TikTok</span>' +
          m[1] +
          '\n                <FooterContactLinks clubConfig={clubConfig} />',
      },
    ],
  },

  /* ============================ clubConfig ============================ */
  {
    file: 'src/data/clubConfig.js',
    steps: [
      {
        id: 'clubconfig-socials',
        marker: 'instagramHandmade',
        find: /tiktok: 'https:\/\/www\.tiktok\.com\/@ignisia\.ptnk_',/,
        replace: after(
          "\n    instagram: 'https://www.instagram.com/ignisia.ptnk_',\n" +
            "    instagramHandmade: 'https://www.instagram.com/ignisia.handmade_',\n" +
            "    email: 'ignisia@ptnk.edu.vn',"
        ),
      },
    ],
  },

  /* ============================ HeroSection ============================ */
  {
    file: 'src/components/HeroSection.jsx',
    steps: [
      {
        id: 'hero-import',
        marker: "from './FeaturedCampaigns'",
        find: /import \{ useLanguage \} from '\.\.\/lib\/i18n';/,
        replace: after("\nimport FeaturedCampaigns from './FeaturedCampaigns';"),
      },
      {
        id: 'hero-props',
        marker: 'onSelectCampaign,',
        find: /membersCount = 0,/,
        replace: after('\n  campaigns = [],\n  onSelectCampaign,'),
      },
      {
        id: 'hero-featured',
        marker: '<FeaturedCampaigns',
        find: /\{\/\* Realtime Transparency Metric Cards \*\/\}/,
        replace: before(
          '{/* Chiến dịch nổi bật + ấn phẩm / workshop nổi bật (v2.0) */}\n' +
            '        <FeaturedCampaigns\n' +
            '          campaigns={campaigns}\n' +
            '          onSelectCampaign={onSelectCampaign}\n' +
            '          onOpenDonate={onOpenDonate}\n' +
            '          onNavigatePage={onNavigatePage}\n' +
            '        />\n\n        '
        ),
      },
    ],
  },

  /* ============================ Thẻ chiến dịch ============================ */
  {
    file: 'src/components/CampaignSection.jsx',
    steps: [
      {
        id: 'campaign-import',
        marker: "from './HeartButton'",
        find: /import \{ optimizeCloudinaryUrl \} from '\.\.\/lib\/cloudinary';/,
        replace: after("\nimport HeartButton from './HeartButton';"),
      },
      {
        id: 'campaign-heart',
        marker: '<HeartButton',
        find: /<MapPin className="h-3 w-3" \/>/,
        replace: before('<HeartButton type="campaign" id={camp.id} variant="chip" />\n                          '),
      },
    ],
  },

  /* ============================ Chi tiết chiến dịch ============================ */
  {
    file: 'src/components/CampaignDetailModal.jsx',
    steps: [
      {
        id: 'detail-import',
        marker: "from './CampaignEngagement'",
        find: /import \{ safeUrl \} from '\.\.\/lib\/safeUrl';/,
        replace: after("\nimport CampaignEngagement from './CampaignEngagement';"),
      },
      {
        id: 'detail-comments',
        marker: '<CampaignEngagement',
        find: /(<\/div>)(\s*)(<\/div>)(\s*)(\{\/\* CỘT PHẢI \*\/\})/,
        replace: (m) => `${m[1]}${m[2]}<CampaignEngagement campaign={campaign} />${m[2]}${m[3]}${m[4]}${m[5]}`,
      },
    ],
  },

  /* ============================ Bảng tin nội bộ ============================ */
  {
    file: 'src/components/InternalWorkspaceSection.jsx',
    steps: [
      {
        id: 'internal-import',
        marker: "from './CommentThread'",
        find: /import \{ translateNow \} from '\.\.\/lib\/i18n';/,
        replace: after("\nimport CommentThread, { CommentCountLabel } from './CommentThread';"),
      },
      {
        id: 'internal-count',
        marker: '<CommentCountLabel',
        find: /<span>\{commentsArr\.length\} bình luận<\/span>/,
        replace: lit('<CommentCountLabel type="internal_post" id={post.id} legacyCount={commentsArr.length} />'),
      },
      {
        id: 'internal-thread',
        marker: '<CommentThread',
        find: /\{\/\* Danh sách bình luận \*\/\}[\s\S]*?<\/form>/,
        replace: lit(
          '{/* Bình luận kiểu Facebook (v2.0): lưu ở Supabase, có phản hồi, thả tim, ảnh */}\n' +
            '                        <div className="mt-2.5 border-t border-slate-100 pt-2.5">\n' +
            '                          <CommentThread\n' +
            '                            targetType="internal_post"\n' +
            '                            targetId={post.id}\n' +
            '                            legacyComments={commentsArr}\n' +
            '                            compact\n' +
            '                          />\n' +
            '                        </div>'
        ),
      },
    ],
  },

  /* ============================ Đăng nhập 2 bước ============================ */
  {
    file: 'src/components/AuthModal.jsx',
    steps: [
      {
        id: 'auth-import',
        marker: "from './AuthOtpStep'",
        find: /import \{ useEscapeKey \} from '\.\.\/lib\/useEscapeKey';/,
        replace: after(
          "\nimport AuthOtpStep from './AuthOtpStep';\n" +
            "import AuthWelcomeStep from './AuthWelcomeStep';\n" +
            "import { otpErrorMessage, passwordStepOfLogin } from '../lib/authOtp';\n" +
            "import { goToPath } from '../lib/profileApi';\n" +
            "import { useTr } from '../lib/tr';"
        ),
      },
      {
        id: 'auth-tr',
        marker: 'const tr = useTr();',
        find: /useEscapeKey\(onClose\);/,
        replace: after('\n  const tr = useTr();'),
      },
      {
        id: 'auth-state',
        marker: 'setOtpStage] = useState',
        find: /const \[confirmPassword, setConfirmPassword\] = useState\(''\);/,
        replace: after(
          "\n  const [otpStage, setOtpStage] = useState(null); // null | 'otp' | 'welcome'\n" +
            '  const [welcomeUser, setWelcomeUser] = useState(null);'
        ),
      },
      {
        id: 'auth-reset',
        marker: 'setOtpStage(null);\n  }, [initialMode, isOpen]);',
        find: /setShowPassword\(false\);\s*\}, \[initialMode, isOpen\]\);/,
        replace: lit('setShowPassword(false);\n    setOtpStage(null);\n  }, [initialMode, isOpen]);'),
      },
      {
        id: 'auth-password-step',
        marker: 'passwordStepOfLogin({',
        find: /await supabase\.auth\.signInWithPassword\(\{\s*email:\s*loginEmail\.trim\(\),\s*password:\s*loginPassword,?\s*\}\)/,
        replace: lit('await passwordStepOfLogin({\n          email: loginEmail.trim(),\n          password: loginPassword,\n        })'),
      },
      {
        id: 'auth-after-password',
        marker: 'data?.otpSent',
        find: /if \(signInErr\) throw signInErr;\s*const u = data\.user;/,
        replace: lit(
          'if (signInErr) {\n' +
            "          if (signInErr.message === 'otp_send_failed' || signInErr.message === 'otp_rate_limited') {\n" +
            '            setError(otpErrorMessage(signInErr, tr));\n' +
            '            return;\n' +
            '          }\n' +
            '          throw signInErr;\n' +
            '        }\n' +
            '        // Bước 2/2: đã gửi mã OTP về email, chuyển sang màn nhập mã.\n' +
            '        if (data?.otpSent) {\n' +
            "          setOtpStage('otp');\n" +
            '          return;\n' +
            '        }\n' +
            '        const u = data.user;'
        ),
      },
      {
        id: 'auth-render',
        marker: '<AuthOtpStep',
        find: /\{mode === 'login' && \(/,
        replace: lit(
          "{otpStage === 'otp' && (\n" +
            '              <AuthOtpStep\n' +
            '                email={loginEmail.trim()}\n' +
            '                onVerified={(verifiedUser) => {\n' +
            '                  setWelcomeUser(verifiedUser);\n' +
            "                  setError('');\n" +
            "                  setOtpStage('welcome');\n" +
            '                }}\n' +
            '                onBack={() => {\n' +
            "                  setError('');\n" +
            '                  setOtpStage(null);\n' +
            '                }}\n' +
            '              />\n' +
            '            )}\n\n' +
            "            {otpStage === 'welcome' && (\n" +
            '              <AuthWelcomeStep\n' +
            '                user={welcomeUser}\n' +
            '                onEditProfile={() => {\n' +
            '                  onAuthSuccess(welcomeUser, false);\n' +
            "                  setTimeout(() => goToPath('/chinh-sua-ho-so'), 0);\n" +
            '                }}\n' +
            '                onSkip={() => onAuthSuccess(welcomeUser, redirectToCreate)}\n' +
            '              />\n' +
            '            )}\n\n' +
            "            {mode === 'login' && !otpStage && ("
        ),
      },
    ],
  },

  /* ============================ Dịch EN / VI / ZH ============================ */
  {
    file: 'src/lib/i18n.jsx',
    steps: [
      {
        id: 'i18n-import',
        marker: "from './i18nV2'",
        find: /\} from 'react';\n/,
        replace: after("import { EXTRA_AUTO_PHRASES } from './i18nV2';\n"),
      },
      {
        id: 'i18n-merge',
        marker: '...EXTRA_AUTO_PHRASES',
        find: /Object\.entries\(AUTO_PHRASES\)\.map\(/,
        replace: lit('Object.entries({ ...AUTO_PHRASES, ...EXTRA_AUTO_PHRASES }).map('),
      },
    ],
  },
];

/* ---- 3. Thực hiện ---- */
const results = [];
const failures = [];
const outputs = [];

for (const patch of PATCHES) {
  const abs = path.join(ROOT, patch.file);
  if (!fs.existsSync(abs)) {
    failures.push(`${patch.file}: không tìm thấy file`);
    continue;
  }
  const raw = fs.readFileSync(abs, 'utf8');
  const hasBom = raw.charCodeAt(0) === 0xfeff;
  const body = hasBom ? raw.slice(1) : raw;
  const crlf = body.includes('\r\n');
  let src = crlf ? body.replace(/\r\n/g, '\n') : body;
  let changed = false;

  for (const step of patch.steps) {
    const already = step.marker instanceof RegExp ? step.marker.test(src) : src.includes(step.marker);
    if (already) {
      results.push(`  = ${patch.file} [${step.id}] đã có sẵn, bỏ qua`);
      continue;
    }
    const flags = step.find.flags.includes('g') ? step.find.flags : `${step.find.flags}g`;
    const count = (src.match(new RegExp(step.find.source, flags)) || []).length;
    if (count !== 1) {
      failures.push(
        `${patch.file} [${step.id}]: ${count === 0 ? 'không tìm thấy' : `tìm thấy ${count} chỗ (cần đúng 1)`} đoạn cần vá`
      );
      continue;
    }
    src = src.replace(step.find, (...m) => step.replace(m));
    changed = true;
    results.push(`  + ${patch.file} [${step.id}]`);
  }

  if (changed) {
    const final = (crlf ? src.replace(/\n/g, '\r\n') : src);
    outputs.push({ abs, rel: patch.file, text: (hasBom ? '﻿' : '') + final });
  }
}

/* vercel.json: sửa theo cấu trúc JSON để không làm hỏng cron, rewrites, headers */
{
  const rel = 'vercel.json';
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    failures.push(`${rel}: không tìm thấy file`);
  } else {
    const raw = fs.readFileSync(abs, 'utf8');
    try {
      const hasBom = raw.charCodeAt(0) === 0xfeff;
      const body = hasBom ? raw.slice(1) : raw;
      const crlf = body.includes('\r\n');
      const json = JSON.parse(body);
      json.functions = json.functions || {};
      if (json.functions['api/extract-social.js']) {
        results.push('  = vercel.json [functions] đã có sẵn, bỏ qua');
      } else {
        json.functions['api/extract-social.js'] = { maxDuration: 30 };
        const indentMatch = body.match(/^[ \t]+(?=")/m);
        const indent = indentMatch ? indentMatch[0] : 2;
        let text = JSON.stringify(json, null, indent) + '\n';
        if (crlf) text = text.replace(/\n/g, '\r\n');
        outputs.push({ abs, rel, text: (hasBom ? '﻿' : '') + text });
        results.push('  + vercel.json [functions: api/extract-social.js]');
      }
    } catch {
      failures.push(`${rel}: không đọc được JSON`);
    }
  }
}

log('\nKết quả kiểm tra:');
results.forEach((r) => log(r));

if (failures.length) {
  log('\n⚠️  Các chỗ KHÔNG khớp:');
  failures.forEach((f) => log('  - ' + f));
  if (!PARTIAL) {
    die(
      'Chưa sửa file nào. Gửi cho mình nội dung các file/đoạn ở trên (hoặc chạy với --partial để vá phần khớp trước).'
    );
  }
  log('\nĐang chạy ở chế độ --partial: vá các chỗ khớp, các chỗ trên cần làm tay.');
}

if (DRY) {
  log(`\nChạy thử xong (--dry), không ghi gì. ${outputs.length} file sẽ được sửa.`);
  process.exit(0);
}

if (outputs.length === 0) {
  log('\nKhông có gì để vá, mọi thứ đã ở bản v2.0.');
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupDir = path.join(ROOT, '.ignisia-v2-backup', stamp);
for (const o of outputs) {
  const dest = path.join(backupDir, o.rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(o.abs, dest);
}
for (const o of outputs) {
  fs.writeFileSync(o.abs, o.text, 'utf8');
}

log(`\n✅ Đã vá ${outputs.length} file. Bản sao lưu gốc nằm ở: .ignisia-v2-backup/${stamp}/`);
log('Bước tiếp theo: chạy  npm run build  để kiểm tra, rồi làm theo HUONG_DAN.md.');
