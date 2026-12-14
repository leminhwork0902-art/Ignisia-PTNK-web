# IGNISIA PTNK

Website của câu lạc bộ thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu (ĐHQG-HCM). Trang có chiến dịch gây quỹ, bảng sao kê thu chi lấy từ Google Sheets, bản đồ các điểm đã đến, thời khóa biểu câu lạc bộ, giới thiệu nhân sự và một khu nội bộ cho thành viên. Giao diện có ba ngôn ngữ: tiếng Việt, tiếng Anh và tiếng Trung giản thể. Từ Đợt 10, Ban Điều hành sửa được nội dung web ngay trên trang (nút ✏️) hoặc ở trang `/quan-ly` (câu hỏi thường gặp, ghi chú cho Bé Lửa, tổ chức tin tưởng, hành trình, thông báo, bản tin, nhật ký thay đổi, thùng rác, thống kê), kèm tìm kiếm toàn trang, chuông thông báo, theo dõi chiến dịch và trợ lý Bé Lửa hai tầng (kho hỏi đáp trước, AI sau).

## Chạy trên máy cá nhân

Cần Node.js 20 trở lên (cũng là bản CI dùng).

```bash
cp .env.example .env.local   # rồi điền giá trị thật vào .env.local
npm install
npm run dev
```

Không commit `.env.local`. File `.gitignore` đã chặn sẵn.

## Kiểm thử và CI

```bash
npm test        # chạy toàn bộ bộ kiểm thử trong thư mục tests/ (khoảng vài giây, không cần mạng)
npm run build   # build thử như Vercel
npm run lint    # ESLint (cài một lần, xem e2e/README.md)
npm run e2e     # Playwright trên Chromium (cài một lần, xem e2e/README.md)
```

`npm test` không cần cài thêm thư viện, không đọc `.env`, không gọi Supabase. Các nhóm kiểm thử chính:

- `tests/seasons.test.mjs`: ngày bắt đầu và kết thúc của các mùa lễ, và bảng ngày ở ba nơi phải giống hệt nhau.
- `tests/tasks.test.mjs`: nhắc hạn công việc và xuất CSV nhật ký làm việc.
- `tests/assets.test.mjs`: ảnh, `manifest.json`, `public/sw.js` không trỏ tới file không tồn tại.
- `tests/i18n.test.mjs`, `tests/i18nAudit.test.mjs`: từ điển dịch, nội dung pháp lý và mọi lời gọi `tr(vi, en, zh)` đều đủ ba ngôn ngữ (zh phải có chữ Hán).
- `tests/social.test.mjs`, `tests/socialSync.test.mjs`: bảng tin mạng xã hội (bookmarklet, nhập link, ô tiền, form chiến dịch; xếp theo thời gian, đồng bộ Facebook / TikTok bằng mạng giả lập).
- `tests/content.test.mjs`: lõi nội dung sửa được (bản nháp, lịch sử, gộp với bản gốc, chống ghi đè).
- `tests/faq.test.mjs`, `tests/fuzzy.test.mjs`, `tests/chat.test.mjs`, `tests/chatbrain.test.mjs`: kho hỏi đáp (đủ ba ngôn ngữ, không chứa số tài khoản hay email cá nhân), khớp mờ, hạn mức, che thông tin cá nhân trước khi gửi cho AI.
- `tests/notify.test.mjs`: thông báo, theo dõi, Web Push, bản tin, số liệu nhập tay, gán giao dịch vào chiến dịch, diễn giải nhật ký.
- `tests/seo.test.mjs`: `sitemap.xml`, `robots.txt`, `api/og.js` và thẻ `noindex` trong `App.jsx` không được lệch nhau.
- `tests/sqlSafety.test.mjs`: quét mọi file `supabase/*.sql` (bật RLS, thu hồi quyền anon, hàm `security definer` có `search_path`, không chứa khóa bí mật) và quét cả repo tìm bí mật.
- `tests/seed.test.mjs`: `supabase/dot-10-seed.sql` khớp với dữ liệu gốc trong `src/data/`.
- `tests/writeDenied.test.mjs`, `tests/turnstile.test.mjs`: giải thích vì sao ghi bị từ chối, cổng chống robot.

