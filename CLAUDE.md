# IGNISIA PTNK Web (v2.0)

Website chính thức, cổng gây quỹ minh bạch và không gian quản trị nội bộ của **Câu lạc bộ Thiện nguyện IGNISIA**, Trường Phổ thông Năng khiếu, ĐHQG-HCM. Địa chỉ chạy thật: https://ignisia-ptnk-web.vercel.app (Vercel tự deploy từ nhánh `main` của GitHub).

File này là tài liệu làm việc cho Claude (và cho bất kỳ lập trình viên nào mới vào dự án). Đọc hết phần "Quy tắc bắt buộc" trước khi sửa bất cứ thứ gì. Các phần còn lại là bản đồ của mã nguồn: muốn sửa chỗ nào thì đọc phần tương ứng, không cần đọc lần lượt.

## Mười điều tuyệt đối không được quên

1. Không bao giờ ghi khóa bí mật, mật khẩu, mã OTP, email thật của người dùng vào bất kỳ file nào. Không đọc, không in ra, không đưa lên (stage) các file `.env*`.
2. Không ghi Claude hay bất kỳ công cụ AI nào là đồng tác giả hay contributor: không `Co-Authored-By`, không `Claude-Session`, không dòng "Generated with ..." trong commit, Pull Request hay file của dự án.
3. Không đổi tông màu chủ đạo (cam và trắng), bố cục tổng thể, `vercel.json`, và không làm hỏng luồng `api/sync-statement.js` và `api/chat.js`. Ngoại lệ duy nhất: đổi tông theo mùa lễ.
4. Mọi chữ mới trên giao diện phải có đủ ba ngôn ngữ: tiếng Việt (`vi`), tiếng Anh (`en`), tiếng Trung giản thể (`zh`).
5. Tôn trọng phân quyền. Giao diện chỉ ẩn hoặc khóa nút cho khớp, quyền thật nằm ở RLS trong cơ sở dữ liệu Supabase.
6. Không thêm cách vượt qua cổng chống bot (`BotGate.jsx`, Cloudflare Turnstile).
7. Giữ nguyên kiểu xuống dòng (CRLF hay LF) của từng file đang có. Không chép lại cả file không đổi.
8. Trước khi đẩy code: chạy `npm test` và `npm run build`. Hai lệnh này cũng là những gì CI trên GitHub chạy.
9. Chiến dịch và bài đăng mạng xã hội: lưu lỗi thì không được để lại dữ liệu nửa vời, và cửa sổ nhập phải giữ nguyên nội dung người dùng đã gõ.
10. Làm xong phải nói rõ: đã sửa gì, đã kiểm tra bằng cách nào, và chưa kiểm tra được gì. Không báo "xong" khi chưa chạy.

## Công nghệ sử dụng (Tech Stack)
- **Frontend:** React 18, Vite 5, Tailwind CSS 3.4, PWA Service Worker (`public/sw.js`). Thư viện biểu tượng `lucide-react`, biểu đồ `recharts`.
- **Đa ngôn ngữ:** Hỗ trợ 3 ngôn ngữ Tiếng Việt (`vi`), Tiếng Anh (`en`), Tiếng Trung (`zh`) qua `src/lib/i18n.jsx`, `src/lib/i18nV2.js` và hook `useTr()` trong `src/lib/tr.js`. Từ điển dịch tự động nằm riêng ở `src/lib/i18nDict.js` (khoảng 150 KB) và chỉ được tải khi người dùng chọn `en` hoặc `zh`.
- **Database & Auth:** Supabase (PostgreSQL, RLS Policies, đăng nhập Email/Mật khẩu kèm xác thực OTP 2 bước qua SMTP Brevo; Quản trị viên có thêm TOTP mức `aal2`).
- **Hosting & Serverless Functions:** Vercel (`api/chat.js`, `api/sync-statement.js`, `api/extract-social.js`, `api/og.js`, `api/translate.js`, `api/push-send.js`, `api/sync-social.js`), kèm cron chạy `api/sync-statement` mỗi 15 phút.
- **Lưu trữ ảnh:** Cloudinary (Unsigned upload preset, thư mục `ignisia-ptnk`) và ảnh tĩnh tại `public/images/` (ảnh trang Giới thiệu nằm trong `public/images/intro/`).
- **Kiểm thử & CI:** `npm test` (thư mục `tests/`, chạy bằng `scripts/run-tests.mjs`) và GitHub Actions (`.github/workflows/ci.yml`: Node 20, `npm ci`, `npm test`, `npm run build`, chạy cho mọi lần đẩy lên `main` và mọi Pull Request, không dùng khóa bí mật).
- **Trợ lý Bé Lửa:** gọi Groq qua `api/chat.js`; khóa Groq chỉ có ở Vercel.
- **Chống bot:** Cloudflare Turnstile (khóa công khai `VITE_TURNSTILE_SITE_KEY`; khóa bí mật chỉ dán trong Supabase, Authentication, Attack Protection).

## Lệnh thường dùng

```bash
npm install
npm run dev        # chạy thử ở máy cá nhân (vite)
npm test           # bộ kiểm thử trong tests/, không cần mạng, không đọc .env
npm run build      # build như Vercel (vite build)
npm run preview    # xem bản build
npm run lint       # ESLint (cần cài một lần, xem mục "Đợt 12, Công cụ và kiểm thử")
npm run e2e        # Playwright, 5 kịch bản (đặt E2E_BASE_URL để chạy trên bản Preview)
node scripts/backup-csv.mjs            # sao lưu CSV, cần .env.local (docs/SAO_LUU_HANG_TUAN.md)
node scripts/enable-embed.mjs          # xem hoặc bật cho phép nhúng thẻ chiến dịch (docs/THE_NHUNG.md)
node scripts/gen-faq-sql.mjs           # sinh lại supabase/dot-10-seed.sql (thêm --check để chỉ kiểm tra)
node scripts/fetch-fonts.mjs           # tải phông về public/fonts, rồi commit thư mục đó
node scripts/fetch-logos.mjs           # tải logo đối tác về public/images/orgs (chỉ là biểu tượng thu nhỏ)
node scripts/sync-fb-cloudinary.mjs    # chép ảnh Facebook sang Cloudinary trước khi link hết hạn
```

Node 20 trở lên. `npm test` gói từng file `tests/*.test.mjs` bằng esbuild (có sẵn cùng Vite) rồi chạy bằng `node --test`, nên test import được code trong `src/` như khi chạy thật.

## Quy tắc bắt buộc khi chỉnh sửa code
1. **Giữ nguyên nhận diện & hạ tầng:** Không tự ý đổi tông màu chủ đạo (cam/trắng), bố cục tổng thể, cấu hình `vercel.json` hay làm hỏng các luồng `api/sync-statement.js` và `api/chat.js`. Ngoại lệ đã được chủ dự án cho phép: đổi tông theo mùa lễ (xem mục "Mùa lễ" bên dưới).
2. **Đồng bộ đa ngôn ngữ:** Mọi nội dung chữ mới thêm vào giao diện phải hỗ trợ đủ 3 ngôn ngữ `vi`, `en`, `zh`.
3. **Phân quyền rõ ràng:** Tôn trọng 3 cấp quyền trên Supabase: Khách (`public`), Thành viên CLB (`is_club_member`), và Quản trị viên (`is_club_admin`). Giao diện chia chi tiết hơn thành 5 cấp (xem mục "Phân quyền"), nhưng quyền thật chỉ có ở cơ sở dữ liệu.
4. **Đường dẫn ảnh:** Ảnh trang Giới thiệu phải đặt trong `public/images/intro/` và tham chiếu dạng `'/images/intro/ten-anh.jpg'`.
5. **Cache PWA:** Khi cập nhật tính năng lớn, nhắc tăng phiên bản cache trong `public/sw.js` nếu cần làm mới trên thiết bị di động (hiện là `ignisia-ptnk-static-v25`).

## Quy ước bổ sung
6. **Màu chữ thương hiệu:** Chữ màu thương hiệu trên nền sáng dùng lớp Tailwind `text-brand*` (đọc từ biến `--brand-ink`), không gõ cứng mã màu cam hay đỏ, để đổi mùa lễ vẫn đủ độ tương phản (chữ thường tối thiểu 4.5:1).
7. **Mùa lễ:** `html[data-season]` được đặt trước khi trang vẽ bởi `public/theme-boot.js` (CSP không cho script nhúng). Bảng ngày nằm ở **ba nơi giống hệt nhau** (`src/data/seasons.js`, `public/theme-boot.js`, `api/og.js`); `npm test` báo lỗi nếu lệch; mỗi năm thêm một dòng Tết. Chi tiết ở mục "Mùa lễ" bên dưới. Hiệu ứng `SeasonFx.jsx` phải tự dừng khi tab ẩn, khi có hộp thoại mở và khi bật giảm chuyển động.
8. **Logo và ảnh nhỏ:** Logo hiển thị ở Navbar, đăng nhập, chatbot... đi qua `optimizeCloudinaryUrl` trong `src/lib/cloudinary.js`, hàm này đổi logo cục bộ sang bản `-160` và `-320` nhẹ hơn. Thêm logo cục bộ mới thì khai báo bản nhỏ trong `LOCAL_LOGO_VARIANTS`. Không sửa ảnh mã QR `qr-momo.jpg`.
9. **Bí mật:** Không ghi khóa bí mật (service role, CRON_SECRET, khóa TOTP, Turnstile Secret key...) vào bất kỳ file nào của dự án. Giá trị thật chỉ nằm trong Vercel hoặc Supabase, trong tài liệu chỉ ghi tên biến. Địa chỉ email chung của CLB là `ignisia@ptnk.edu.vn`.
10. **Cổng chống bot:** `BotGate.jsx` (Cloudflare Turnstile) giữ nguyên cách hoạt động; không thêm cách vượt qua hay bỏ qua cổng này.
11. **Kiểm tra trước khi đẩy code:** chạy `npm test` và `npm run build`; CI trên GitHub chạy lại hai lệnh này cho mọi lần đẩy lên `main` và mọi Pull Request.
12. **Ghi công:** Không thêm `Co-Authored-By`, `Claude-Session` hay bất kỳ dòng nào ghi công cụ AI là contributor hoặc đồng tác giả vào commit, Pull Request hay file của dự án.

## Quy ước làm việc thêm (từ các đợt nâng cấp gần đây)
13. **Sửa nhỏ, đúng chỗ:** Chỉ đổi những dòng cần đổi. Không định dạng lại cả file, không đổi tên hàng loạt, không chép lại file không đổi. Giao cho chủ dự án chỉ file đã đổi hoặc mới.
14. **Kiểu xuống dòng:** `src/components/`, `src/App.jsx`, `public/sw.js` dùng CRLF; `src/lib/`, `src/data/`, `api/`, `tests/` và file `.md` dùng LF. Giữ đúng kiểu của file đang có, nếu không `git diff` báo đổi cả file.
15. **Lưu lỗi thì không mất gì:** Cửa sổ nhập (chiến dịch, bài đăng, thành viên...) chỉ đóng khi máy chủ đã nhận. Lỗi thì giữ cửa sổ và nội dung, báo rõ bằng ba ngôn ngữ; không cập nhật giao diện "lạc quan" trước khi lưu xong.
16. **Kiểm tra dòng đã ghi:** Với `update` và `delete` trên Supabase dùng `.select('id')` rồi kiểm tra có dòng nào bị ảnh hưởng không (hàm dùng chung `deleteConfirmed` và `updateConfirmed` ở `src/lib/dbGuard.js`; xóa trong `App.jsx` phải chờ máy chủ xác nhận rồi mới bỏ dòng khỏi giao diện). RLS chặn thì Supabase trả về 0 dòng chứ không báo lỗi, nên không kiểm tra là báo "đã lưu" nhầm.
17. **Chưa chạy SQL mới thì web vẫn chạy:** `src/lib/*Api.js` bắt lỗi thiếu bảng hoặc hàm bằng `isMissingSchemaError` rồi lùi về cách cũ hoặc trả rỗng; giữ thói quen này cho mọi tính năng dùng bảng mới.
18. **Ngày giờ theo giờ Việt Nam:** Mọi chỗ lấy "hôm nay", năm hiện tại, số ngày còn lại phải dùng `src/lib/time.js` (`getTodayVn`, `getDaysLeftFromEndDate`...) hoặc bảng mùa lễ, không dùng múi giờ của máy người dùng hay máy chủ.
19. **Liên kết và nhúng:** Link do người dùng nhập phải qua `safeUrl` (chỉ http, https, mailto, tel) và iframe qua `safeEmbedUrl` (chỉ https). Tên miền được nhúng phải có trong `frame-src` của CSP ở `vercel.json`.
20. **Hộp thoại:** Dùng `confirmDialog`, `noticeDialog`, `promptDialog` trong `src/lib/dialog.js` (vẽ bởi `DialogHost.jsx`), không dùng `window.alert`, `window.confirm`, `window.prompt`. Hộp thoại tự tạo phải đóng được bằng Esc, có `role="dialog"`, `aria-modal`, nhãn.

## Bản đồ mã nguồn

**Gốc dự án:** `index.html` (khung HTML, meta, JSON-LD, nạp `public/theme-boot.js` vì CSP không cho script nhúng), `vite.config.js` (`manualChunks`: `vendor-charts`, `vendor-supabase`, `vendor-icons`, `vendor-react`), `tailwind.config.js`, `vercel.json` (CSP và tiêu đề bảo mật, chuyển hướng, cron, thời gian tối đa của hàm), `README.md`, `docs/` (hướng dẫn vận hành, bàn giao, QA, `docs/legacy/` là tài liệu và script của các đợt cũ, đã áp dụng xong), `eslint.config.js`, `.prettierrc.json`, `playwright.config.js`, `e2e/`, `google-apps-script/` (xuất sao kê thành JSON).

**`src/main.jsx`:** dựng `ErrorBoundary` > `LanguageProvider` > `BotGate` > `App`, cộng `OfflineBanner` và `DeferredSeasonFx`; đăng ký service worker khi `import.meta.env.PROD`; ảnh lỗi được thay bằng logo CLB (mỗi ảnh một lần, trừ `qr-momo`).

**`src/App.jsx` (khoảng 2.400 dòng):** định tuyến, trạng thái chung (cấu hình CLB, chiến dịch, thành viên, lịch, bài nội bộ), hàm lưu và xóa (`applySaveCampaign`, `handleSaveMember`...), cấp quyền, đề xuất, hộp thoại tải lười.

