# IGNISIA PTNK Web (v2.0)

Website chính thức, cổng gây quỹ minh bạch và không gian quản trị nội bộ của **Câu lạc bộ Thiện nguyện IGNISIA** – Trường Phổ thông Năng khiếu, ĐHQG-HCM.

## Công nghệ sử dụng (Tech Stack)
- **Frontend:** React 18, Vite, Tailwind CSS, PWA Service Worker (`public/sw.js`).
- **Đa ngôn ngữ:** Hỗ trợ 3 ngôn ngữ Tiếng Việt (`vi`), Tiếng Anh (`en`), Tiếng Trung (`zh`) qua `src/lib/i18n.jsx` và `src/lib/i18nV2.js`.
- **Database & Auth:** Supabase (PostgreSQL, RLS Policies, đăng nhập Email/Mật khẩu kèm xác thực OTP 2 bước qua SMTP Brevo).
- **Hosting & Serverless Functions:** Vercel (`api/chat.js`, `api/sync-statement.js`, `api/extract-social.js`, `api/og.js`).
- **Lưu trữ ảnh:** Cloudinary (Unsigned upload preset) và ảnh tĩnh tại `public/images/` (ảnh trang Giới thiệu nằm trong `public/images/intro/`).

## Cấu trúc thư mục chính
- `src/components/`: Giao diện trang chủ, chiến dịch (`CampaignSection.jsx`), sao kê minh bạch (`StatementSection.jsx`), trang giới thiệu (`IntroPage.jsx`), bảng tin mạng xã hội (`SocialFeedV2.jsx`), trang cá nhân (`ProfilePage.jsx`), không gian nội bộ (`InternalWorkspaceSection.jsx`), đăng nhập OTP (`AuthModal.jsx`).
- `src/data/`: Cấu hình CLB (`clubConfig.js`), nội dung trang giới thiệu 3 ngôn ngữ (`introContent.js`), danh sách thành viên (`orgMembers.js`), liên kết mạng xã hội (`socialLinks.js`).
- `src/lib/`: Kết nối Supabase (`supabaseClient.js`), xử lý OTP (`authOtp.js`), upload Cloudinary (`cloudinary.js`), tương tác tim/bình luận (`engagement.js`), API hồ sơ (`profileApi.js`).
- `supabase/`: Schema và phân quyền SQL (`security.sql`, `social-v2.sql`).

## Quy tắc bắt buộc khi chỉnh sửa code
1. **Giữ nguyên nhận diện & hạ tầng:** Không tự ý đổi tông màu chủ đạo (cam/trắng), bố cục tổng thể, cấu hình `vercel.json` hay làm hỏng các luồng `api/sync-statement.js` và `api/chat.js`.
2. **Đồng bộ đa ngôn ngữ:** Mọi nội dung chữ mới thêm vào giao diện phải hỗ trợ đủ 3 ngôn ngữ `vi`, `en`, `zh`.
3. **Phân quyền rõ ràng:** Tôn trọng 3 cấp quyền trên Supabase: Khách (`public`), Thành viên CLB (`is_club_member`), và Quản trị viên (`is_club_admin`).
4. **Đường dẫn ảnh:** Ảnh trang Giới thiệu phải đặt trong `public/images/intro/` và tham chiếu dạng `'/images/intro/ten-anh.jpg'`.
5. **Cache PWA:** Khi cập nhật tính năng lớn, nhắc tăng phiên bản cache trong `public/sw.js` nếu cần làm mới trên thiết bị di động.