Kiểm thử SQL và giao diện (cần PostgreSQL và trình duyệt, không nằm trong `npm test`) được mô tả ở `docs/QA_UAT_DOT_10.md`, mục "Kiểm thử tự động đã chạy". Bản kiểm thử thủ công cho Đợt 12 nằm ở `docs/QA_UAT_DOT_12.md`.

Mỗi lần đẩy code lên `main` hoặc mở Pull Request, GitHub tự chạy `npm ci`, `npm test`, `npm run build` (file `.github/workflows/ci.yml`). Dấu tích xanh nghĩa là qua hết. Quy trình này không dùng khóa bí mật nào.

## Biến môi trường

Biến có tiền tố `VITE_` được đóng gói vào JavaScript gửi tới trình duyệt, nên ai cũng đọc được. Chỉ đặt ở đó những thứ vốn công khai. Bí mật thật chỉ nằm trong các hàm ở thư mục `api/` và không bao giờ có tiền tố `VITE_`.

| Biến | Dùng ở | Ghi chú |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | trình duyệt, `api/chat.js`, `api/og.js`, `api/translate.js`, `api/push-send.js`, `api/extract-social.js` | Khóa anon công khai. Bảo vệ thật nằm ở RLS, xem `supabase/security.sql` |
| `VITE_APPS_SCRIPT_URL` | trình duyệt | Nguồn sao kê dự phòng khi Supabase chưa có dữ liệu |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | trình duyệt | Preset phải ở chế độ unsigned |
| `VITE_TURNSTILE_SITE_KEY` | trình duyệt | Để trống thì cổng chống robot tự tắt |
| `VITE_LOGIN_OTP` | trình duyệt | `off` để tắt tạm OTP email khi SMTP gặp sự cố |
| `VITE_VAPID_PUBLIC_KEY` | trình duyệt | Khóa công khai Web Push, cặp với `VAPID_PRIVATE_KEY`. Để trống thì không bật thông báo đẩy |
| `VITE_RELEASE` | trình duyệt | Nhãn phiên bản ghi kèm nhật ký lỗi (tùy chọn) |
| `VITE_MAP_TILE_URL` | trình duyệt | Tùy chọn: địa chỉ ô bản đồ riêng (dạng `https://.../{z}/{x}/{y}.png`) khi lượt xem lớn, để không phụ thuộc máy chủ OpenStreetMap công cộng |
| `VITE_ADMIN_PASSWORD` | chỉ `npm run dev` | Không có tác dụng trong bản build; không đặt trên Vercel |
| `GROQ_API_KEY` | `api/chat.js`, `api/translate.js` | Bí mật. Bé Lửa và nút "gợi ý dịch" của Ban Điều hành |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | `api/chat.js` và các hàm khác | Tùy chọn: để trống thì dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`. Máy chủ đọc dữ liệu công khai cho Bé Lửa bằng khóa anon (không dùng service role) |
| `CHAT_GUEST_SALT` | `api/chat.js` | Chuỗi ngẫu nhiên dài, dùng băm địa chỉ khách khi tính hạn mức Bé Lửa (khách 15 lượt/ngày, thành viên CLB 40) |
| `CLUB_PUBLIC_EMAIL` | `api/chat.js` | Email công khai của CLB; không bị che khi lọc thông tin cá nhân. Để trống thì mọi email đều bị che |
| `APPS_SCRIPT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | `api/sync-statement.js` | Bí mật. Khóa service role bỏ qua RLS nên là khóa nguy hiểm nhất |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `api/push-send.js` | Bí mật (khóa riêng). Tạo bằng `npx web-push generate-vapid-keys`; `VAPID_SUBJECT` dạng `mailto:email-clb@...`. Chỉ gửi khi Ban Điều hành bấm gửi, không tự gửi |
| `FB_PAGE_ID`, `FB_PAGE_TOKEN` | `api/sync-social.js` | Bí mật. Tùy chọn: tự kéo bài Facebook về bảng tin, xem `docs/HUONG_DAN_BANG_TIN.md` mục 5 |
| `TIKTOK_RSS_URL`, `FACEBOOK_RSS_URL`, `TIKTOK_HANDLE` | `api/sync-social.js` | Tùy chọn: nguồn cấp RSS cho TikTok (hoặc Facebook). Đường dẫn RSS coi như bí mật |
| `ALLOWED_ORIGINS`, `ALLOW_QUERY_SECRET` | tùy chọn | Danh sách tên miền được gọi `api/*`; xem chú thích trong `.env.example` |