**`src/components/`** (theo nhóm):
- Khung trang: `Navbar`, `SidePanel`, `Footer`, `SubPageClubHeader`, `UserMenu`, `SearchPalette`, `NotFoundPage`, `ErrorBoundary`, `OfflineBanner`, `DialogHost`, `LanguageSwitcher`, `WelcomeOverlay`; trang chủ: `HeroSection`, `FeaturedCampaigns`, `UpcomingEvents`.
- Chiến dịch: `CampaignSection`, `CampaignDetailModal`, `CampaignEditorModal` (hơn 1.700 dòng), `CampaignExtras`, `CampaignEngagement`, `DonateModal` (VietQR), `ClubScheduleSection`, `AddToCalendar`. Sao kê và bản đồ: `StatementSection`, `CharityMapSection`.
- Mạng xã hội: `SocialFeedV2`, `SocialProfiles` (avatar, thành tích), `SocialComposer`, `SocialPostEditor`, `SocialIcons`, `ShareMenu`, `CommentThread`, `HeartButton`.
- Giới thiệu và nhân sự: `IntroPage`, `AboutOrgPage`, `MemberEditorModal`, `MyMemberCard`.
- Tài khoản: `AuthModal`, `AuthOtpStep`, `AuthWelcomeStep`, `OtpInput`, `TotpCodeStep`, `TotpSettingsCard`, `MfaGate`, `BotGate`, `CaptchaSlot`, `ProfilePage`, `ProfileForms`, `Avatar`, `PointsPanel`, `LeaderboardPage`, `VolunteerHistory`.
- Nội bộ: `InternalWorkspaceSection` (hơn 2.600 dòng), `TaskWorkOverlay`, `TaskSubmissionPanel`, `TaskExtras`, `TaskReminders`, `ProposalsInbox`, `ClubDriveHub`, `ClubSettingsModal`.
- Khác: `IgnisiaChatbot` (Bé Lửa), `PolicyDialog` (điều khoản), `SeasonFx` và `DeferredSeasonFx` (mùa lễ).
- Đợt 12: `CampaignPoster`, `CampaignReportSheet`, `VolunteerCertificateSheet`, `PrintSheet`, `CampaignPrintTools` (in A4), `ReceiptMasker` (che hóa đơn), `SlideshowPage`, `EmbedCampaign`, `SponsorProfilePage`, `MyTransactionLookup`, `CampaignFaqPanel`, `CalendarFeedLink`.
- Đợt 10: `ContentManagerPage` và thư mục `manage/` (trang `/quan-ly`), `FaqPage`, `SponsorPage`, `TrustedOrgsPage`, `TrustedOrgsStrip`, `CharityAccountPage`, `JourneyChart`, `CampaignJourney`, `CampaignQnA`, `DonorBoard`, `FollowButton`, `NewsletterForm`, `SiteBanner`, `ReauthHost`, `SearchPaletteHost`, thư mục `content/` (nút ✏️ và hộp sửa nội dung).

**`src/lib/`** (logic không giao diện): nền tảng (`supabaseClient`, `time`, `tr`, `i18n.jsx`, `i18nV2`, `i18nDict`, `dialog`, `useEscapeKey`, `a11yForms`, `safeUrl`, `csv`, `qr`, `ics`, `searchText`, `siteSearch`, `sortByTime`); phân quyền (`permissions`, `editAccess.jsx`, `proposals`, `navConfig`); đăng nhập (`authOtp`, `otpGuard`, `authTotp`, `turnstile`, `loginWelcome`); dữ liệu (`profileApi`, `clubApi`, `internalApi`, `engagement`, `points`, `taskProgress`, `taskReminders`, `taskAuditApi`, `taskAuditCsv`, `mapPlaces`, `docEmbed`); ảnh và mạng xã hội (`cloudinary`, `socialUpload`, `socialUtil`, `socialImport`, `socialShare`); chiến dịch (`campaignForm`, `moneyInput`, `imageDescription`); trợ lý Bé Lửa (`chatText`, `chatKnowledge`, cả ba chạy được cả ở trình duyệt lẫn máy chủ Node); giao diện (`brand.jsx`, `brandHighlight`, `season`, `site`).

**`src/data/`:** dữ liệu mặc định khi Supabase trống (dữ liệu thật ghi đè): `clubConfig.js`, `introContent.js` (ba ngôn ngữ), `orgMembers.js` (nhân sự, **không** chứa mã số học sinh), `socialLinks.js`, `chatbotFaq.js` (kho câu hỏi thường gặp của Bé Lửa, ba ngôn ngữ), `seasons.js`, `campaigns.js`, `clubSchedule.js`, `internalTasks.js`, `clubDriveStructure.js`, `legal/{vi,en,zh,constants}.js`, `legalContent.js`, `mockTransactions.js`.

**`api/` (hàm máy chủ Vercel):**
- `chat.js`: proxy cho Bé Lửa (Groq), tự đọc dữ liệu công khai của Supabase bằng khóa anon, xem mục riêng bên dưới.
- `sync-statement.js`: đồng bộ sao kê từ Apps Script vào bảng `transactions`.
- `sync-social.js`: kéo bài mới từ Facebook (Graph API) và TikTok (RSS) vào `social_posts`. Chỉ nhận lời gọi từ chính trang web (kiểm tra Origin hoặc Referer như `api/chat.js`) hoặc từ cron mang `Authorization: Bearer <CRON_SECRET>`; mỗi bài giữ tối đa 20 ảnh.
- `extract-social.js`: cho quản trị, đọc bản xem trước công khai của link Facebook/TikTok (Open Graph, oEmbed), tải ảnh sang Cloudinary; Facebook hay chặn nên có thể một phần (`partial: true`).
- `translate.js`: gợi ý dịch vi/en/zh cho Ban Điều hành (Groq, kiểm tra quyền bằng `my_edit_scope`).
- `push-send.js`: gửi Web Push khi Ban Điều hành bấm gửi (cần khóa VAPID).
- `sitemap.js` và `calendar.js`: sơ đồ trang động và lịch `.ics` công khai, dựng bằng `src/lib/seoFeeds.js`.
- `og.js`: thẻ xem trước khi chia sẻ link chiến dịch; `vercel.json` chuyển user-agent bot (facebookexternalhit, Zalo, Telegram...) sang đây. Có `escapeHtml`, dùng khóa anon.

**`public/`:** `sw.js`, `theme-boot.js`, `manifest.json`, `robots.txt`, `sitemap.xml`, `images/` (logo, banner, `qr-momo.jpg`, `icons/`, `intro/`, `xmas/`). **Khác:** `scripts/run-tests.mjs`, `tests/*.test.mjs`, `.github/workflows/ci.yml`; `dist/`, `node_modules/`, `.test-build/` là thư mục sinh ra (đã trong `.gitignore`).

## Kiến trúc ứng dụng

### Định tuyến
Không dùng thư viện định tuyến. `App.jsx` đọc `window.location.pathname` và bảng `PATH_TO_ROUTE`: `/` (trang chủ), `/chien-dich` và `/chien-dich/<slug>` (mở thẳng chi tiết), `/thoi-khoa-bieu`, `/sao-ke`, `/ban-do-thien-nguyen`, `/mang-xa-hoi`, `/ve-ignisia`, `/noi-bo`, `/gioi-thieu`, `/trang-ca-nhan`, `/u/<username>` (hồ sơ công khai), `/chinh-sua-ho-so`, `/cai-dat-tai-khoan`, `/ung-ho-cua-toi`, `/bang-xep-hang`. Đường dẫn lạ hiện trang 404 (`NotFoundPage`). Link cũ dạng `#chien-dich` được chuyển qua `LEGACY_HASH_TO_PATH`. Chuyển trang bằng `history.pushState` rồi phát `popstate`. Thêm trang mới: `PATH_TO_ROUTE`, `PAGE_TITLES`, `PAGE_SEO_META`, `navConfig.js`, `public/sitemap.xml` và bản dịch tên trang.

### Tải lười, trạng thái, nguồn dữ liệu
- Trang nặng và hộp thoại (`SocialFeedV2`, `IntroPage`, `ProfilePage`, `InternalWorkspaceSection`, `CampaignDetailModal`, `CampaignEditorModal`, `IgnisiaChatbot`...) được `lazy()` trong `App.jsx`. Giữ cách này khi thêm thành phần lớn.
- Không dùng Redux. `App.jsx` giữ trạng thái chính; `engagement.js` là kho nhỏ dùng chung cho tim, số bình luận và người dùng hiện tại (`useSyncExternalStore`). `navConfig.js` là MỘT nguồn cho thanh trên, thanh bên và chân trang (`where: ['top','side','footer']`).
- Thứ tự ưu tiên dữ liệu: mặc định trong `src/data/*`, rồi bản sao ở localStorage (mở nhanh), rồi Supabase (nguồn thật, ghi đè hai lớp trước). Chưa cấu hình Supabase (`isSupabaseConfigured` false) thì web chạy với dữ liệu mặc định; đăng nhập cục bộ chỉ chạy ở `npm run dev`.

### Khóa lưu trên trình duyệt
`ignisia_ptnk_lang_v1` (ngôn ngữ); `ignisia_ptnk_club_config_v1`, `..._campaigns_v1`, `..._org_members_v2`, `..._club_schedule_v2` (bản sao localStorage để mở nhanh); `ignisia_ptnk_current_user_v1`, `..._internal_tasks_v1`, `..._internal_anns_v1` (sessionStorage); `ignisia_otp_guard_v1` (chặn nhập sai OTP, khóa băm); `ignisia_bot_ok` (qua cổng bot, nhớ 12 giờ); `ignisia_fx` (bật tắt hiệu ứng); `ignisia_chat_usage_v1`; `ignisia_social_sync_off` (sessionStorage, ngừng gọi sync khi máy chủ chưa cấu hình); `ignisia:social-draft:v1` và `ignisia:campaign-draft:v1:<new|edit:id>` (bản nháp); cùng vài đánh dấu nhỏ (`ignisia_pts_day`, `ignisia_task_reminder_hidden`, `ignisia_ptnk_read_notifs_v1`, `ignisia_oauth_welcome`, `ignisia_v2_local_hearts`). Không lưu bí mật, email thô hay dữ liệu nhạy cảm ở đây. Bản sao cấu hình phải đi qua `extractPublicClubConfig` (bỏ `adminEmails`, `memberAccessList`, `internalTasks`, `internalAnnouncements`).

## Biến môi trường

Biến tiền tố `VITE_` được đóng gói vào JavaScript gửi tới trình duyệt nên ai cũng đọc được: chỉ đặt thứ vốn công khai. Bí mật thật chỉ nằm trong `api/`, không bao giờ có tiền tố `VITE_`. Giá trị thật chỉ ở Vercel hoặc Supabase; trong file chỉ ghi tên biến.

| Biến | Dùng ở | Ghi chú |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | trình duyệt, `api/extract-social.js`, `api/og.js`, `api/chat.js` (khi chưa đặt biến riêng) | Khóa anon công khai; bảo vệ thật là RLS |
| `VITE_APPS_SCRIPT_URL` | trình duyệt | Nguồn sao kê dự phòng |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | trình duyệt, `api/extract-social.js` | Preset phải unsigned |
| `VITE_ADMIN_PASSWORD` | chỉ `npm run dev` | Vô tác dụng trong bản build; không đặt trên Vercel |
| `VITE_LOGIN_OTP` | trình duyệt | `off` để tắt tạm OTP email |
| `VITE_TURNSTILE_SITE_KEY` | trình duyệt | Chưa đặt thì cổng bot tự tắt |
| `GROQ_API_KEY` | `api/chat.js`, `api/translate.js` | Bí mật. Bé Lửa và nút "gợi ý dịch" của Ban Điều hành dùng chung |
| `CHAT_GUEST_SALT` | `api/chat.js` | Chuỗi ngẫu nhiên dài, dùng băm địa chỉ khách khi tính hạn mức Bé Lửa. Không đặt thì dùng `SUPABASE_URL` làm muối (yếu hơn) |
| `CLUB_PUBLIC_EMAIL` | `api/chat.js` | Email công khai của CLB, không bị che khi lọc thông tin cá nhân; để trống thì mọi email đều bị che |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `api/push-send.js` | Bí mật (khóa riêng). `npx web-push generate-vapid-keys`; `VAPID_SUBJECT` dạng `mailto:...`. Chỉ gửi khi Ban Điều hành bấm gửi |
| `VITE_VAPID_PUBLIC_KEY` | trình duyệt | Khóa CÔNG KHAI cùng cặp với khóa riêng ở trên; để trống thì ẩn nút bật thông báo đẩy, chuông trong web vẫn chạy |
| `VITE_RELEASE` | trình duyệt | Nhãn phiên bản ghi kèm nhật ký lỗi (tùy chọn) |
| `VITE_MAP_TILE_URL` | trình duyệt (`SlippyMap.jsx`) | Tùy chọn: địa chỉ ô bản đồ riêng, dạng `https://.../{z}/{x}/{y}.png`. Để trống thì dùng ô OpenStreetMap công cộng (có chính sách sử dụng, lượt xem lớn thì nên đổi) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` (hoặc dùng luôn `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) | `api/chat.js` | Máy chủ đọc dữ liệu công khai cho Bé Lửa bằng khóa anon. **Không bao giờ** dùng khóa service role ở đây |
| `APPS_SCRIPT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | `api/sync-statement.js` | Bí mật; khóa service role bỏ qua mọi RLS nên nguy hiểm nhất |
| `FB_PAGE_ID`, `FB_PAGE_TOKEN`, `FACEBOOK_RSS_URL`, `TIKTOK_RSS_URL`, `TIKTOK_HANDLE` | `api/sync-social.js` | Tùy chọn; token và đường dẫn RSS là bí mật |
| `ALLOWED_ORIGINS`, `ALLOW_QUERY_SECRET` | `api/chat.js`, `api/sync-statement.js` | Tùy chọn, xem `.env.example` |
| `SUPABASE_URL` (hoặc `VITE_SUPABASE_URL`), `SUPABASE_SERVICE_ROLE_KEY` | `scripts/backup-csv.mjs` | Chạy trên máy bạn qua `node --env-file=.env.local`. Chỉ đọc từ môi trường, script không in và không ghi khóa |
| `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | `scripts/sync-fb-cloudinary.mjs` | Chỉ script chạy trên máy bạn dùng, không đặt trên Vercel |

Build chạy được khi các biến `VITE_` để trống (CI làm đúng vậy). `.env*` nằm trong `.gitignore`; không bao giờ commit. `.env.example` (chỉ chỗ giữ chỗ) được phép commit và phải liệt kê đủ mọi biến mà `api/` và `src/` đọc: thêm biến mới thì thêm cả vào đó.

## Phân quyền

### Hai tầng, một nguyên tắc
- **Cơ sở dữ liệu (quyền thật):** ba cấp, kiểm bằng `is_club_member()`, `is_club_admin()` (và `is_club_lead()` từ đợt 6) trong các chính sách RLS. Khách (`public`) chỉ đọc phần công khai.
- **Giao diện (chỉ ẩn hoặc khóa nút cho khớp):** năm cấp, tính ở `src/lib/permissions.js`.

Khóa anon nằm trong JavaScript công khai nên ai cũng gọi thẳng được API Supabase. **Mọi tính năng ghi dữ liệu mới phải có chính sách RLS (hoặc RPC `security definer` tự kiểm quyền) trong `supabase/*.sql`**; chỉ ẩn nút là chưa đủ.

