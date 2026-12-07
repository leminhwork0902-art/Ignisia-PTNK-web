# IGNISIA PTNK Web (v2.0)

Website chính thức, cổng gây quỹ minh bạch và không gian quản trị nội bộ của **Câu lạc bộ Thiện nguyện IGNISIA** – Trường Phổ thông Năng khiếu, ĐHQG-HCM.

## Công nghệ sử dụng (Tech Stack)
- **Frontend:** React 18, Vite, Tailwind CSS, PWA Service Worker (`public/sw.js`).
- **Đa ngôn ngữ:** Hỗ trợ 3 ngôn ngữ Tiếng Việt (`vi`), Tiếng Anh (`en`), Tiếng Trung (`zh`) qua `src/lib/i18n.jsx` và `src/lib/i18nV2.js`. Từ điển dịch tự động nằm riêng ở `src/lib/i18nDict.js` và chỉ được tải khi người dùng chọn `en` hoặc `zh`.
- **Database & Auth:** Supabase (PostgreSQL, RLS Policies, đăng nhập Email/Mật khẩu kèm xác thực OTP 2 bước qua SMTP Brevo).
- **Hosting & Serverless Functions:** Vercel (`api/chat.js`, `api/sync-statement.js`, `api/extract-social.js`, `api/og.js`).
- **Lưu trữ ảnh:** Cloudinary (Unsigned upload preset) và ảnh tĩnh tại `public/images/` (ảnh trang Giới thiệu nằm trong `public/images/intro/`).
- **Kiểm thử & CI:** `npm test` (thư mục `tests/`, chạy bằng `scripts/run-tests.mjs`) và GitHub Actions (`.github/workflows/ci.yml`: `npm ci`, `npm test`, `npm run build`).

## Cấu trúc thư mục chính
- `src/components/`: Giao diện trang chủ, chiến dịch (`CampaignSection.jsx`), sao kê minh bạch (`StatementSection.jsx`), trang giới thiệu (`IntroPage.jsx`), bảng tin mạng xã hội (`SocialFeedV2.jsx`), trang cá nhân (`ProfilePage.jsx`), không gian nội bộ (`InternalWorkspaceSection.jsx`), đăng nhập OTP (`AuthModal.jsx`), hiệu ứng mùa lễ (`SeasonFx.jsx`), nhắc hạn công việc (`TaskReminders.jsx`).
- `src/data/`: Cấu hình CLB (`clubConfig.js`), nội dung trang giới thiệu 3 ngôn ngữ (`introContent.js`), danh sách thành viên (`orgMembers.js`), liên kết mạng xã hội (`socialLinks.js`), bảng các mùa lễ (`seasons.js`).
- `src/lib/`: Kết nối Supabase (`supabaseClient.js`), xử lý OTP (`authOtp.js`), upload Cloudinary (`cloudinary.js`), tương tác tim/bình luận (`engagement.js`), API hồ sơ (`profileApi.js`), mùa lễ (`season.js`), nhắc hạn và xuất CSV nhật ký làm việc (`taskReminders.js`, `taskAuditCsv.js`).
- `supabase/`: Schema và phân quyền SQL (`security.sql`, `social-v2.sql`, các đợt `dot-*.sql`). Thứ tự chạy các đợt xem `HUONG_DAN.md`; mỗi đợt có file `-rollback` đi kèm khi cần hoàn tác.
- `tests/`: Bài kiểm thử `*.test.mjs`. Thêm tính năng có logic (ngày tháng, lọc, xuất file...) thì thêm bài kiểm thử cùng lúc.

## Quy tắc bắt buộc khi chỉnh sửa code
1. **Giữ nguyên nhận diện & hạ tầng:** Không tự ý đổi tông màu chủ đạo (cam/trắng), bố cục tổng thể, cấu hình `vercel.json` hay làm hỏng các luồng `api/sync-statement.js` và `api/chat.js`. Ngoại lệ đã được chủ dự án cho phép: đổi tông theo mùa lễ (xem mục "Mùa lễ" bên dưới).
2. **Đồng bộ đa ngôn ngữ:** Mọi nội dung chữ mới thêm vào giao diện phải hỗ trợ đủ 3 ngôn ngữ `vi`, `en`, `zh`.
3. **Phân quyền rõ ràng:** Tôn trọng 3 cấp quyền trên Supabase: Khách (`public`), Thành viên CLB (`is_club_member`), và Quản trị viên (`is_club_admin`).
4. **Đường dẫn ảnh:** Ảnh trang Giới thiệu phải đặt trong `public/images/intro/` và tham chiếu dạng `'/images/intro/ten-anh.jpg'`.
5. **Cache PWA:** Khi cập nhật tính năng lớn, nhắc tăng phiên bản cache trong `public/sw.js` nếu cần làm mới trên thiết bị di động.

## Quy ước bổ sung
6. **Màu chữ thương hiệu:** Chữ màu thương hiệu trên nền sáng dùng lớp Tailwind `text-brand*` (đọc từ biến `--brand-ink`), không gõ cứng mã màu cam hay đỏ, để đổi mùa lễ vẫn đủ độ tương phản (chữ thường tối thiểu 4.5:1).
7. **Mùa lễ:** `html[data-season]` được đặt trước khi trang vẽ bởi `public/theme-boot.js` (CSP không cho script nhúng trong HTML). Bảng ngày nằm ở **ba nơi giống hệt nhau**: `src/data/seasons.js`, `public/theme-boot.js`, `api/og.js` (khối giữa `SEASONS-TABLE-BEGIN` và `SEASONS-TABLE-END`); `npm test` báo lỗi nếu lệch. Mỗi năm phải thêm một dòng cho Tết năm đó (Tết 2028 mùng 1 = 26/01/2028, chưa thêm). Hiệu ứng nằm ở `SeasonFx.jsx` (tuyết, hoa mai và hoa đào, lửa), phải tự dừng khi tab ẩn, khi có hộp thoại mở, và khi người dùng bật giảm chuyển động.
8. **Logo và ảnh nhỏ:** Logo hiển thị ở Navbar, đăng nhập, chatbot... đi qua `optimizeCloudinaryUrl` trong `src/lib/cloudinary.js`, hàm này đổi logo cục bộ sang bản `-160` và `-320` nhẹ hơn. Thêm logo cục bộ mới thì khai báo bản nhỏ trong `LOCAL_LOGO_VARIANTS`. Không sửa ảnh mã QR `qr-momo.jpg`.
9. **Bí mật:** Không ghi khóa bí mật (service role, CRON_SECRET, khóa TOTP, Turnstile Secret key...) vào bất kỳ file nào của dự án. Giá trị thật chỉ nằm trong Vercel hoặc Supabase, trong tài liệu chỉ ghi tên biến. Địa chỉ email chung của CLB là `ignisia@ptnk.edu.vn`.
10. **Cổng chống bot:** `BotGate.jsx` (Cloudflare Turnstile) giữ nguyên cách hoạt động; không thêm cách vượt qua hay bỏ qua cổng này.
11. **Kiểm tra trước khi đẩy code:** chạy `npm test` và `npm run build`; CI trên GitHub chạy lại hai lệnh này cho mọi lần đẩy lên `main` và mọi Pull Request.
12. **Ghi công:** Không thêm `Co-Authored-By`, `Claude-Session` hay bất kỳ dòng nào ghi công cụ AI là contributor hoặc đồng tác giả vào commit, Pull Request hay file của dự án.