Mẫu đầy đủ (chỉ có chỗ giữ chỗ) nằm ở `.env.example`. Giá trị thật chỉ nhập ở Vercel hoặc Supabase, không bao giờ ghi vào file.

## Triển khai lên Vercel

1. Nhập cùng các biến ở trên vào Project, Settings, Environment Variables.
2. Deploy. `vercel.json` đã có tiêu đề bảo mật (CSP, HSTS...), quy tắc chuyển hướng đường dẫn (trình thu thập của mạng xã hội được đưa tới `api/og.js`) và lịch chạy `api/sync-statement.js` mỗi 15 phút.
3. Đọc `docs/SO_TAY_BAN_GIAO.md` trước khi mở cho người dùng thật (khóa nào để ở đâu, việc đều đặn, sự cố thường gặp). Hướng dẫn vận hành Đợt 10 (tài khoản, trang `/quan-ly`, tên miền riêng) nằm ở `docs/HUONG_DAN_VAN_HANH_DOT_10.md`.
4. Khi cập nhật tính năng lớn, tăng số phiên bản cache trong `public/sw.js` (hiện là `ignisia-ptnk-static-v25`) để điện thoại tải bản mới.
5. Gói Vercel Hobby không chạy được lịch 15 phút. Nếu sao kê không tự cập nhật, bật workflow dự phòng `.github/workflows/sync-statement.yml` (biến kho `ENABLE_GH_SYNC=true`, bí mật `SITE_URL` và `CRON_SECRET`).

## Cơ sở dữ liệu Supabase

Thứ tự chạy các file trong `supabase/`, câu kiểm tra file nào đã chạy, và cách hoàn tác nằm đầy đủ ở `docs/THU_TU_CHAY_SQL.md`. Tóm tắt:

1. Nền tảng: `security.sql`, `social-v2.sql`, `dot-1.sql`, `dot-3.sql` (kèm "BƯỚC 2" cuối file), `dot-3-don-email-giu-cho.sql`, `dot-5.sql`, `dot-6.sql`, `dot-7.sql`, `dot-8.sql`, `dot-9.sql`.
2. Đợt 10 và 11: `dot-10.sql`, `dot-10-seed.sql` (do `node scripts/gen-faq-sql.mjs` sinh ra từ `src/data/`, đừng sửa tay), `dot-10b.sql`, `dot-10c.sql`, `dot-11.sql`, `dot-11-proposals-content.sql`, `dot-11-bot-knowledge.sql`.
3. Đợt 12: `dot-12a-schema-sync.sql`, `dot-12.sql`, `dot-12a-bot-knowledge.sql`, `dot-12b-sponsor.sql`, `dot-12c-bot-questions.sql`, `dot-12d-fund-lock.sql`, `dot-12e-rate-limit.sql`.
4. Xác thực hai yếu tố cho quản trị viên (`dot-2-aal2-check.sql`, rồi `dot-2-aal2.sql`) là bước riêng, chỉ làm khi mọi quản trị viên đã bật TOTP.
5. `giam-sat-7-ngay.sql` không phải bước cài đặt: chỉ gồm câu đọc để theo dõi bảy ngày đầu.

Mọi file cài đặt chạy lại nhiều lần vẫn an toàn. Hầu hết có file `-rollback`, hoàn tác theo thứ tự ngược lại. Trước khi chạy, sao lưu bằng `docs/SAO_LUU_HANG_TUAN.md`, vì gói Free không khôi phục được theo thời điểm.

## Cấu trúc