### Năm cấp ở giao diện (`TIER`)
- `guest`: chưa đăng nhập, chỉ xem phần công khai.
- `user`: có tài khoản, chưa thuộc CLB; bình luận, thả tim, hồ sơ, điểm, đăng ký hỗ trợ chiến dịch.
- `member`: thành viên CLB; vào Nội bộ, nộp bài, gửi đề xuất loại cho phép (hoạt động, ảnh hậu trường, bài "Tin từ CLB").
- `lead`: Trưởng hoặc Phó ban không thuộc Ban điều hành; sửa nội dung web bằng cách GỬI ĐỀ XUẤT.
- `admin`: Ban điều hành và Dev (email nằm trong danh sách quản trị); sửa trực tiếp, duyệt đề xuất.

`computeTier(currentUser, accessInfo, clubConfig)` quyết định cấp. `getUserAccessInfo` (trong `supabaseClient.js`) suy ra `isClubMember`, `isManager`, ban và vai trò từ `memberAccessList` trong cài đặt CLB và từ `orgMembers` (vai trò `president`, `vice president`, `head`, `vice head` là quản lý). Danh sách quản trị lấy từ bảng `club_access_config` (`admin_emails`, `member_access_list`) và từ RPC `my_edit_scope`. Từ Đợt 12 không còn biến `VITE_ADMIN_EMAILS` (biến `VITE_*` bị đóng gói vào mã gửi cho khách).

### Chế độ sửa và `EDIT_KINDS`
`editModeFor(tier, kind)` trả `direct` (sửa và lưu ngay, chỉ `admin`), `propose` (mở trình soạn, lưu thì gửi đề xuất chờ duyệt; `lead` với mọi loại `proposable`, `member` với loại `memberPropose`), `locked` (nút hiện kèm ổ khóa, bấm chỉ hiện giải thích) hoặc `hidden`. Các loại: `campaign`, `campaign_delete`, `schedule`, `schedule_edit`, `schedule_delete`, `hub`, `hub_delete`, `member`, `member_delete`, `campaign_photo`, `social_post` (đề xuất được), `social_embed`, `settings`, `access` (chỉ quản trị). Thành phần con dùng `useEditAccess()` (`mode`, `show`, `guard`, `atLeast`); riêng `App.jsx` dùng `useEditGuard(tier)`.

### Luồng lưu có phân quyền (`runEdit` trong `App.jsx`)
`runEdit(kind, { target, summary, payload, apply, failKind })`: `direct` gọi `apply()` (lỗi thì `failNotice(err, failKind)` và trả `false`, xong trả `true`); `propose` gọi `submitProposal` (bảng `proposals`) rồi báo "Đã gửi đề xuất"; `locked`/`hidden` gọi `guardEdit`. Cửa sổ nhập dựa vào giá trị trả về để quyết định đóng hay giữ lại. `failKind: 'keep'` dùng khi giao diện chỉ được cập nhật SAU khi máy chủ nhận (thông báo nói rõ "chưa có gì bị thay đổi, nội dung vẫn còn trong cửa sổ"). `runDelete` hỏi `confirmDialog` rồi mới gọi `runEdit`.

### Thêm một loại thao tác mới
1. Thêm khóa vào `EDIT_KINDS`. 2. Nếu đề xuất được: thêm nhãn ba ngôn ngữ vào `PROPOSAL_KIND_LABEL` (`proposals.js`) và nhánh áp dụng trong `applyProposal` của `App.jsx` (duyệt thì chạy chính hàm lưu có sẵn rồi mới đánh dấu "đã duyệt"). 3. Gọi qua `runEdit`/`runDelete`. 4. Viết RLS hoặc RPC trong file SQL mới (có rollback). 5. Thêm chữ ba ngôn ngữ và kiểm thử nếu có logic.

Trưởng hoặc Phó ban thuộc `EXECUTIVE` hay `WEB DEVELOPER` nhưng chưa có trong danh sách quản trị chỉ có quyền đề xuất; `needsAdminListWarning` nhắc ở phần Cài đặt truy cập.

## Đăng nhập và bảo mật

