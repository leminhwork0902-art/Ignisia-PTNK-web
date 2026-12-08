# IGNISIA PTNK

Website của câu lạc bộ thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu (ĐHQG-HCM). Trang có chiến dịch gây quỹ, bảng sao kê thu chi lấy từ Google Sheets, bản đồ các điểm đã đến, thời khóa biểu câu lạc bộ, giới thiệu nhân sự và một khu nội bộ cho thành viên. Giao diện có ba ngôn ngữ: tiếng Việt, tiếng Anh và tiếng Trung giản thể.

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
```

`npm test` không cần cài thêm thư viện, không đọc `.env`, không gọi Supabase. Các nhóm kiểm thử chính:

- `tests/seasons.test.mjs`: ngày bắt đầu và kết thúc của các mùa lễ, và bảng ngày ở ba nơi phải giống hệt nhau.
- `tests/tasks.test.mjs`: nhắc hạn công việc và xuất CSV nhật ký làm việc.
- `tests/assets.test.mjs`: ảnh, `manifest.json`, `public/sw.js` không trỏ tới file không tồn tại.
- `tests/i18n.test.mjs`: từ điển dịch và nội dung pháp lý đủ ba ngôn ngữ.
- `tests/social.test.mjs`, `tests/socialSync.test.mjs`: bảng tin mạng xã hội (bookmarklet, nhập link, ô tiền, form chiến dịch; xếp theo thời gian, đồng bộ Facebook / TikTok bằng mạng giả lập).

Mỗi lần đẩy code lên `main` hoặc mở Pull Request, GitHub tự chạy `npm ci`, `npm test`, `npm run build` (file `.github/workflows/ci.yml`). Dấu tích xanh nghĩa là qua hết. Quy trình này không dùng khóa bí mật nào.

## Biến môi trường

Biến có tiền tố `VITE_` được đóng gói vào JavaScript gửi tới trình duyệt, nên ai cũng đọc được. Chỉ đặt ở đó những thứ vốn công khai. Bí mật thật chỉ nằm trong các hàm ở thư mục `api/` và không bao giờ có tiền tố `VITE_`.

| Biến | Dùng ở | Ghi chú |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | trình duyệt | Khóa anon công khai. Bảo vệ thật nằm ở RLS, xem `supabase/security.sql` |
| `VITE_APPS_SCRIPT_URL` | trình duyệt | Nguồn sao kê dự phòng khi Supabase chưa có dữ liệu |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | trình duyệt | Preset phải ở chế độ unsigned |
| `VITE_ADMIN_EMAILS` | trình duyệt | Chỉ để trống hoặc một email dự phòng |
| `VITE_ADMIN_PASSWORD` | chỉ `npm run dev` | Không có tác dụng trong bản build |
| `GROQ_API_KEY` | `api/chat.js` | Bí mật |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | `api/chat.js` | Tùy chọn: để trống thì dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`. Máy chủ đọc dữ liệu công khai cho Bé Lửa bằng khóa anon (không dùng service role) |
| `APPS_SCRIPT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | `api/sync-statement.js` | Bí mật |
| `FB_PAGE_ID`, `FB_PAGE_TOKEN` | `api/sync-social.js` | Bí mật. Tùy chọn: tự kéo bài Facebook về bảng tin, xem `HUONG_DAN_BANG_TIN.md` mục 5 |
| `TIKTOK_RSS_URL`, `FACEBOOK_RSS_URL`, `TIKTOK_HANDLE` | `api/sync-social.js` | Tùy chọn: nguồn cấp RSS cho TikTok (hoặc Facebook). Đường dẫn RSS coi như bí mật |
| `ALLOWED_ORIGINS`, `ALLOW_QUERY_SECRET` | tùy chọn | Xem chú thích trong `.env.example` |

## Triển khai lên Vercel

1. Nhập cùng các biến ở trên vào Project, Settings, Environment Variables.
2. Deploy. `vercel.json` đã có tiêu đề bảo mật (CSP, HSTS...), quy tắc chuyển hướng đường dẫn và lịch chạy `api/sync-statement.js` mỗi 15 phút.
3. Làm theo `ADMIN_TODO.md` trước khi mở cho người dùng thật.

## Cấu trúc

```
api/                      hàm máy chủ của Vercel
  chat.js                 trợ lý Bé Lửa (gọi Groq, tự đọc dữ liệu công khai từ Supabase bằng khóa anon, prompt nằm ở máy chủ)
  sync-statement.js       đồng bộ Google Sheets sang Supabase, chạy bằng cron
  sync-social.js          kéo bài mới từ Facebook / TikTok về bảng tin mạng xã hội (Graph API hoặc RSS)
  og.js                   thẻ xem trước khi chia sẻ link chiến dịch
google-apps-script/       mã Apps Script xuất bảng sao kê thành JSON
supabase/security.sql     mẫu chính sách RLS (chưa chạy thử, xem ADMIN_TODO.md)
public/                   ảnh, manifest, sitemap, service worker, theme-boot.js (đặt mùa lễ trước khi vẽ trang)
scripts/run-tests.mjs     trình chạy `npm test`
tests/                    các bài kiểm thử (*.test.mjs)
.github/workflows/        CI trên GitHub
src/
  App.jsx                 định tuyến, dữ liệu và trạng thái chung
  components/             các trang và hộp thoại
  data/                   dữ liệu mặc định khi chưa có gì trong Supabase
  lib/                    i18n, giờ Việt Nam, CSV, lọc link, Cloudinary, Supabase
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

Đăng nhập bằng email thuộc danh sách quản trị trong bảng `club_access_config` của Supabase. Chiến dịch có thể đặt **ngày kết thúc**, khi đó số ngày còn lại tự tính theo giờ Việt Nam. Chiến dịch không đặt ngày kết thúc vẫn dùng số ngày đã nhập như trước.

## Tài liệu kèm theo

- `CLAUDE.md`: quy ước làm việc với code của dự án (màu sắc, ba ngôn ngữ, phân quyền, ảnh, cache PWA, mùa lễ, kiểm thử).
- `HUONG_DAN_BANG_TIN.md`: cách đăng bài bảng tin CLB, lấy đủ chữ và ảnh từ Facebook (bookmarklet), nhập chiến dịch và workshop ấn phẩm.
- `ADMIN_TODO.md`: việc chủ dự án phải tự làm (đổi khóa, chạy SQL, kiểm tra).
- `AUDIT.md`: những gì đã sửa, đã kiểm tra bằng cách nào và chưa kiểm tra được gì.