```
api/                      hàm máy chủ của Vercel
  chat.js                 trợ lý Bé Lửa (gọi Groq, tự đọc dữ liệu công khai từ Supabase bằng khóa anon, prompt nằm ở máy chủ)
  sync-statement.js       đồng bộ Google Sheets sang Supabase, chạy bằng cron
  sync-social.js          kéo bài mới từ Facebook / TikTok về bảng tin mạng xã hội (Graph API hoặc RSS)
  og.js                   thẻ xem trước khi chia sẻ link chiến dịch và các trang chính
  translate.js            gợi ý dịch vi/en/zh cho Ban Điều hành (cần đăng nhập, chỉ quản trị)
  push-send.js            gửi Web Push khi Ban Điều hành bấm gửi thông báo (cần khóa VAPID)
  extract-social.js       lấy chữ và ảnh từ link bài mạng xã hội
  sitemap.js              sơ đồ trang động (kèm các trang chiến dịch)
  calendar.js             lịch công khai của CLB dạng .ics
google-apps-script/       mã Apps Script xuất bảng sao kê thành JSON
supabase/                 SQL từng đợt (security.sql, social-v2.sql, dot-*.sql) và file hoàn tác
docs/                     hướng dẫn vận hành, thứ tự chạy SQL, sổ tay bàn giao, bản kiểm thử thủ công QA/UAT (docs/legacy/: tài liệu của các đợt cũ)
e2e/                      kịch bản Playwright (chạy bằng npm run e2e)
public/                   ảnh, manifest, sitemap, service worker, theme-boot.js (đặt mùa lễ trước khi vẽ trang)
scripts/                  run-tests.mjs (trình chạy `npm test`), backup-csv.mjs (sao lưu CSV), enable-embed.mjs (bật thẻ nhúng),
                          fetch-fonts.mjs, fetch-logos.mjs, sync-fb-cloudinary.mjs, gen-faq-sql.mjs
tests/                    các bài kiểm thử (*.test.mjs)
.github/workflows/        CI trên GitHub
src/
  App.jsx                 định tuyến, dữ liệu và trạng thái chung
  components/             các trang và hộp thoại (components/manage/: các thẻ của trang /quan-ly)
  data/                   dữ liệu mặc định khi chưa có gì trong Supabase
  lib/                    i18n, giờ Việt Nam, CSV, lọc link, Cloudinary, Supabase, nội dung sửa được (content*.js),
                          Bé Lửa (chatBrain.js, faqEngine.js), thông báo, theo dõi, bản tin, thống kê
```

## Đa ngôn ngữ

Chữ trên giao diện được dịch theo ba lớp, trong `src/lib/i18n.jsx`:

- `TRANSLATIONS`: các khóa dùng qua `t('nav.statement')`.
- `AUTO_PHRASES`: bảng tra nguyên câu. Bộ quan sát DOM đổi chữ tiếng Việt thành tiếng Anh hoặc Trung khi người dùng đổi ngôn ngữ.
- `DYNAMIC_PATTERNS`: mẫu regex cho câu có số hoặc tên chen vào.

Khi thêm chữ mới vào giao diện, thêm luôn bản dịch vào `AUTO_PHRASES`. Lưu ý: nếu câu bị chia thành nhiều đoạn bởi thẻ như `<strong>`, mỗi đoạn cần một mục riêng. Câu ghép bằng template literal thì viết mẫu trong `DYNAMIC_PATTERNS`. Dùng `translateNow('...')` cho `alert` và `confirm`. Nội dung do người dùng nhập (tên chiến dịch, bài đăng) không được dịch.

## Mùa lễ (giao diện theo dịp)

Trang tự đổi màu và hiệu ứng theo ngày, tính theo giờ Việt Nam: Giáng sinh (tuyết rơi, tông hồng) từ 01/12 đến hết 24/01, Tết (hoa mai, hoa đào rơi, tông đỏ và vàng) từ 25/01 đến hết 21/02/2027, ngày thường dùng hiệu ứng lửa rơi. Người dùng bật hoặc tắt hiệu ứng bằng nút ở góc trang. Nhớ lựa chọn trong trình duyệt, và tự tắt khi máy bật chế độ giảm chuyển động.