- **OTP email 2 bước** (`authOtp.js`): bước 1 kiểm tra email và mật khẩu bằng một client tạm KHÔNG lưu phiên (`passwordStepOfLogin`); bước 2 gửi mã 6 số qua email (SMTP Brevo trong Supabase), đúng mới tạo phiên thật (`verifyLoginOtp`). `otpGuard.js` khóa 5 phút sau 5 lần nhập sai, xin lại mã cách nhau 120 giây, tối đa 5 mã mỗi giờ; đó chỉ là lớp chặn thao tác dồn dập, chặn thật nằm ở giới hạn của Supabase. Đăng nhập Google không qua bước OTP. Tắt tạm bằng `VITE_LOGIN_OTP=off` rồi build lại.
- **TOTP cho Quản trị viên** (`authTotp.js`, `MfaGate.jsx`, `TotpSettingsCard.jsx`): từ khi chạy `dot-2-aal2.sql`, `is_club_admin()` chỉ trả `true` khi phiên ở mức `aal2` (đã nhập mã TOTP). **Đây là chốt chặn thật.** Không chạy `dot-2-aal2.sql` khi `dot-2-aal2-check.sql` chưa báo `has_totp = true` ở mọi dòng, nếu không sẽ tự khóa mình ngoài hệ thống; có `dot-2-aal2-rollback.sql`.
- **Cổng chống bot** (`BotGate.jsx`, `turnstile.js`): Cloudflare Turnstile, chỉ chạy khi có `VITE_TURNSTILE_SITE_KEY`. Nhớ kết quả 12 giờ, bỏ qua bot tìm kiếm và xem trước liên kết (Google, Facebook, Zalo...) để không mất SEO và ảnh chia sẻ, tự cho vào khi lỗi tải script hoặc quá 12 giây. Mã thông hành dùng một lần, hết hạn sau 5 phút. **Không thêm cách vượt qua hay bỏ qua cổng này.** Cổng mở web để vô hình (`interaction-only`); hộp thoại đăng nhập (`CaptchaSlot`) luôn hiện ô xác minh (`always`), Cloudflare vẫn tự quyết tự qua hay bắt tích; cần widget chế độ Managed.
- **`vercel.json`:** CSP (`default-src 'self'`; `script-src` gồm `self` và Turnstile; `img-src` chỉ cho đúng các nguồn ảnh đang dùng (`'self'`, `data:`, `blob:`, Cloudinary, Supabase, OpenStreetMap, Google Drive và `lh3.googleusercontent.com`, Facebook và TikTok CDN, `i.ytimg.com`, `media.clublist.scholarbridge.tech`; `tests/seo.test.mjs` báo lỗi nếu ai thêm lại `https:` tràn lan); `connect-src` gồm Supabase, Apps Script, Cloudinary; `frame-src` liệt kê rõ Google Maps, Facebook, TikTok, Drive, Docs, Canva, Figma), HSTS, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`. Không có script nhúng trong HTML nên mọi script phải là file riêng. Cần nhúng nguồn mới: thêm đúng tên miền vào `frame-src` hoặc `connect-src` và báo chủ dự án (rule 1). Sau deploy mà Console báo lỗi CSP thì xem đây đầu tiên.
- **Các lớp phòng thủ đừng làm yếu:** `safeUrl`/`safeEmbedUrl` cho link người dùng nhập; `csv.js` chống chèn công thức (`=`, `+`, `-`, `@`); `escapeHtml` trong `api/og.js`; nội dung chuyển khoản bỏ dấu, chỉ chữ và số, tối đa 30 ký tự; mã số học sinh không nằm trong mã nguồn (lấy qua RPC `org_member_student_ids`, cột `student_id` của `org_members`); `ErrorBoundary` để lỗi hiển thị không làm trắng cả trang.

## Cơ sở dữ liệu Supabase

### Các bảng
- `security.sql`: `campaigns` (dòng chính của chiến dịch), `club_settings` (một dòng `id = 'default'`, cột `config` JSON chứa cài đặt CLB, `campaignDetailsById`, bài nhúng cũ...), `club_access_config` (`admin_emails`, `member_access_list`), `club_schedule`, `club_internal_data` (khối JSON nội bộ cũ), `org_members`, `transactions` (sao kê, ghi bởi `api/sync-statement.js` bằng khóa service role).
- `social-v2.sql`: `comments`, `reactions`, `follows`, `profiles`, `social_posts`.
- `dot-10.sql` (Đợt 10): `site_content` (+ `site_content_drafts`, `site_content_history`), `faq`, `bot_notes`, `trusted_orgs`, `journey_entries`, `site_notices`, `push_subscriptions`, `client_errors`, `site_stats`, `admin_audit`, `deleted_items`, `chat_feedback`, `chat_usage`, `_dot10_backup` (bản lưu hàm `is_club_admin` cũ để hoàn tác); hàm `my_edit_scope`, `is_club_dev`, `chat_quota_take`, `stat_bump`, `donor_board`, `assign_transaction_campaign`, `restore_deleted_item`, `push_unsubscribe`. `dot-10b.sql`: mở rộng `follows` cho loại `campaign` (hàm `my_follows` có sẵn từ `social-v2.sql`), `campaign_qna`, `campaign_updates`; hàm `toggle_follow`, `follow_count`. `dot-10c.sql`: `newsletter_subscribers`; hàm `newsletter_subscribe`, `newsletter_unsubscribe`.
- `dot-3.sql`: `contribution_points` (đóng khóa, chỉ đi qua hàm). `dot-6.sql`: `club_tasks`, `task_submissions`, `club_announcements`, `proposals`, `campaign_signups`. `dot-7.sql`: `task_audit_log`. `dot-8.sql`: cột `social_posts.fb_comments` (bình luận Facebook hiện dưới bài). `dot-9.sql`: cột `social_posts.image_description` (mô tả ảnh của bài; mô tả ảnh của chiến dịch nằm trong `club_settings.config.campaignDetailsById`, không cần SQL).

### Thứ tự chạy
Nguồn đúng và đầy đủ về thứ tự (kể cả Đợt 11, Đợt 12, câu kiểm tra schema, hoàn tác) là `docs/THU_TU_CHAY_SQL.md`. Đoạn dưới đây là bản tóm tắt của các đợt đầu.

`security.sql`, `social-v2.sql`, `dot-1.sql`, rồi `dot-3.sql`, `dot-3-don-email-giu-cho.sql`, `dot-5.sql`, `dot-6.sql`, `dot-7.sql`, `dot-8.sql`, `dot-9.sql`. Đợt 2 (`dot-2-aal2*.sql`) là bước tăng bảo mật cho quản trị, chỉ chạy khi mọi quản trị viên đã bật TOTP. Đợt 10 chạy theo thứ tự `dot-2-aal2.sql`, `dot-10.sql`, `dot-10-seed.sql` (do `node scripts/gen-faq-sql.mjs` sinh từ `src/data/`, ĐỪNG sửa tay; `tests/seed.test.mjs` kiểm tra khớp), `dot-10b.sql`, `dot-10c.sql`. Hoàn tác theo thứ tự NGƯỢC (`dot-10c-rollback.sql`, `dot-10b-rollback.sql`, rồi `dot-10-rollback.sql`): chạy `dot-10-rollback.sql` trước sẽ lỗi vì các bảng của 10b/10c còn dùng hàm `stamp_updated()`. Không có file `dot-4`. Điều kiện từng đợt nằm ở đầu mỗi file và trong `HUONG_DAN.md`.

### Quy ước viết SQL mới
Chạy lại nhiều lần vẫn an toàn (`create table if not exists`, `create or replace function`, `drop policy if exists` rồi `create policy`); không xóa hay sửa dữ liệu cũ; có file `-rollback`; hàm `security definer` phải `set search_path` và tự kiểm quyền bên trong; không chứa bí mật hay email thật (dùng chỗ giữ chỗ như `ADMIN_EMAIL_1@example.com`, thay trực tiếp trong SQL Editor); đầu file ghi cách chạy, điều kiện, thứ không đụng tới, cách hoàn tác; "hôm nay" tính theo giờ Việt Nam (`_vn_today()`).

### Phía trình duyệt
Ghi dữ liệu thì `.select('id')` sau `update` hoặc `delete` để biết RLS có chặn không (quy ước 16). Gọi RPC qua các hàm bọc trong `src/lib/*Api.js` và bắt `isMissingSchemaError` (`PGRST202`, `PGRST205`, `42883`, `42P01`): chưa chạy SQL thì trả rỗng hoặc lùi về cách cũ (Nội bộ có chế độ "legacy" một khối JSON cho đến khi chạy `dot-6.sql`). Có thể tạo trước UUID ở trình duyệt (`newUuid()`) để biết khóa bài sau khi lưu.

## Chiến dịch và Workshop ấn phẩm

### Hai loại, một cửa sổ nhập
`itemType` là `'project'` (gây quỹ) hoặc `'merch_workshop'` (Workshop, ấn phẩm, merch). Hai loại dùng chung `CampaignSection`, `CampaignDetailModal`, `CampaignEditorModal`; Workshop thêm ngày giờ và địa điểm tổ chức (`eventDate`, `eventTime`, `eventAddress`), link form đăng ký (`registrationUrl`), khối bảng giá và gói ủng hộ. Workshop sắp diễn ra xếp lên đầu, đã qua xuống cuối.

### Dữ liệu nằm ở hai nơi
- Bảng `campaigns`: `id`, `title`, `code`, `category`, `location`, `goal`, `raised`, `supporters`, `days_left`, `image`, `summary`, `created_at`.
- `club_settings.config.campaignDetailsById[id]`: `itemType`, `endDate`, `eventDate`, `eventTime`, `eventAddress`, `registrationUrl`, `recipientOrg`, `recipientAddress`, `storyTitle`, `storyContent`, `contentBlocks`, `activities`, `expenseBreakdown`, `postReport`.

Lúc tải, `App.jsx` gộp `{ ...details, ...hàngTrongCampaigns }` (cột cơ bản thắng khi trùng khóa). Đừng thêm cột vào bảng `campaigns` cho trường chỉ để hiển thị; cho vào `details`. Dữ liệu có thể `null` (title, code, category, location, image, trường của `postReport`): code đọc chiến dịch phải coi trường chữ là có thể rỗng, dùng `String(v ?? '')` hoặc `tx(v)` (trong `CampaignSection.jsx` và `CampaignDetailModal.jsx`), không gọi `.trim()` trực tiếp trên dữ liệu thô.

### Số ngày còn lại
Có `endDate` (`YYYY-MM-DD`) thì số ngày tự tính theo giờ Việt Nam, tính cả ngày kết thúc, không bao giờ âm (`getDaysLeftFromEndDate`, `getCampaignDaysLeft` trong `time.js`). Không có thì dùng `daysLeft` nhập tay (không tự giảm). Đánh dấu "đã diễn ra" thì `daysLeft = 0` và bỏ `endDate`.

### Cửa sổ nhập (`CampaignEditorModal.jsx`)
Logic thuần được tách ra để kiểm thử:
- `campaignForm.js`: `buildFormFromCampaign` (trường chữ thành chuỗi, mảng lạ thành rỗng, tiền thành chuỗi có dấu chấm), `validateCampaignForm` (trả `{ errors, firstTab }`, mỗi lỗi `{ tab, vi, en, zh }`), `buildCampaignPayload(form, { id, now })` (mã chuyển khoản bỏ dấu, chỉ chữ và số, viết hoa, mặc định `IGNISIA`; thể loại mặc định "Cộng đồng"; địa điểm mặc định "TP. Hồ Chí Minh"; dòng chi tiêu thiếu tên hoặc tiền bị bỏ; báo cáo nghiệm thu chỉ tạo khi có nội dung).
- `moneyInput.js`: `parseMoneyInput` nhận `1500000`, `1.500.000`, `1,500,000`, `500k`, `2tr`, `1,5tr`, `2 triệu` (`null` nếu rỗng, sai hoặc âm; trần `MAX_MONEY` 999 tỷ), `formatMoneyInput`, `moneyHint`.

Hành vi bắt buộc giữ nguyên:
1. Biểu mẫu `noValidate`, không dùng `required` của trình duyệt (không báo được khi đang ở tab khác). Lỗi hiện khung đỏ `role="alert"`, tự chuyển về tab có lỗi đầu tiên, ô lỗi có `aria-invalid`.
2. `handleSubmit` bất đồng bộ: `await onSave(payload)`. `false` hoặc ném lỗi thì giữ cửa sổ, ghi bản nháp, báo lỗi; thành công thì xóa nháp rồi đóng.
3. Mã chiến dịch mới (`camp-<timestamp>`) sinh một lần khi mở cửa sổ (`newIdRef`) và dùng lại cho mọi lần bấm Lưu, nên lưu lại sau lỗi không bao giờ tạo bản trùng.
4. Bản nháp tự lưu sau khoảng 1 giây ngừng gõ (`ignisia:campaign-draft:v1:new` hoặc `:edit:<id>`). Đóng bằng Esc, Hủy hay X khi đang sửa dở sẽ hỏi lại; mở lại có "Khôi phục / Bỏ nháp", không tự ghi đè.
5. Ô tiền là `type="text"`, `inputMode="numeric"`, rời ô thì định dạng lại và hiện số đã hiểu. Tải nhiều ảnh: ảnh thành công được giữ, ảnh lỗi báo riêng; ảnh được thu nhỏ (`POST_IMAGE_OPTS`).

### Lưu chiến dịch (`applySaveCampaign`)
Thứ tự có chủ ý để lỗi giữa chừng không để dữ liệu nửa vời: (1) đọc cấu hình MỚI NHẤT của `club_settings`, chỉ thay `campaignDetailsById[id]` rồi `upsert` (không đè thay đổi người khác vừa lưu); (2) `upsert` dòng vào `campaigns`; (3) CHỈ SAU ĐÓ mới cập nhật trạng thái cục bộ (`setRawCampaigns`, `setClubConfig` dạng hàm). Không cập nhật lạc quan. Lỗi ở bước 1: chưa ghi gì. Lỗi ở bước 2: phần chi tiết thừa vô hại, lưu lại ghi đè cùng mã. `handleSaveCampaign` dùng `failKind: 'keep'`.

### Thêm một trường mới cho chiến dịch
Sửa lần lượt `EMPTY_FORM`, `buildFormFromCampaign` (chịu `null`), `validateCampaignForm`, `buildCampaignPayload`, `CampaignEditorModal` (nhãn ba ngôn ngữ), `details` trong `applySaveCampaign`, nơi gộp khi tải, phần hiển thị (dùng `tx()`) và kiểm thử; chỉ khi bắt buộc là cột thật mới viết SQL mới (có rollback).

### Quyên góp và đăng ký
`DonateModal` tạo mã VietQR và nội dung chuyển khoản (có mã ủng hộ cá nhân `IGN` + 6 ký tự để được cộng điểm). Đăng ký hỗ trợ qua RPC `signup_campaign`, quản trị xác nhận bằng `admin_confirm_signup`. `raised` và `supporters` do quản trị nhập; `txMatchesCampaign` ghép giao dịch sao kê với chiến dịch.

## Bảng tin mạng xã hội

### Tab và dữ liệu
`SocialFeedV2.jsx` có các tab Tất cả (mặc định), Bài viết Facebook, Video Facebook, TikTok và "Tin từ CLB" (bài đăng thẳng trên web, `platform = 'native'`); `socialTabForPlatform(platform)` quyết định bài thuộc tab nào. Bảng `social_posts`: `id` (uuid, trình duyệt được phép tự tạo bằng `newUuid()`), `platform` (`facebook_post`, `facebook_video`, `tiktok`, `native`), `source_url` (duy nhất), `title`, `content`, `images` (jsonb), `thumbnail_url`, `author_*`, `posted_at`, `imported`, `status` (`published`, `pending`, `hidden`), `author_id` (trigger `social_posts_set_author` gán). RLS: quản trị làm mọi việc; thành viên chỉ thêm bài `native` ở trạng thái `pending` (ràng buộc `social_posts_native_check`); người xem chỉ thấy `published`.

### Khóa bài (tim và bình luận gắn vào đây)
`socialPostKey(post)` = `'u' + fnv1a(normalizeSourceUrl(url))` nếu có link, ngược lại `String(id)`. `normalizeSourceUrl` bỏ rác theo dõi nhưng **giữ** tham số định danh bài (`v`, `story_fbid`, `id`, `fbid`, `set`); lỗi cũ là cắt mất `?story_fbid=...` làm nhiều bài Facebook trùng khóa. Không đổi cách tính khóa, nếu không tim và bình luận cũ mất.

### Soạn bài và thêm từ link
- `SocialComposer.jsx` ("Tin từ CLB"): tự lưu nháp (`ignisia:social-draft:v1`, 600 ms), khung chữ tự giãn, Ctrl/Cmd+Enter để đăng, dán hoặc kéo thả ảnh, ảnh đầu là ảnh bìa, nút "Đưa lên đầu". Quản trị đăng thẳng, thành viên gửi chờ duyệt.
- `SocialPostEditor.jsx` ("Thêm từ link", sửa bài): dán link rồi "Lấy tự động" (`api/extract-social.js`), hoặc dùng bookmarklet, hoặc dán tay chữ và ảnh. Hỏi lại khi đóng lúc đang sửa dở. Cập nhật dùng `.update().eq().select('id')` và báo lỗi nếu không dòng nào đổi. Link trùng (`23505`) hiện nút "Mở bài đã có"; có ánh xạ lỗi rõ cho `23514`, thiếu schema, `42501`.
- Sau khi lưu, `handleSaved` tải lại danh sách, đặt `focusKey` để chuyển đúng tab và cuộn tới bài, rồi báo kết quả (đã đăng, chờ duyệt, thiếu chữ hoặc ảnh, ảnh còn là link tạm...).

### Lấy đủ chữ và ảnh từ Facebook
Facebook chặn máy chủ đọc bài nên `api/extract-social.js` thường chỉ lấy được một phần. Cách chắc chắn là chạy trong trình duyệt của người dùng (đã đăng nhập Facebook):
- **Bookmarklet** (`BOOKMARKLET_CODE`, `src/lib/socialImport.js`): đọc DOM thật (hộp thoại hoặc `article`), tự bấm "Xem thêm", lấy chữ ở `data-ad-rendering-role="story_message"` hoặc khối chữ dài nhất, gom ảnh `fbcdn`/`scontent`/`tiktokcdn` rộng từ 200 px (bỏ emoji, ảnh đại diện, `rsrc.php`, trùng tên tệp), chép JSON `{v:2,url,title,content,images,host}` vào bộ nhớ tạm (có `prompt` dự phòng). Ràng buộc của mã (có kiểm thử khóa): một dòng, ES5, chỉ ASCII, không `%`, không `//`, không backtick, hợp lệ với `new Function()`, dưới 4.000 ký tự.
- `parseImportPayload` nhận JSON bookmarklet (chấp nhận rác trước và sau JSON) hoặc chữ thường; giới hạn 5.000 ký tự chữ, 140 tiêu đề, 20 ảnh, chỉ `https`; JSON hỏng trả `bad_json`.
- Ảnh Facebook hết hạn sau vài ngày nên `rehostImages` chép sang Cloudinary khi lưu (3 luồng, có tiến trình, ảnh lỗi viền vàng); `isTemporaryImageUrl` nhận biết link sẽ hết hạn.
- Dự phòng: dán chữ, dán ảnh bằng Ctrl+V, dán danh sách link ảnh (mỗi dòng một link). Hướng dẫn: `docs/HUONG_DAN_BANG_TIN.md`. Hướng tự động hoàn toàn là Graph API với mã truy cập của Trang (`api/sync-social.js`); mã chỉ ở biến môi trường Vercel.

### Thành tích, dòng thời gian và tự cập nhật
- Đầu trang: `SocialProfiles.jsx`. Số liệu ở `SOCIAL_STATS` (`src/data/socialLinks.js`, từ ảnh chụp, có `asOf`; hai nền tảng chặn máy chủ nên không tự lấy được). Ảnh đại diện mùa đông `SOCIAL_PROFILES` (`/images/xmas/logo-xmas`, bản `-160`, `-320`), bấm ra `https://www.facebook.com/ignisiaptnk` hoặc `https://www.tiktok.com/@ignisia.ptnk_`; thẻ bài Facebook và TikTok dùng cùng ảnh qua `ProfileAvatarLink`.
- Mục "Tất cả" chỉ có bài BIẾT ngày, mới nhất lên đầu (`sortTimelineDesc`, `socialTimeline.js`). Video TikTok lấy ngày từ mã video (`tiktokIdToIso`, 32 bit cao là giây Unix); link Facebook `pfbid` không biết ngày nên ở mục riêng, có ghi chú.
- Tự cập nhật: sau 1,5 giây rồi 5 phút một lần (tab đang hiện) trang gọi `requestSocialSync()` (`socialSyncClient.js`) tới `api/sync-social.js`, rồi tải lại danh sách im lặng (dữ liệu y hệt thì không vẽ lại, lỗi mạng không làm trống). Hàm chỉ THÊM bài mới (`on_conflict=source_url`, không ghi đè bài đã sửa), chép ảnh sang Cloudinary, chạy thật tối đa 5 phút một lần và 6 bài mỗi lần; chưa cấu hình thì trả `configured:false`. `normalizeSourceUrl` trong `api/sync-social.js` phải giống hệt bản ở `socialUtil.js` (có kiểm thử). Thêm cron vào `vercel.json` cần xin phép chủ dự án. Hướng dẫn thiết lập: `HUONG_DAN_BANG_TIN.md` mục 5.

### Hiển thị bài
- `PostCard` là `React.memo`, các hàm truyền xuống dùng `useCallback`; giữ để bảng tin không giật.
- Hiện đủ chữ; chỉ bài rất dài (`isVeryLongText`: hơn 1.500 ký tự hoặc 28 dòng) mới gập lại. `RichText` làm link và hashtag bấm được (`rel="noopener noreferrer nofollow ugc"`); `javascript:` và `data:` không bao giờ thành link (`linkifySegments`).
- `ImageGrid`: 1 đến 4 ảnh xếp lưới, từ 5 ảnh hiện thêm "+N"; ảnh hỏng báo "Ảnh không còn tải được"; bấm ảnh mở lightbox `fixed`.
- `VideoBlock` chỉ tải iframe khi bấm (`videoEmbedUrl` chỉ cho Facebook và TikTok đã có trong `frame-src`); không nhúng được thì hiện nút mở bài gốc.
- Không dùng `content-visibility: auto` cho thẻ bài: nó tạo vùng chứa bố cục làm hỏng lightbox `fixed` và cắt popup chia sẻ.
- Tải danh sách chống kết quả cũ (`loadSeq`); `banner` tự tắt sau 9 giây (lỗi thì giữ); xóa và đổi trạng thái kiểm tra `.select('id')`. Nút "Nhập tất cả bài cũ" (quản trị) chuyển bài nhúng cũ thành bài đăng, giữ tim và bình luận nhờ khóa bài theo đường dẫn.

## Sao kê, điểm, nội bộ và trợ lý

### Sao kê và đồng bộ
Nguồn là Google Sheets của CLB, xuất JSON qua Apps Script. `api/sync-statement.js` chạy cron `*/15 * * * *`, gọi Apps Script (hết hạn 15 giây), chuẩn hóa dòng (`transaction_id`, `tx_date`, `tx_type` là `IN` hoặc `OUT`, `sender`, `note`, `campaign`, `amount`, `receipt_url`), lọc trùng theo `transaction_id`, ghi bằng khóa service role, tối đa 5.000 dòng mỗi lần. Trigger cộng điểm trên giao dịch mới được bao bọc để mọi lỗi chỉ bỏ qua việc cộng điểm, **không bao giờ** làm hỏng đồng bộ sao kê; giữ nguyên nguyên tắc này khi thêm trigger trên `transactions`. `StatementSection.jsx` đọc `transactions`, dự phòng `VITE_APPS_SCRIPT_URL`; lỗi mạng thì giữ số liệu cũ, không xóa trắng bảng và không ghi giờ cập nhật giả; tìm kiếm không phân biệt dấu (`foldText`) và dùng `useDeferredValue`.

### Điểm đóng góp và hồ sơ
Quy tắc điểm (`dot-3.sql`, máy chủ tính, trình duyệt không tự cộng): đăng nhập 1 điểm mỗi ngày (giờ Việt Nam); ủng hộ 1 điểm cho mỗi 10.000 đồng, tối đa 100 điểm mỗi khoản, chỉ khi nội dung chuyển khoản có mã cá nhân `IGN` cộng 6 ký tự; quản trị cộng hoặc trừ thủ công từ -1000 đến 1000 kèm ghi chú. `VND_PER_POINT` và `MAX_POINTS_PER_DONATION` trong `points.js` phải khớp SQL. Bảng điểm đóng khóa, chỉ đi qua RPC (`my_points`, `leaderboard`, `record_daily_login`, `admin_award_points`...); tên và ảnh chỉ hiện trên bảng xếp hạng khi người đó bật "Công khai điểm" (mặc định tắt). Hồ sơ (`profiles`) công khai ở `/u/<username>`, sửa qua RPC (`set_my_username`, `set_my_avatar`, `save_my_profile`), theo dõi qua `toggle_follow`; bình luận lấy tên và ảnh từ hồ sơ qua trigger `comments_guard`. Tim và bình luận dùng `engagement.js` và `CommentThread.jsx`; khách bấm thì gọi `requestLogin()`.

### Không gian nội bộ
Chỉ thành viên (`accessInfo.isClubMember`) vào được. `InternalWorkspaceSection.jsx` rất lớn: sửa đúng khu vực cần sửa, không tách hay định dạng lại cả file. Công việc (`club_tasks`) có trạng thái `todo`, `in_progress`, `review`, `done`; bài nộp (`task_submissions`) duyệt bằng `review_task_submission`; mỗi bản ghi một hàng nên hai người sửa hai việc không ghi đè nhau; chưa chạy `dot-6.sql` thì App dùng cách lưu cũ. Nhắc hạn: `taskReminders.js` (`deadlineInfo` phân loại quá hạn, hôm nay, sắp tới trong 3 ngày, còn xa, đã xong, không hạn; `buildReminders` chỉ lấy việc của mình), hiện ở `TaskReminders.jsx`, ẩn được. Nhật ký làm việc (`dot-7.sql`, `task_audit_log`): trình duyệt chỉ ghi được 5 loại sự kiện thao tác qua `log_task_event()` (mở, bấm thoát, ở lại, xác nhận thoát, đóng tab đột ngột), giờ và thời lượng do MÁY CHỦ tính; nộp bài, duyệt, yêu cầu sửa, đổi link tài liệu do trigger ghi. Xuất CSV qua `taskAuditCsv.js` (giờ Việt Nam, nhãn đã dịch, chống chèn công thức).

### Trợ lý Bé Lửa (`api/chat.js`, `IgnisiaChatbot.jsx`)
Có ba lớp trả lời, theo thứ tự:
1. **Câu hỏi thường gặp (FAQ), chạy ngay trên trình duyệt** (`src/data/chatbotFaq.js`, hàm `matchFaq`): cách ủng hộ, sao kê, chiến dịch đang mở, tham gia CLB, liên hệ, giới thiệu, các ban, lịch sử... Không gọi AI, không tính vào hạn mức AI mỗi ngày. Chỉ trả lời khi câu hỏi khớp đúng MỘT mục, ngắn (tối đa 140 ký tự) và không nhắc tên hay mã một chiến dịch cụ thể; còn lại giao cho AI. Mỗi mục có đủ vi/en/zh, từ khóa viết thường, không dấu. Chỉ đưa vào FAQ những điều đã có thật trong code hoặc dữ liệu của web; thêm mục mới thì thêm cả kiểm thử trong `tests/chat.test.mjs`. Ba nút gợi ý nhanh (`QUICK_PROMPTS`) đều phải thuộc FAQ.
2. **AI (Groq) với kiến thức do máy chủ tự đọc.** `api/chat.js` đọc dữ liệu CÔNG KHAI từ Supabase bằng khóa **anon** (`src/lib/chatKnowledge.js`: `campaigns`, `club_settings` chỉ lấy `campaignDetailsById` và `scheduleAddressById` cùng vài thông tin CLB, `club_schedule`, `transactions` chỉ cột `tx_type` và `amount`, `org_members` chỉ trưởng/phó công khai, `social_posts` đã đăng). RLS tự chặn mọi bảng riêng tư; code còn chọn cột thủ công nên không bao giờ đọc `adminEmails`, `memberAccessList`, việc nội bộ, bình luận, hồ sơ cá nhân, tên người đóng góp. Nhớ tạm 60 giây (gộp các yêu cầu cùng lúc; đọc lỗi thì dùng bản cũ tối đa 15 phút). Ngữ cảnh gửi cho AI tối đa 4.500 ký tự: phần nền luôn có (hôm nay theo giờ Việt Nam, tài khoản quỹ, sao kê, chiến dịch đang mở, lịch sắp tới, kênh liên hệ) cộng phần mở rộng chọn theo từ khóa câu hỏi (nhân sự, các ban, lịch sử, giới thiệu, cách tham gia, việc đã làm, bài mới trên bảng tin, chiến dịch được nhắc tên kể cả đã đóng, chiến dịch đã kết thúc). Đọc được ít hơn 3 trong 6 nguồn, thiếu biến môi trường hoặc module lỗi thì lùi về dữ liệu trình duyệt gửi lên (`context`, như bản cũ), nên Bé Lửa không bao giờ sập vì phần này.
3. **Câu trả lời dự phòng** trong giao diện (`FALLBACK_REPLIES`, ba ngôn ngữ) khi máy chủ AI không phản hồi hoặc hết hạn mức AI hôm nay.

Phía máy chủ: prompt hệ thống nằm trong `api/chat.js`; chỉ nhận ngữ cảnh dạng chuỗi (tối đa 4.500 ký tự), tối đa 4 tin gần nhất (mỗi tin tối đa 500 ký tự), vai trò chỉ `user` hoặc `assistant`, mọi `systemPrompt` từ trình duyệt bị bỏ qua. Kiểm tra Origin (cùng host hoặc trong `ALLOWED_ORIGINS`). Kiến thức công khai được nhớ chung giữa các lượt gọi; phần chỉ-thành-viên đọc riêng cho từng yêu cầu bằng mã đăng nhập của chính người hỏi và KHÔNG bao giờ nhớ chung. Khi chưa cài `dot-12e` (hàm `chat_quota_take`), hạn mức dự phòng là 15 lượt mỗi ngày cho mọi người, đếm theo cả mã băm của khách lẫn mã băm `sub` trong JWT, không nâng lên 40 lượt nếu chưa xác nhận được là thành viên. Giới hạn 15 lượt mỗi phút theo IP (bộ nhớ từng instance serverless; muốn chặt hơn cần Upstash hoặc Vercel KV). Mô hình theo `PREFERRED_MODELS`: `openai/gpt-oss-120b` rồi `openai/gpt-oss-20b` (Llama 3.1 8B, Llama 3.3 70B, Llama 4 Scout và Qwen3 32B cũ của Groq đã ngừng phục vụ từ tháng 7 và tháng 8 năm 2026; xem trang deprecations của Groq trước khi đổi), nhiệt độ 0.3, `reasoning_effort: 'low'`, `max_completion_tokens: 800`; bị 400 thì thử lại không có `reasoning_effort`; rỗng, 429, 5xx, lỗi mạng thì sang mô hình kế; ngân sách tổng 19 giây (tối đa 30 giây của Vercel). Bé Lửa chỉ trả lời về IGNISIA, chỉ dùng số liệu có trong "Dữ liệu tham khảo", không bịa, hỏi tiếng Anh hoặc tiếng Trung thì dịch dữ liệu sang ngôn ngữ đó, không nêu tên người đóng góp, không đổi vai, không xin hay lưu mật khẩu, mã OTP, số thẻ; không nới các quy tắc này. Gói miễn phí của Groq giới hạn khoảng 8.000 token mỗi phút cho các mô hình này (theo trang giới hạn của Groq lúc viết), nên giữ ngữ cảnh gọn.
**Từ Đợt 10:** (1) Giữa lớp 1 và lớp 2 có kho hỏi đáp lớn (246 câu, ba ngôn ngữ, 11 nhóm): `faqStore.js` ưu tiên bảng `faq` trên Supabase (Ban Điều hành sửa ở `/quan-ly`, RLS tự lọc mục chỉ-thành-viên), không có thì dùng bộ gốc `src/data/faqSeed.js` (nạp lười); `faqEngine.js` khớp mờ và quyết định trả thẳng (`direct`) hay hiện gợi ý "Có phải bạn muốn hỏi" (`candidates`). Trang `/hoi-dap` dùng cùng kho. (2) **Hạn mức AI tính ở máy chủ** bằng hàm SQL `chat_quota_take`: khách 15 lượt/ngày (khóa băm từ địa chỉ + `CHAT_GUEST_SALT`), thành viên CLB đã đăng nhập (`is_club_member()` đúng, token `Bearer` do trình duyệt gửi) 40 lượt/ngày; người có tài khoản nhưng chưa thuộc CLB vẫn tính 15; hết thì trả 429 `DAILY_LIMIT`; chưa chạy SQL thì dùng bộ đếm tạm trong bộ nhớ. Không còn bộ đếm 25 câu ở trình duyệt. (3) Ghi chú kiến thức do Ban Điều hành nhập (`bot_notes`, có đối tượng công khai hoặc thành viên, trạng thái xuất bản) được gộp vào ngữ cảnh; bộ nhớ tạm của công khai và thành viên tách riêng, truy vấn luôn lọc `status = published` nên không lọt bản nháp. (4) Mọi tin nhắn được che email, số điện thoại, dãy số dài, mật khẩu, OTP (`redactSensitive` trong `chatText.js`) TRƯỚC khi gửi cho nhà cung cấp AI; email công khai của CLB đặt ở `CLUB_PUBLIC_EMAIL` thì được giữ. (5) Nút 👍 👎 ghi vào `chat_feedback` (đã che thông tin cá nhân, máy chủ tự dọn bớt); câu hỏi không khớp ghi vào thống kê ẩn danh (`faq_miss`) để biết cần viết thêm câu nào.
**Mô tả ảnh:** quản trị viên có thể nhập "Mô tả ảnh" (tối đa 300 ký tự, `src/lib/imageDescription.js`) cho bài đăng (cột `social_posts.image_description`, `dot-9.sql`; web chỉ ghi cột khi có mô tả nên chưa chạy SQL vẫn lưu được bài) và cho chiến dịch (`imageDescription` trong `campaignDetailsById`). Dùng làm chữ thay thế (`alt`) của ảnh bìa và để Bé Lửa trả lời về ảnh (máy chủ chỉ đọc chữ, không nhìn được ảnh).

## Đợt 10: nội dung sửa được, trang `/quan-ly` và các tính năng mới

Toàn bộ Đợt 10 CỘNG THÊM, không đổi nghĩa dữ liệu cũ. Chưa chạy SQL thì web vẫn chạy như trước: mọi chỗ đọc bảng mới đều có dự phòng bằng nội dung trong mã. Mọi chữ mới có đủ ba ngôn ngữ (`tests/i18nAudit.test.mjs` quét mọi lời gọi `tr(vi, en, zh)` và bắt thiếu bản dịch hoặc bản `zh` không có chữ Hán).

### Ai sửa được gì (`editScope.js`, `permissions.js`)
- Năm cấp ở giao diện không đổi (`guest`, `user`, `member`, `lead`, `admin`). Từ Đợt 10, `admin` gồm **Ban Điều hành và Ban Dev** (ban chính HOẶC ban phụ `org_members.secondary_department` là EXECUTIVE hoặc WEB DEVELOPER, khớp email đăng nhập) cùng email trong `club_access_config.admin_emails` cũ. Trưởng/Phó ban khác vẫn chỉ gửi đề xuất.
- Máy chủ là nguồn thật: RPC `my_edit_scope` trả `{org_editor, dev, legacy, admin_now, member}`; hook `useEditScope(email, mfaTick)` đưa vào `computeTier(..., scope)`. Chưa chạy SQL hoặc lỗi mạng thì scope là `null` và cách tính cũ giữ nguyên (không ai mất hay được thêm quyền ngoài ý muốn). `is_club_admin()` được viết lại bằng `create or replace` (bản cũ lưu trong `_dot10_backup` để hoàn tác).
- Chỉ Ban Dev (`scope.dev`, hàm `is_club_dev()`) thấy thẻ "Lỗi kỹ thuật" và đọc bảng `client_errors`.

### Nội dung sửa được tại chỗ
- Mỗi mục là một khóa trong `src/data/contentRegistry.js` (`recruit`, `intro.*`, `site.banner`, `site.maintenance`, `site.contact`, `home.manual`, `social.stats`, `sponsor.page`) với `base` là bản gốc trong mã. Bản sửa lưu ở `site_content` (JSON; kèm `site_content_drafts` và `site_content_history`).
- Đọc bằng `useContentValue(key, fallback)` (`contentApp.js`). `mergeSections` và `safeSection` (`contentCore.js`) gộp bản sửa với bản gốc và bỏ phần sai dạng nên web không bao giờ trống. `contentStore` nạp một lần, nhớ trong localStorage, cập nhật bằng Realtime hoặc làm mới mỗi 60 giây khi tab mở.
- Sửa bằng `<AdminEditButton contentKey="..." />` (nút ✏️, chỉ `admin` thấy) hoặc `openContentEditor(key)`. Nút "gợi ý dịch" gọi `api/translate.js` (Groq; máy chủ kiểm tra phiên đăng nhập là Ban Điều hành hoặc Dev); bản dịch chỉ điền vào ô, người sửa vẫn phải bấm Lưu.
- Thêm mục mới: khai báo trong `contentRegistry.js` (đủ nhãn ba ngôn ngữ), đọc bằng `useContentValue`, thêm kiểm thử trong `tests/content.test.mjs`. Số liệu nhập tay: `home.manual` được CỘNG vào số tự tính từ sao kê (`applyManualStats` trong `manualStats.js`); `social.stats` ghi đè số theo dõi Fanpage / TikTok kèm ngày cập nhật (`mergeSocialStats`).

### Trang `/quan-ly` (`ContentManagerPage.jsx`, `components/manage/`)
- Chỉ `tier === TIER.ADMIN` vào được (khác thì hiện `manage-denied`), có `noindex`. Mười một thẻ (mười hai với Ban Dev): Nội dung các trang, Câu hỏi thường gặp, Ghi chú cho Bé Lửa, Tổ chức tin tưởng, Hành trình, Thông báo, Bản tin, Hộp hỏi đáp, Nhật ký thay đổi, Thùng rác, Thống kê, và (Dev) Lỗi kỹ thuật. Danh sách thẻ ở `MANAGE_TABS` trong `lib/manageCore.js`; logic thuần (kiểm tra dữ liệu `cleanFaqRow`..., `formatAudit`, `summarizeStats`) cũng ở đó để kiểm thử. `data-testid` có dạng `manage-tab-<id>`.
- **Bảng `faq` và `trusted_orgs`: có từ một dòng trở lên thì web dùng bảng làm nguồn DUY NHẤT** (không trộn với bộ gốc). Vì vậy `/quan-ly` nhập bộ gốc vào bảng trước lần thêm hoặc sửa đầu tiên khi bảng còn rỗng.
- **Thùng rác 30 ngày**: trigger `trash_row` giữ bản sao vào `deleted_items` khi xóa `campaigns`, `social_posts`, `org_members`, `club_schedule`, `transactions`; khôi phục bằng RPC `restore_deleted_item`; không có nút xóa hẳn thủ công (tự dọn sau 30 ngày).
- **Nhật ký thay đổi** `admin_audit`: trigger `audit_row` (nội dung web, FAQ, ghi chú Bé Lửa, tổ chức, hành trình, hỏi đáp, cập nhật chiến dịch) và `audit_sensitive` (`org_members`, `club_settings`, `club_access_config`: chỉ ghi khi quyền, ban, vai trò hay danh sách truy cập đổi). Thao tác `ASSIGN` là gán giao dịch vào chiến dịch.
- **Xác nhận lại bằng OTP** (`askReauth`, `reauthCore.js`) trước thao tác nhạy cảm (đổi tài khoản ngân hàng, mã VietQR, xóa vĩnh viễn). Trung thực: đây là bước chống bấm nhầm và chống người dùng chung máy, chạy ở trình duyệt, KHÔNG phải rào chắn máy chủ; rào thật là RLS và TOTP `aal2`.

### Thông báo, theo dõi, Web Push
- `site_notices`: chuông ở thanh trên (`nav.notifTitle`). Quy tắc hiển thị nằm ở `notices.js`: thông báo chung và "chiến dịch mới" ai cũng thấy; cập nhật chiến dịch chỉ người đang theo dõi; thông báo riêng (`target_type = 'user'`) chỉ đúng người nhận (RLS lo, giao diện kiểm lại). Trigger tạo thông báo: chiến dịch mới, bài mới được đăng, cập nhật chiến dịch, câu hỏi được trả lời, có người theo dõi bạn. Ban Điều hành đăng thông báo tay ở thẻ Thông báo (có thể gắn một chiến dịch).
- Theo dõi: `FollowButton` (loại `user`, `club`, `campaign`), RPC `toggle_follow`, `follow_count`, `my_follows`; chưa chạy `dot-10b.sql` thì nút tự ẩn. Thẻ chiến dịch có nút theo dõi gọn, trang cá nhân có số người theo dõi.
- Web Push: bật trong chuông khi có `VITE_VAPID_PUBLIC_KEY`; đăng ký lưu ở `push_subscriptions`. **Chỉ gửi khi Ban Điều hành chủ động bật "gửi thông báo đẩy" lúc đăng thông báo**: `api/push-send.js` hỏi `my_edit_scope` bằng chính token của người gửi, giới hạn 6 lần mỗi 10 phút, tối đa 2.000 thiết bị mỗi lần; `webPush.js` mã hóa bằng module `crypto` của Node (không thêm thư viện). Thiếu khóa VAPID thì 503 `MISSING_VAPID`, chuông trong web vẫn chạy.
- Realtime cho tim và bình luận: `realtimeCore.js`, áp vào kho ở `engagement.js`.

### Bản tin (newsletter)
Form ở chân trang (`NewsletterForm.jsx`, ô bẫy `website` chống robot, ẩn khi chưa cấu hình Supabase) gọi RPC `newsletter_subscribe` (`lib/newsletter.js`). Danh sách ở `newsletter_subscribers` CHỈ Ban Điều hành đọc, xuất CSV và xóa được. **Web không tự gửi thư**: Ban Điều hành xuất CSV (có cột liên kết hủy dạng `https://<tên miền>/?huy-ban-tin=<mã>`, chỉ người còn đăng ký, chống chèn công thức) rồi tự gửi bằng BCC. `App.jsx` bắt tham số `?huy-ban-tin=` và gọi `newsletter_unsubscribe`.