Xem thử mà không chờ đến ngày: thêm `?theme=xmas`, `?theme=tet` hoặc `?theme=normal` vào địa chỉ trang (`?theme=auto` để về theo ngày).

**Bảng ngày nằm ở ba nơi và phải giống hệt nhau**: `src/data/seasons.js`, `public/theme-boot.js` và `api/og.js` (khối giữa hai dòng `SEASONS-TABLE-BEGIN` và `SEASONS-TABLE-END`). Lệch nhau thì `npm test` báo lỗi. **Mỗi năm phải thêm một dòng cho Tết năm đó** (Tết 2027 đã có; Tết 2028 mùng 1 là 26/01/2028, chưa thêm), nếu không trang sẽ trở về màu thường sau 21/02/2027.

Muốn có logo và ảnh chia sẻ riêng cho Tết: đặt ảnh trong `public/images/tet/`, rồi điền vào `SEASON_ASSETS.tet` trong `src/lib/season.js` và `SEASON_IMAGES` trong `api/og.js`.

## Quản trị

Đăng nhập bằng email thuộc danh sách quản trị trong bảng `club_access_config` của Supabase. Từ Đợt 10, quyền sửa nội dung web thuộc **Ban Điều hành và Ban Dev** (ban chính hoặc ban phụ trong bảng `org_members`) cùng các email trong danh sách quản trị cũ; Trưởng và Phó ban khác chỉ gửi đề xuất. Trang `/quan-ly` chỉ mở cho nhóm này, riêng thẻ "Lỗi kỹ thuật" chỉ Ban Dev thấy. Chiến dịch có thể đặt **ngày kết thúc**, khi đó số ngày còn lại tự tính theo giờ Việt Nam. Chiến dịch không đặt ngày kết thúc vẫn dùng số ngày đã nhập như trước.

## Tài liệu kèm theo

- `docs/SO_TAY_BAN_GIAO.md`: sổ tay cho người nhận việc quản lý web (khóa để ở đâu, việc đều đặn, sự cố thường gặp). Nên đọc đầu tiên.
- `docs/THU_TU_CHAY_SQL.md`: thứ tự chạy SQL, câu kiểm tra schema, hoàn tác và lưu ý an toàn của Đợt 12.
- `docs/SAO_LUU_HANG_TUAN.md`: sao lưu dữ liệu ra CSV và đặt lịch chạy.
- `docs/QA_UAT_DOT_12.md`: kịch bản kiểm tra nghiệm thu Đợt 12.
- `docs/TINH_NANG_NANG_CAO.md`, `docs/THE_NHUNG.md`, `docs/BAN_TIN_HANG_THANG.md`: hướng dẫn dùng áp phích, báo cáo, giấy xác nhận, trình chiếu, nhà tài trợ, thẻ nhúng và bản tin.
- `docs/DOI_TEN_MIEN.md`, `docs/DOI_TAC_VA_LOGO.md`, `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md`, `docs/BAO_CAO_TOC_DO.md`: đổi tên miền, rà soát đối tác và logo, đối chiếu số liệu chiến dịch, báo cáo tốc độ.
- `docs/HUONG_DAN_VAN_HANH_DOT_10.md`, `docs/QA_UAT_DOT_10.md` và `docs/QA_UAT_DOT_10.pdf`: vận hành và kiểm thử thủ công của Đợt 10.
- `docs/HUONG_DAN_BANG_TIN.md`: cách đăng bài bảng tin CLB, lấy đủ chữ và ảnh từ Facebook (bookmarklet), nhập chiến dịch và workshop ấn phẩm.
- `docs/HUONG_DAN_BE_LUA.md`: cách Bé Lửa lấy thông tin và cách chỉnh.
- `CLAUDE.md`: quy ước làm việc với code của dự án (màu sắc, ba ngôn ngữ, phân quyền, ảnh, cache PWA, mùa lễ, kiểm thử).
- `docs/legacy/`: tài liệu và script của các đợt cũ, đã áp dụng xong (`ADMIN_TODO.md`, `AUDIT.md`, `HUONG_DAN.md`, `DOC_TRUOC_KHI_CHEP.txt`, `apply-v2.mjs`). Giữ để tra cứu, đừng chạy lại.