### Số liệu, giao dịch, thống kê, lỗi
- Gán giao dịch vào chiến dịch: `StatementSection` (ô chọn `tx-assign`, chỉ admin) gọi RPC `assign_transaction_campaign` qua `assignCampaign.js`. `transactions.campaign` là TÊN (title) chiến dịch, mặc định `Quỹ chung IGNISIA`. Nội dung chuyển khoản giữ nguyên cách tạo cũ.
- Thống kê ẩn danh: `bumpStat(kind, key)` (`statsApp.js`) gọi `stat_bump`; loại hợp lệ `visit`, `search_miss`, `faq_miss`, `chat_ai`, `chat_faq`, `chat_limit`, `push_on`. Không cookie, không IP; cụm từ qua `redactSensitive`. Mỗi ngày mỗi loại tối đa 300 khóa riêng, tràn thì gộp vào `(khác)` để không ai làm phình bảng.
- Nhật ký lỗi cho Ban Dev: `errorLog.js` tự bắt lỗi JS, Promise bị từ chối và lỗi React; tối đa 8 lỗi mỗi phiên, bỏ lỗi trùng, lọc thông tin cá nhân; máy chủ giới hạn 60 lỗi mỗi phút (`client_errors_guard`). Kích hoạt trong `main.jsx` qua `errorLogApp.js`.
- Bảng người ủng hộ: RPC `donor_board`; tên bị che dạng "Nguyễn V** A" trừ người tự bật công khai trong hồ sơ; chưa có SQL thì tính ở trình duyệt và luôn che tên.

### Tìm kiếm, SEO, tên miền
- `siteSearch.js` và `fuzzy.js`: Ctrl+K, phím `/`, ô tìm trên thanh trên. Tìm theo từ, bỏ dấu tiếng Việt, hiểu chữ Hán, chỉ hiện kết quả từ 60% và có nhãn %. Nguồn gồm trang, chiến dịch, lịch, nhân sự, pháp lý, câu hỏi thường gặp, mục trang Giới thiệu, bài bảng tin, giao dịch (chỉ nội dung chuyển khoản và chiến dịch, KHÔNG tên người chuyển), tổ chức tin tưởng, hành trình.
- **Bốn nơi phải khớp nhau về trang nào được lập chỉ mục:** `public/sitemap.xml`, `public/robots.txt` (Disallow các trang riêng tư và trang đã `noindex`), danh sách trang trong `api/og.js`, và `PAGE_SEO_META` / `noindex` trong `App.jsx`. `tests/seo.test.mjs` bắt lệch (đã từng bắt `/bang-xep-hang` lệch).
- **Tên miền được gõ cứng ở bảy nơi:** `src/lib/site.js` (`SITE_ORIGIN`), `src/lib/seoFeeds.js` (`DEFAULT_ORIGIN`, dùng cho mã QR in ra và mã nhúng khi mở từ bản xem thử), `api/og.js` (`SITE_ORIGIN`), `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `public/sitemap.xml`, `public/robots.txt`, đuôi `UID` trong `src/lib/ics.js`. Mẫu bản tin `docs/mau-ban-tin-thang.html` cũng ghi link theo tên miền cũ. Đổi sang `ignisia-ptnk.org` thì sửa đủ bảy nơi và làm theo `docs/DOI_TEN_MIEN.md`.

### Kiểm thử Đợt 10
`npm test` có thêm `content`, `faq`, `fuzzy`, `chat`, `chatbrain`, `notify`, `seed`, `seo`, `i18nAudit`, `sqlSafety`. `sqlSafety.test.mjs` quét mọi `supabase/*.sql` (bảng mới phải bật RLS và thu quyền anon; hàm `security definer` phải có `search_path`; không chứa khóa bí mật) và quét cả repo tìm bí mật (chỉ cho phép dữ liệu mẫu trong `tests/`). Ngoài `npm test`, lần kiểm cuối của Đợt 10 còn chạy SQL trên PostgreSQL thật (`dot-10`, `dot-10b`, `dot-10c`, chạy lại nhiều lần và hoàn tác) và bộ kiểm giao diện bằng trình duyệt thật; hai bộ này nằm ngoài repo, được mô tả ở `docs/QA_UAT_DOT_10.md`.

## Đợt 12: kiểm tra số liệu, in ấn, nhà tài trợ, nhúng và bàn giao

Đợt cuối trước khi bàn giao. SQL của đợt này (`dot-12a-schema-sync`, `dot-12`, `dot-12a-bot-knowledge`, `dot-12b-sponsor`, `dot-12c-bot-questions`, `dot-12d-fund-lock`, `dot-12e-rate-limit`) và thứ tự chạy nằm ở `docs/THU_TU_CHAY_SQL.md`. Cách dùng từng tính năng nằm ở `docs/TINH_NANG_NANG_CAO.md`, `docs/THE_NHUNG.md`, `docs/BAN_TIN_HANG_THANG.md`. Quy trình nghiệm thu ở `docs/QA_UAT_DOT_12.md`.

### Số liệu chiến dịch chỉ hiện khi có nguồn
Số tiền hoặc số lượt ủng hộ không có nguồn (booklet, sao kê, bài đăng) bị bỏ khỏi bảng `campaigns` và `journey_entries` bởi `dot-12.sql`, và danh sách đối chiếu nằm ở `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md`. Thêm số mới thì ghi nguồn ở đó. `dot-12.sql` chỉ đổi dòng còn nguyên số seed cũ, không đè phần Ban Điều hành đã sửa.

### Bé Lửa
- `src/lib/botPrompts.js`: gợi ý nhanh theo thời điểm, nhận biết "chưa trả lời được", hiện hạn mức còn lại. `src/lib/clubQuestion.js`: gửi câu hỏi cho CLB vào bảng `club_questions` (`dot-12c`). Hàm `chat_quota_peek` chỉ xem hạn mức, không trừ lượt.
- Số điện thoại cá nhân đã bị bỏ khỏi kho hỏi đáp. Chỉ email chung đặt ở `CLUB_PUBLIC_EMAIL` không bị che.
- Tab **Giám sát** ở `/quan-ly` (`src/lib/monitorCore.js`): gom phản hồi 👎, tạo bản nháp ghi chú từ một phản hồi, xuất CSV câu hỏi gửi CLB. Tab **Lỗi kỹ thuật** chỉ Ban Dev thấy.
- `tests/botQuestions120.test.mjs` là bộ 120 câu do người viết mã tự soạn, chỉ để chống thụt lùi. Đừng coi tỷ lệ đạt của nó là số đo chất lượng thật.

### Khóa nơi nhận tiền
`src/lib/fundLock.js` và `supabase/dot-12d-fund-lock.sql`. Tài khoản quỹ và ảnh mã QR chỉ đổi qua hàm `set_fund_config` ở máy chủ, kèm OTP email còn mới (đọc mục `amr` của JWT), và chỉ năm người được phép (xét theo `org_members`, cộng bảng `fund_editor_emails`). Chưa chạy `dot-12d` thì web quay về cách lưu cũ. Kiểm tra bước OTP trên bản Preview trước khi gộp, vì phụ thuộc cấu hình đăng nhập của Supabase.

### Trang chiến dịch
Bốn tab, thanh **Ủng hộ** dính đáy trên điện thoại, hỏi đáp riêng từng chiến dịch (`src/lib/campaignFaq.js`, `CampaignFaqPanel.jsx`) và trạng thái dùng chung (`src/lib/campaignState.js`, tách ra để trang chủ không phải nạp cả danh sách chiến dịch). Tra cứu "Giao dịch của tôi" nằm ở trang Sao kê (`MyTransactionLookup.jsx`, `src/lib/myTransactions.js`), không cần đăng nhập và không gọi máy chủ. Chiến dịch có thể xuất `JSON-LD` (`src/lib/jsonLd.js`).

### In ấn: áp phích, báo cáo, giấy xác nhận
- Cơ chế chung ở `src/lib/printSheet.js` và `PrintSheet.jsx`: dựng tờ A4 vào `#print-sheet-root`, gắn lớp `printing-sheet` lên `<html>` rồi gọi hộp thoại in của trình duyệt. Không dùng thư viện PDF, nên chữ Việt và chữ Hán luôn đúng.
- Ba tờ in: `CampaignPoster.jsx` (`posterModel.js`), `CampaignReportSheet.jsx` (`campaignReport.js`), `VolunteerCertificateSheet.jsx` (`certificate.js`). Mỗi tờ phải **vừa đúng một trang A4 ở trường hợp xấu nhất**: nội dung dài được cắt theo hằng số trong file mô hình, và bài kiểm thử trình duyệt kiểm tra chiều cao tờ in.
- Mã QR và link trên giấy dùng `printOrigin(window.location.origin)`: chỉ nhận tên miền của CLB, bản Preview hay tên lạ thì dùng `DEFAULT_ORIGIN` trong `src/lib/seoFeeds.js`. Nhờ vậy tờ in ra từ bản xem thử không dẫn tới địa chỉ tạm.
- Mã tham chiếu trên giấy xác nhận **không phải chữ ký số**, chỉ giúp tra hồ sơ. Giấy chỉ có giá trị khi có chữ ký và dấu của Ban Điều hành.

### Nhật ký chi tiêu và hóa đơn đã che
`src/lib/receiptMask.js` và `ReceiptMasker.jsx`: trình duyệt vẽ ô đen vào điểm ảnh rồi xuất JPEG mới (không còn EXIF), ảnh gốc không bao giờ được tải lên. Web không tự nhận ra chỗ cần che nên bắt buộc tích xác nhận, và mọi thao tác đổi ô đen (thêm, hoàn tác, bỏ hết) đều xóa dấu tích đó. Mỗi khoản chi trong `expenseBreakdown` có thêm `date` (YYYY-MM-DD) và `receiptUrl` (https), được làm sạch bởi `cleanExpenseExtras`.

### Nhà tài trợ và tổ chức đồng hành
- `campaign.sponsors` (mỗi dòng `Tên | vai trò`, tối đa 12) **nằm trong `club_settings.campaignDetailsById`**, không đọc từ cột `campaigns.sponsors` (App chọn cột cụ thể, và cột này chỉ do `dot-12a-schema-sync` thêm cho đủ). Phần lọc `details` trong `applySaveCampaign` ở `App.jsx` phải liệt kê `sponsors`, nếu thiếu thì lưu chiến dịch sẽ làm rơi mất danh sách này.
- `src/lib/sponsorPages.js` và `SponsorProfilePage.jsx`: trang `/nha-tai-tro/<tên>` dựng từ `sponsors` đã nhập, không có bảng riêng. Chỉ nhập đơn vị đã đồng ý.
- `src/lib/crossLinks.js`: liên kết hai chiều giữa tổ chức và chiến dịch, **khớp theo tên**. Đổi tên một bên thì liên kết mất.
- Khung logo theo tông: `logoTone: 'dark'` trong `trustedOrgsSeed.js` hoặc mã trong `DARK_LOGO_IDS` ở `src/data/logoTones.js` (hiện còn trống, cần xem từng logo rồi đánh dấu). Logo nằm ở `public/images/orgs/`, thư mục này chưa có trong dự án: `node scripts/fetch-logos.mjs` tải về (chỉ là biểu tượng thu nhỏ), phải thay bằng logo gốc. Xem `docs/DOI_TAC_VA_LOGO.md`.

### Trình chiếu, thẻ nhúng, link mời
- `/trinh-chieu` (`SlideshowPage.jsx`, `slideshowModel.js`): tham số `?s=` (5 đến 30 giây), có `noindex`, không nằm trong menu hay sitemap.
- Thẻ nhúng `/nhung/chien-dich/<mã>`: `EmbedCampaign.jsx`, `embedCard.js`, `embedData.js`. `main.jsx` nhận ra `EMBED_MODE` và chỉ dựng thẻ, không dựng `App`, `BotGate` hay service worker. Chiều cao thẻ cố định (`EMBED_SIZE`), sửa giao diện thẻ phải giữ trong hằng số đó.
- Cho phép nhúng không nằm sẵn trong `vercel.json`. Bật bằng `node scripts/enable-embed.mjs --on` (logic ở `scripts/lib/embedHeaders.mjs`), rồi kiểm tra bằng `curl.exe -I` trên bản Preview. Đừng tự sửa `vercel.json` tay cho việc này (quy tắc 1).
- `src/lib/inviteRef.js`: `?ref=<tên đăng nhập>` được nhớ 30 ngày trên trình duyệt, gỡ khỏi thanh địa chỉ, và đi kèm `invited_by` khi đăng ký. Không có phần thưởng nào gắn với link mời.

### Tìm kiếm, sơ đồ trang, lịch, giới hạn tốc độ
- `api/sitemap.js` và `api/calendar.js` dùng `src/lib/seoFeeds.js`, đọc bằng khóa anon. Đường dẫn là `/api/sitemap` và `/api/calendar`, đường đẹp cần thêm rewrite trong `vercel.json` (chưa làm).
- `src/lib/rateLimit.js` và `supabase/dot-12e-rate-limit.sql`: bộ đếm dùng chung giữa các bản chạy serverless, gọi bằng khóa anon (`api/chat.js` không bao giờ cầm khóa service role). Chưa chạy `dot-12e` thì quay về bộ đếm trong bộ nhớ.
- Vercel Hobby giới hạn 12 hàm serverless, `api/` hiện có 9. Thêm hàm mới thì đếm lại.
- Cron `*/15` không hợp lệ ở gói Hobby, dự phòng là `.github/workflows/sync-statement.yml` (bật bằng biến kho `ENABLE_GH_SYNC=true`, bí mật `SITE_URL` và `CRON_SECRET`).

### Công cụ và kiểm thử
- `eslint.config.js`, `.prettierrc.json`, `playwright.config.js`, `e2e/`: các gói `eslint`, `@eslint/js`, `prettier`, `@playwright/test` đã nằm trong `devDependencies` của `package.json`, nên `npm install` là có đủ `npm run lint`, `npm run format:check` và `npm run e2e` (Playwright cần thêm `npx playwright install chromium` một lần). Mỗi lần đổi gói nhớ commit cả `package-lock.json` (CI dùng `npm ci`).
- `scripts/backup-csv.mjs` (lõi ở `scripts/lib/backupCsv.mjs`): sao lưu CSV bằng khóa service role đọc từ môi trường, xem `docs/SAO_LUU_HANG_TUAN.md`. Chế độ mặc định chỉ lấy dữ liệu công khai, `--with-private` mới thêm bảng có dữ liệu cá nhân. `supabase/giam-sat-7-ngay.sql` là các câu chỉ đọc để theo dõi bảy ngày đầu.
- `npm test` có thêm `botPrompts`, `botQuestions120`, `campaignReport`, `campaignSponsors`, `certificate`, `crossLinks`, `embedCard`, `embedHeaders`, `expenseLog`, `fundLock`, `inviteRef`, `jsonLd`, `monitorCore`, `posterModel`, `printSheet`, `rateLimit`, `receiptMask`, `seoFeeds`, `slideshowModel`, `sponsorInquiry`, `sponsorPages`, `wordDiff`, `workflows`, `backupCsv` và nhiều file khác. `sqlSafety.test.mjs` TỰ quét mọi `supabase/*.sql` (trừ bản hoàn tác, dữ liệu mẫu `*-seed.sql`, `giam-sat-7-ngay.sql` và `dot-2-aal2-check.sql`, có ghi lý do trong test), nên file SQL mới được kiểm tra RLS, `revoke`, `search_path` mà không cần khai báo thêm.
- Các bài kiểm thử trình duyệt (in A4, che hóa đơn, trình chiếu, thẻ nhúng, trình sửa) chạy ngoài repo, mô tả ở `docs/QA_UAT_DOT_12.md`. Con số tốc độ trong `docs/BAO_CAO_TOC_DO.md` là ước lượng bằng esbuild, không phải đo trên Vercel.

## Đợt 13: đối chiếu ngày, Gen và rà soát cuối

### Gen và ngày chiến dịch
- Mốc Gen đã đối chiếu với bài đăng Facebook và các booklet tuyển thành viên: Gen 1 từ 08/2023 đến 09/2024, Gen 2 từ 09/2024 đến 09/2025, Gen 3 từ 09/2025 đến 09/2026, Gen 4 từ 10/2026. Một nguồn duy nhất cho khoảng thời gian là `CAMPAIGN_GENS` và `inferCampaignGen` trong `src/lib/campaignFilter.js`; chiến dịch nào có `gen` riêng thì dùng `gen` đó, không thì suy ra từ ngày.
- Ngày chiến dịch phải khớp ở cả bốn nơi: `src/data/campaigns.js`, `src/data/journeySeed.js`, `src/lib/mapPlaces.js` và trang Giới thiệu (`introContent.js`). `tests/campaignDates.test.mjs` so khớp chúng với nhau và với `supabase/dot-13-doi-chieu-du-lieu.sql`; đổi một chỗ mà quên chỗ khác thì test báo.
- Sửa seed FAQ, nhật ký hành trình, ghi chú Bé Lửa xong phải chạy lại `node scripts/gen-faq-sql.mjs` (sinh `supabase/dot-10-seed.sql`). Dữ liệu đã nằm trong Supabase chỉ đổi khi chạy một file SQL có điều kiện như `dot-13-doi-chieu-du-lieu.sql` (chỉ sửa chỗ còn đúng giá trị seed cũ, không đè nội dung Ban Điều hành đã tự sửa; có `dot-13-rollback.sql`).
- Những ngày chưa kiểm chứng được và các sự kiện còn thiếu được liệt kê ở `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md`; xác nhận xong thì sửa tại đó rồi sửa dữ liệu.

## Tính năng học từ thiennguyen.app (12/2026, không cần SQL)

- `/dong-hanh` (`CompanionPage.jsx`, `companion.js`): soạn lời kêu gọi cho một chiến dịch đang mở. `?cd=<mã>` chọn sẵn chiến dịch. Lời kêu gọi và mục tiêu KHÔNG đưa vào link (tránh gắn chữ lạ lên trang CLB); link chỉ mang `?ref=`. Web chưa tách tiền theo người kêu gọi, trang nói rõ điều này.
- Lĩnh vực hỗ trợ (`campaignCauses.js`): trường `causes` của chiến dịch, bỏ trống thì suy ra từ tên và tóm tắt. Dùng ở bộ lọc danh sách, bản đồ (`MapCampaignBar.jsx`) và "Các chiến dịch khác" (`RelatedCampaigns.jsx`).
- Nhóm khoản chi (`expenseGroups.js`): trường `group` trong từng dòng `expenseBreakdown`; chưa dòng nào có nhóm thì không hiện phần tổng theo nhóm.
- Danh sách sự kiện dưới thời khóa biểu (`EventListPanel.jsx`, `eventList.js`). "Quan tâm" chỉ lưu trên trình duyệt (khóa `ignisia_saved_events_v1`), không có bộ đếm.
- Trang chủ có "Ủng hộ gần đây" (`RecentDonations.jsx`, tên luôn qua `maskName`, không có giao dịch thì ẩn); danh sách ủng hộ trong chiến dịch có tìm kiếm và phân trang (`CampaignDonorList.jsx`, `donations.js`, `Pager.jsx`, `pager.js`); cuối Bảng tin có `FeedHighlights.jsx`.
- Kiểm thử: `tests/supportTools.test.mjs`.

### Phần cần `supabase/dot-15-dong-hanh.sql` (chưa chạy thì tự ẩn hoặc lùi về cách cũ)
- Trang đồng hành của từng người: `/dong-hanh?ma=DHxxxxxx` (`companionApi.js`, `CompanionSaved.jsx`, `CompanionCard.jsx`, `CampaignCompanions.jsx`). Mã `DHxxxxxx` được `DonateModal` chèn vào nội dung chuyển khoản; số tiền do RPC `companion_list` cộng từ `transactions` lúc đọc, KHÔNG có trigger trên `transactions`. Lời kêu gọi chỉ công khai sau khi Ban Điều hành duyệt ở `/quan-ly`, thẻ "Trang đồng hành" (`CompanionsTab.jsx`); sửa lại thì về chờ duyệt, mã giữ nguyên.
- Đếm quan tâm sự kiện: `eventInterest.js`, RPC `toggle_event_interest` và `event_interest_state` (chỉ trả con số). Khách chưa đăng nhập vẫn lưu trên trình duyệt như cũ.

### Phần không cần SQL
- "Gần tôi nhất" trên bản đồ (`nearMe.js`): chỉ hỏi vị trí khi bấm nút, tính trên trình duyệt, không lưu và không gửi đi.
- `CauseShortcuts.jsx` (lĩnh vực ở trang chủ), `ClubImpact.jsx` (số đã làm và báo cáo ở trang Tổ chức & Nhân sự, số bằng 0 thì không hiện), sắp xếp người ủng hộ mới nhất hoặc nhiều nhất trong chi tiết chiến dịch.

## Đa ngôn ngữ, giao diện và mùa lễ

### Hai cách dịch cùng tồn tại
- **Code mới: `useTr()`** (`src/lib/tr.js`): `const tr = useTr(); tr('Lưu bài', 'Save post', '保存帖子')`. Thiếu bản dịch thì lùi về `en` rồi `vi`, không để trống. Đi kèm `timeAgo`, `compactCount`, `formatVnd`. Dùng cho cả thông báo lỗi, nhãn nút, `placeholder`, `aria-label`, `title`; không cần thêm gì vào `AUTO_PHRASES`.
- **Code cũ: bộ dịch DOM** (`i18n.jsx`, `i18nV2.js`): `TRANSLATIONS` (khóa `t('nav.statement')`), `AUTO_PHRASES` (tra nguyên câu), `DYNAMIC_PATTERNS` (regex cho câu có số hoặc tên). Sửa chữ trong code cũ thì sửa luôn mục `AUTO_PHRASES`, nếu không en và zh thành chữ Việt; câu bị chia bởi `<strong>` cần mục riêng cho mỗi đoạn.
- `i18nDict.js` (khoảng 150 KB) chỉ tải khi chọn en hoặc zh (`loadTranslationDict`); lúc chưa về, chữ giữ tiếng Việt rồi `LanguageProvider` dịch lại toàn trang. Bộ dịch bỏ qua `textarea`, `noscript`, vùng `translate="no"`; nội dung người dùng nhập không bị dịch.
- Meta (`description`, Open Graph) luôn tiếng Việt. Pháp lý ở `src/data/legal/{vi,en,zh}.js` phải cùng cấu trúc (`tests/i18n.test.mjs`). Trang Giới thiệu ở `introContent.js`, đủ ba ngôn ngữ. Tên riêng không dịch.
- Văn phong tiếng Việt tự nhiên, không cường điệu ("24/7", "100%", "tuyệt đối"). Tiếng Trung dùng chữ giản thể.

### Giao diện và thương hiệu
- Cam và trắng; phông `Be Vietnam Pro`. Màu thương hiệu là biến CSS "R G B" trong `src/index.css` (`--brand`, `--brand-ink`, `--o-50` đến `--o-950`), nên dùng được độ trong suốt (`bg-brand/30`) và tự đổi theo mùa.
- Chữ trên nền sáng dùng `text-brand` (`--brand-ink`, cam đậm, tương phản 5.2:1); nền tối dùng `text-brand-on-dark`. Không gõ cứng `#F97316`, `#FF6B2C`, `text-orange-500` cho chữ; không dùng nhóm `ignisia-*` (cố định, không đổi mùa) cho thành phần mới. Cam tươi trên trắng chỉ đạt 2,84:1: chỉ dùng cho nền, nút, viền. Chữ thường tối thiểu 4,5:1.
- Biểu tượng `lucide-react`. Hộp thoại có `role="dialog"`, `aria-modal`, nhãn, đóng bằng Esc (`useEscapeKey`); có nội dung đã gõ thì hỏi lại trước khi đóng. Kiểm tra ở rộng khoảng 360 px và cả ba ngôn ngữ; đừng thêm mục làm thanh điều hướng tràn.

### Mùa lễ
- `SEASONS`: Noel lặp mỗi năm 01/12 đến hết 24/01; Tết khai báo từng năm (hiện có Tết 2027: 25/01 đến hết 21/02/2027, mùng 1 là 06/02/2027; và Tết 2028: 25/01 đến hết 10/02/2028, mùng 1 là 26/01/2028). Giờ Việt Nam, hai mùa không chồng ngày.
- Bảng nằm ở **ba nơi giống hệt nhau**: `src/data/seasons.js`, `public/theme-boot.js`, `api/og.js` (giữa `SEASONS-TABLE-BEGIN` và `SEASONS-TABLE-END`); `tests/seasons.test.mjs` báo lỗi nếu lệch. **Mỗi năm phải thêm dòng Tết năm đó.** Tết 2029: mùng 1 là 13/02/2029, chưa thêm; khi thêm, sửa luôn bài kiểm thử "chưa khai báo Tết 2029", vì nó cố ý khẳng định ngược lại cho tới lúc đó.
- `public/theme-boot.js` gắn `html[data-season]` (`xmas`, `tet`) trước khi trang vẽ (CSP không cho script nhúng). Mã React chỉ ĐỌC (`currentSeason()`, `isXmasTheme()`, `isTetTheme()` trong `season.js`). `applySeasonTheme` chỉ để HIỂN THỊ, không bao giờ lưu kết quả vào cấu hình CLB.
- Xem thử: `?theme=xmas`, `?theme=tet`, `?theme=normal`, `?theme=auto`; linh vật `?mascot=noel` hoặc `?mascot=normal`.
- `SeasonFx.jsx` (tải trì hoãn bởi `DeferredSeasonFx.jsx`): tuyết, hoa mai và hoa đào, lửa. Phải tự dừng khi tab ẩn, khi có hộp thoại mở, khi bật giảm chuyển động; người dùng tắt bằng nút ở góc (khóa `ignisia_fx`). Ảnh Noel ở `public/images/xmas/`; muốn có ảnh Tết: `public/images/tet/`, điền `SEASON_ASSETS.tet` (`season.js`) và `SEASON_IMAGES` (`api/og.js`), thêm bản `-160`, `-320` vào `LOCAL_LOGO_VARIANTS`.

## PWA, hiệu năng và ảnh

- **Service worker** (`public/sw.js`): cache hiện là `ignisia-ptnk-static-v25`; tăng số khi phát hành lớn để thiết bị di động bỏ cache cũ (`activate` xóa cache khác tên). Không bao giờ cache: Supabase, `/api/`, Google Apps Script, Google Maps. HTML ưu tiên mạng, mất mạng dùng shell `/`. Tài nguyên tĩnh cùng nguồn lấy từ cache và cập nhật ngầm; tài nguyên khác nguồn (ảnh Cloudinary) KHÔNG do service worker xử lý vì `fetch()` của nó bị CSP `connect-src` chặn làm ảnh không hiện. `tests/assets.test.mjs` kiểm tra số phiên bản và mọi file trong `APP_SHELL` có thật.
- **`vercel.json`:** `/sw.js` không cache; `/assets/*` cache một năm, bất biến; `/images/*` cache một ngày kèm `stale-while-revalidate`. Thấy giao diện cũ sau deploy: Ctrl+F5 (điện thoại có thể phải mở lại hai lần).
- **Hiệu năng:** ảnh dưới màn hình đầu `loading="lazy"` và `decoding="async"`; ảnh Cloudinary qua `optimizeCloudinaryUrl(url, 'f_auto,q_auto,w_800')`; ảnh tải lên được thu nhỏ trong trình duyệt (`POST_IMAGE_OPTS`: cạnh dài 1920 px, chất lượng 0,86); giữ `lazy()` cho trang nặng, không import thư viện biểu đồ ở trang đầu; danh sách dài dùng `React.memo`, `useCallback`, `useDeferredValue`; video và iframe chỉ tải khi bấm.
- **Ảnh tĩnh:** ảnh Giới thiệu ở `public/images/intro/` (rule 4). Logo `logo-ignisia.jpg` có bản `-160` (dưới 15 KB) và `-320` (dưới 40 KB); `logo-ignisia.original.jpg` là bản gốc nặng, không nhúng vào trang; `qr-momo.jpg` không được sửa; `public/images/icons/` chứa biểu tượng PWA (`manifest.json` trỏ tới).
- **Cloudinary** (`src/lib/cloudinary.js`): `uploadImageToCloudinary(file, opts)` (hết hạn 60 giây), `uploadRemoteImageToCloudinary(url)` (thư mục `ignisia-ptnk/social`), `uploadErrorMessage(err, tr)` cho lỗi ba ngôn ngữ. Preset nên giới hạn định dạng, dung lượng, thư mục.

## Kiểm thử, triển khai, Git và cách làm việc

### Kiểm thử và CI
`npm test` chạy mọi `tests/*.test.mjs` (esbuild gói rồi `node --test`), không cần mạng, không đọc `.env`, không gọi Supabase. Nhóm hiện có: `seasons` (mùa lễ, ba bảng giống nhau, `?theme=`, ảnh chia sẻ), `tasks` (nhắc hạn, CSV nhật ký), `assets` (logo nhỏ, `manifest.json`, `index.html`, `sw.js`, `optimizeCloudinaryUrl`), `i18n` (từ điển, pháp lý đủ ba ngôn ngữ), `social` (bookmarklet, `parseImportPayload`, `normalizeSourceUrl`, `socialPostKey`, `rehostImages`, hàm tiền, hàm dựng chiến dịch), `content` (nội dung sửa được), `faq`, `fuzzy`, `chat`, `chatbrain` (kho hỏi đáp, khớp mờ, hạn mức, che thông tin cá nhân), `notify` (thông báo, theo dõi, push, bản tin, số liệu nhập tay, gán giao dịch), `seo`, `i18nAudit`, `sqlSafety`, `seed`, `socialSync` (dòng thời gian, mã ngày TikTok, `api/sync-social.js` với mạng giả). Thêm kiểm thử: `tests/<tên>.test.mjs`, dùng `node:test` và `node:assert`, import từ `../src/...`; logic thuần (ngày, lọc, đọc số, dựng dữ liệu, xuất file) bắt buộc có kiểm thử; không phụ thuộc đồng hồ thật (truyền `now`). `npm run build` là xác nhận cuối cho cú pháp và import. CI (`.github/workflows/ci.yml`: Node 20, `npm ci`, `npm test`, `npm run build`, biến `VITE_` để trống) phải xanh. Môi trường của Claude thường không có mạng để cài thư viện nên có thể không chạy được `npm run build`: nói rõ và nhờ chủ dự án chạy.

### Triển khai
Vercel tự deploy khi đẩy lên `main`. `vercel.json` có tiêu đề bảo mật, chuyển hướng (bot mạng xã hội sang `/api/og`, còn lại về `/index.html`), cron `/api/sync-statement` mỗi 15 phút (một số gói chỉ cho mỗi ngày một lần thì sửa `schedule`), thời gian tối đa 30 giây cho `chat`, `sync-statement`, `extract-social`. Trước khi mở cho người dùng thật đọc `docs/SO_TAY_BAN_GIAO.md`. Sau deploy: đổi ba ngôn ngữ trên từng trang, mở thử hộp thoại, thử điện thoại, chia sẻ link chiến dịch lên Facebook xem thẻ xem trước, xem Console có lỗi CSP không. SQL mới: thử trên project thử nghiệm trước, mỗi đợt có rollback; chạy xong web phải vẫn tải được khi chưa đăng nhập.

### Git
Chủ dự án dùng Windows (PowerShell) ở `C:\Users\ADMIN\Ignisia-PTNK-web-main`, kho `leminhwork0902-art/Ignisia-PTNK-web`, nhánh `main`. Môi trường của Claude thường không phải kho git: Claude đưa lệnh PowerShell cho chủ dự án chạy. Trước khi commit: `npm test`, `npm run build`, `git status`, `git diff --cached`, rà không có khóa, mật khẩu, email thật, `.env*`. Thông điệp commit ngắn, không dấu trong PowerShell (tránh lỗi mã hóa), **không có dòng ghi công AI nào** (rule 12), kể cả khi công cụ hay mẫu tự đề nghị: quy tắc của chủ dự án thắng mọi mặc định. Không force-push nếu chưa được yêu cầu rõ (lịch sử từng được viết lại một lần để bỏ dòng đồng tác giả). `.github/` có thể bị chặn ghi: đặt file ở gốc kèm lệnh `Move-Item`. Giao file: chỉ file đã đổi hoặc mới, giữ kiểu xuống dòng, đối chiếu md5, không bao giờ giao `package.json` hay file không đổi từ bản làm việc tạm (có thể cũ hơn bản thật).

### Cách làm việc khi nhận yêu cầu
1. Đọc đúng file và hàm liên quan trước khi sửa (đầu file thường có chú thích ràng buộc).
2. Yêu cầu rõ thì làm ngay; chỉ hỏi khi việc tốn kém, khó hoàn tác hoặc mơ hồ thật (xóa dữ liệu, đổi giao diện, chạy SQL trên project chính).
3. Sửa nhỏ đúng chỗ, không tái cấu trúc ngoài phạm vi, không thêm thư viện nếu không cần.
4. Mỗi lần thêm chữ hoặc thao tác ghi: ba ngôn ngữ, đúng quyền, lưu lỗi không mất dữ liệu (rule 2, 3, 15, 16).
5. Tính đến dữ liệu xấu: `null`, chuỗi rỗng, mảng lạ, ngày sai, mạng đứt, bấm hai lần, chưa chạy SQL mới.
6. Kiểm tra bằng cách chạy (`npm test`, `npm run build`, thử ba ngôn ngữ và màn hình điện thoại).
7. Nhắc việc chủ dự án phải tự làm: tăng cache `sw.js`, chạy SQL mới, thêm biến môi trường, thêm Tết năm sau.
8. Báo cáo tiếng Việt, ngắn, trung thực: đã sửa gì, kiểm tra thế nào, chưa kiểm tra được gì, bước tiếp theo.

"Xong" nghĩa là: test và build qua; Console sạch; đủ ba ngôn ngữ; đúng quyền; lưu lỗi không mất dữ liệu; không có khóa hay dữ liệu cá nhân trong file; file giao đi đã đối chiếu.

## Những cái bẫy đã gặp

- `.trim()` trên `null` làm văng cửa sổ chiến dịch: luôn ép về chuỗi trước.
- Lưu chiến dịch bằng `clubConfig` cũ trong bộ nhớ từng ghi đè cấu hình người khác vừa lưu; phải đọc bản mới nhất, chỉ thay phần của mình, chỉ cập nhật giao diện sau khi lưu xong.
- RLS chặn `update` hoặc `delete` thì trả 0 dòng, không có lỗi: dùng `.select('id')` rồi kiểm tra.
- `required` của trình duyệt không báo ở tab đang ẩn (bấm Lưu mà im lặng): dùng `noValidate` và tự kiểm tra. `type="number"` không nhận "1.500.000": dùng `parseMoneyInput`.
- Ảnh Facebook hết hạn: chép sang Cloudinary khi lưu. Đổi `socialPostKey` hay làm `normalizeSourceUrl` cắt mất tham số định danh sẽ làm mất tim và bình luận.
- `content-visibility` làm hỏng lightbox `fixed`; đừng dùng cho thẻ chứa popup.
- Màu gõ cứng không đổi theo mùa và làm tụt tương phản. Bảng mùa lệch ba nơi, hoặc thêm Tết mới mà quên sửa bài kiểm thử "chưa khai báo Tết 2029", làm CI đỏ.
- Quên tăng cache `sw.js` thì điện thoại vẫn thấy giao diện cũ. Nhúng miền mới bị CSP chặn: thêm vào `frame-src` hoặc `connect-src` ở `vercel.json` (xin phép chủ dự án).
- Giao file LF vào chỗ CRLF làm `git diff` báo đổi cả file. Bản làm việc tạm có thể cũ hơn bản thật.
- Cron 15 phút có thể bị gói Vercel từ chối: kiểm tra gói trước khi trách mã. Trigger trên `transactions` không bao giờ được làm hỏng đồng bộ sao kê.
- Bảng `faq` hoặc `trusted_orgs` có dòng nào là web chỉ dùng bảng đó: xóa hết dòng thì web quay về bộ gốc, còn xóa bớt thì mục gốc tương ứng cũng biến mất. Muốn khôi phục bản gốc thì chạy lại `dot-10-seed.sql` (không ghi đè phần đã sửa).
- `dot-10-seed.sql` do `scripts/gen-faq-sql.mjs` sinh ra; sửa `src/data/faq/*` mà quên sinh lại thì `tests/seed.test.mjs` đỏ. Chạy `node scripts/gen-faq-sql.mjs` (có `--check` để chỉ kiểm tra).
- Hoàn tác `dot-10-rollback.sql` trước 10b/10c sẽ lỗi: hoàn tác theo thứ tự ngược.
- Thêm trang công khai hay riêng tư mới: nhớ cập nhật cả sitemap, robots, `api/og.js` và `noindex` trong `App.jsx` (`seo.test.mjs` sẽ báo nếu lệch).
- `innerText` trong kiểm thử giao diện bị CSS viết hoa; dùng regex không phân biệt hoa thường. Ô bẫy chống robot của form bản tin phải được đặt bằng setter giá trị gốc thì React mới nhận.
- Đừng import module có `lucide-react` vào test của `npm test` (esbuild coi thư viện là ngoài, test không chạy được): tách logic thuần ra file `lib/` riêng.
- Không bao giờ để Web Push tự gửi: chỉ `api/push-send.js` gửi, và chỉ khi Ban Điều hành bấm. Khóa VAPID riêng chỉ ở Vercel.
- `window.confirm`, `alert`, `prompt` bị i18n bọc lại: dùng `dialog.js`. Hộp thoại thông báo nằm trên cửa sổ chỉnh sửa: đóng thông báo ("Đã hiểu") rồi mới thao tác tiếp.
- Tờ in A4 (áp phích, báo cáo, giấy xác nhận) chỉ đúng một trang khi nội dung bị cắt theo hằng số: thêm một mục dài vào tờ in mà quên cắt thì tờ tràn sang trang hai. Kiểm tra bằng trình duyệt thật ở trường hợp nội dung dài nhất.
- Mã QR in ra phải dùng `printOrigin`, không dùng thẳng `window.location.origin`, vì bản Preview của Vercel có địa chỉ tạm.
- `campaign.sponsors` chỉ sống trong `club_settings.campaignDetailsById`. Thêm trường mới cho chiến dịch mà quên đưa vào phần lọc `details` ở `applySaveCampaign` thì trường đó rơi mất ở lần lưu kế tiếp.
- Thẻ nhúng cao đúng `EMBED_SIZE.height`: thêm chữ hay ảnh vào thẻ mà không đo lại thì thanh cuộn xuất hiện trong khung của web khác.
- Bản sao lưu CSV "công khai" không được chứa họ tên, lớp, tiểu sử nhân sự hay bảng thông báo (có thông báo riêng từng người). Thêm bảng vào `backupCsv.mjs` thì quyết định nó thuộc nhóm công khai hay `--with-private`.
- Ảnh logo đối tác tải bằng `fetch-logos.mjs` có thể là logo của nền tảng khác (ví dụ biểu tượng Facebook cho ELVIA). Nhìn tận mắt từng logo trước khi đưa lên.
- Module chạy cả trong Node (`seoFeeds.js`, `rateLimit.js`, `backupCsv.mjs`) phải import bằng đuôi `.js` hoặc `.mjs`, không được kéo `lucide-react` hay React vào.
- Tách khóa: `api/` chỉ dùng khóa anon cho việc đọc công khai và giới hạn tốc độ. Khóa service role chỉ có ở `api/sync-statement.js` và trong script chạy trên máy chủ dự án.

- Tailwind v3: các cỡ chữ từ `text-4xl` trở lên mang theo `line-height` riêng và quy tắc `sm:text-5xl` ghi đè `leading-tight`, nên tiêu đề tiếng Việt nhiều dấu dễ dính dòng. `tailwind.config.js` đã đặt lại `fontSize` với giãn dòng đủ rộng; khi viết tiêu đề lớn mới vẫn nên đặt `leading-[1.2]` trở lên.
- `whitespace-nowrap` trên thanh điều hướng bị các bảng thả xuống bên trong thừa hưởng, làm chữ tràn khỏi khung; bảng con luôn đặt `whitespace-normal` và `max-w-[calc(100vw-1.5rem)]`.

## Phụ lục. Danh sách kiểm tra trước khi đẩy

- [ ] `npm test` xanh, `npm run build` qua.
- [ ] Chữ mới đủ `vi`, `en`, `zh`; thao tác ghi mới có RLS hoặc RPC kiểm quyền và `.select('id')`; lưu lỗi giữ nội dung; `null` không làm văng; chưa chạy SQL mới web vẫn chạy.
- [ ] Không có khóa, mật khẩu, email thật, `.env*`, mã số học sinh (`git diff --cached`); không đổi cam/trắng, `vercel.json`, `api/sync-statement.js`, `api/chat.js`, cổng bot.
- [ ] Màu dùng lớp `brand`/`orange`; xem thử `?theme=xmas` và `?theme=tet`; giữ kiểu xuống dòng; chỉ đẩy file đã đổi.
- [ ] Đợt 10 trở đi: thêm trang mới thì sửa đủ sitemap, robots, `api/og.js`, `noindex`; thêm biến môi trường thì thêm vào `.env.example`; thêm bảng SQL thì RLS bật, anon bị thu quyền, có file `-rollback`, `sqlSafety.test.mjs` xanh.
- [ ] Đợt 12 trở đi: thêm tờ in thì kiểm tra vừa một trang A4 ở nội dung dài nhất; thêm bảng vào sao lưu thì xếp đúng nhóm công khai hoặc riêng tư; thêm file SQL thì cập nhật `SQL_FILES` trong `sqlSafety.test.mjs` và `docs/THU_TU_CHAY_SQL.md`; đổi tên miền thì đủ bảy nơi.
- [ ] Tăng cache `sw.js` nếu phát hành lớn; nhắc SQL mới; nhắc thêm Tết năm sau; commit không có dòng ghi công AI; nói rõ điều chưa kiểm tra được.