# Việc chủ dự án cần tự làm

Mã nguồn không làm thay được những việc dưới đây vì chúng nằm ở Vercel, Supabase hoặc tài khoản của bạn. Làm theo thứ tự.

## 1. Đổi các khóa đã từng gửi qua tin nhắn hoặc dán vào chỗ khác

Coi như đã lộ, dù chỉ gửi trong một cuộc trò chuyện riêng.

- [ ] **Groq API key**: tạo khóa mới ở trang quản lý của Groq, xóa khóa cũ, cập nhật `GROQ_API_KEY` trên Vercel.
- [ ] **Supabase service-role key**: đổi (rotate) trong Supabase, Project Settings, API, rồi cập nhật `SUPABASE_SERVICE_ROLE_KEY` trên Vercel. Khóa này bỏ qua mọi RLS nên là khóa nguy hiểm nhất.
- [ ] **CRON_SECRET**: tạo chuỗi ngẫu nhiên mới (ít nhất 32 ký tự), cập nhật trên Vercel.
- [ ] Nếu URL Apps Script từng bị công khai và script đó có quyền ghi, tạo bản triển khai (deployment) mới và đổi `VITE_APPS_SCRIPT_URL`, `APPS_SCRIPT_URL`.
- [ ] Xóa `VITE_ADMIN_PASSWORD` trên Vercel nếu đang có. Mật khẩu mặc định từng ghi trong README cũ đã công khai, đừng dùng lại ở bất cứ đâu.

## 2. Dọn lịch sử Git

Bản cũ của repo có thể đã chứa mật khẩu cũ và mã số học sinh trong mã nguồn. Xóa file mới nhất không xóa được lịch sử. Hoặc coi các thông tin đó là đã công khai, hoặc dùng `git filter-repo` / BFG để xóa khỏi lịch sử rồi force-push.

## 3. Bật phân quyền trong Supabase (quan trọng nhất)

Khóa anon nằm trong JavaScript công khai. Nếu chưa bật RLS, ai cũng đọc và ghi được bảng bằng khóa đó, bất kể nút bấm trên web có bị ẩn hay không.

- [ ] Tạo một project Supabase thử nghiệm, chạy `supabase/security.sql` ở đó trước. File này chưa được chạy thử trên dữ liệu thật của câu lạc bộ.
- [ ] Trong SQL Editor, thay `ADMIN_EMAIL_1@example.com` bằng email quản trị thật. Đừng ghi email thật vào file rồi commit.
- [ ] Mở website, kiểm tra: trang chủ, sao kê, chiến dịch, bản đồ, giới thiệu vẫn tải được khi chưa đăng nhập; đăng nhập quản trị thì thêm, sửa, xóa được; đăng nhập thành viên thường thì không sửa được chiến dịch.
- [ ] Ổn rồi mới chạy trên project chính. Cách quay lại nhanh nằm ở đầu file SQL.
- [ ] Làm các việc ở mục 6 của file SQL (những thứ chỉ chỉnh được trong bảng điều khiển Supabase).

## 4. Mã số học sinh

Mã số học sinh đã bị gỡ khỏi `src/data/orgMembers.js` vì file này nằm trong JavaScript công khai. Nếu cần hiện mã số cho thành viên đã đăng nhập, nhập vào cột `student_id` của bảng `org_members` trong Supabase. Hàm `org_member_student_ids()` trong file SQL chỉ trả về dữ liệu đó cho thành viên đã được cấp quyền.

## 5. Biến môi trường trên Vercel

- [ ] Đối chiếu với `.env.example`, đủ biến thì mới deploy.
- [ ] Kiểm tra gói Vercel có cho phép cron chạy mỗi 15 phút không. Một số gói chỉ cho chạy tối đa mỗi ngày một lần; nếu vậy hãy sửa `schedule` trong `vercel.json`.
- [ ] Sau khi deploy, mở thẻ Cron Jobs trên Vercel và bấm chạy thử `/api/sync-statement`, xem log. Hàm chỉ chấp nhận header `Authorization: Bearer <CRON_SECRET>`.
- [ ] Với Cloudinary: trong Upload Presets, giới hạn định dạng ảnh, dung lượng và thư mục `ignisia-ptnk` cho preset unsigned.

## 6. Nội dung đã lưu trong Supabase

Nội dung chỉnh qua nút Cài đặt (tên, mô tả, khẩu hiệu, ba khung giá trị) được lưu trong bảng `club_settings` và **ghi đè** lên bản mặc định trong mã nguồn. Nếu bạn từng nhập câu cũ như "sao kê minh bạch 24/7" hay "100%", câu đó vẫn hiện cho đến khi bạn mở Cài đặt, sửa lại và lưu. Làm tương tự với mô tả chiến dịch cũ nếu muốn.

## 7. Ngày kết thúc chiến dịch

Chiến dịch cũ vẫn dùng số ngày còn lại đã nhập tay (con số đó không tự giảm theo thời gian). Mở từng chiến dịch đang chạy, điền **Ngày kết thúc** và lưu để số ngày tự tính theo giờ Việt Nam.

## 8. Kiểm tra bằng mắt sau khi deploy

- [ ] Đổi qua lại ba ngôn ngữ trên từng trang, mở thử các hộp thoại (quyên góp, đăng nhập, chỉnh chiến dịch, cài đặt).
- [ ] Thử trên điện thoại.
- [ ] Mở trang chiến dịch, bấm chia sẻ, dán link vào Facebook để xem thẻ xem trước.
- [ ] Xem tab Console của trình duyệt có báo lỗi CSP (Content-Security-Policy) không. Nếu có nguồn nhúng nào bị chặn, thêm tên miền đó vào `vercel.json`.

## 9. Đợt 10: những việc phải làm sau khi nhận mã

Chi tiết từng bước nằm ở `docs/HUONG_DAN_VAN_HANH_DOT_10.md`; bản kiểm thử thủ công nằm ở `docs/QA_UAT_DOT_10.md` (có bản PDF).

### Trên máy của bạn
- [ ] `npm install` rồi `npm test` (phải xanh) và `npm run build` (phải qua). Môi trường soạn mã không chạy được `npm run build`, nên đây là lần dựng thật đầu tiên của Đợt 10. Nếu build báo thiếu biểu tượng `lucide-react`, gửi nguyên văn thông báo lỗi để sửa.
- [ ] Đổi tên biến môi trường theo `.env.example` nếu bạn dùng `.env.local`.

### Trên Supabase (SQL Editor, đúng thứ tự, mỗi file chạy một lần là đủ)
- [ ] Sao lưu trước: Database, Backups (hoặc xuất bảng `club_settings`, `org_members`, `club_access_config`).
- [ ] Chạy `supabase/dot-2-aal2.sql` CHỈ KHI mọi Quản trị viên đã bật TOTP (chạy `dot-2-aal2-check.sql` trước). Đã chạy rồi thì bỏ qua.
- [ ] Chạy `supabase/dot-10.sql`, rồi `supabase/dot-10-seed.sql`, rồi `supabase/dot-10b.sql`, rồi `supabase/dot-10c.sql`.
- [ ] Trong bảng `org_members`, kiểm tra tài khoản Ban Điều hành (department `EXECUTIVE`) và Ban Dev (`WEB DEVELOPER`) có đúng email đăng nhập. Ai làm hai ban thì điền ban thứ hai vào cột `secondary_department`.
- [ ] Authentication, Providers, Email: bật "Confirm email". Authentication, SMTP: giữ SMTP Brevo cho mã OTP.
- [ ] Cập nhật tức thời (Realtime): `dot-10.sql` và `dot-10b.sql` tự thêm các bảng cần thiết vào `supabase_realtime`. Nếu mở web mà chuông, tim, bình luận không tự cập nhật, vào Database, Publications, `supabase_realtime` kiểm tra các bảng `site_content`, `site_notices`, `reactions`, `comments`, `campaign_qna`, `campaign_updates`, `faq` đã được bật. Không bật thì web vẫn đúng, chỉ làm mới chậm (mỗi 60 giây).
- [ ] Đăng nhập bằng một tài khoản Ban Điều hành, mở `/quan-ly`; bằng một tài khoản thành viên thường, xác nhận KHÔNG vào được.

### Trên Vercel (Settings, Environment Variables, rồi Redeploy)
- [ ] Đã có từ trước: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `APPS_SCRIPT_URL`, `VITE_CLOUDINARY_*`.
- [ ] Thêm `CHAT_GUEST_SALT` (chuỗi ngẫu nhiên dài, tự đặt) và `CLUB_PUBLIC_EMAIL` (email công khai của CLB).
- [ ] Thông báo đẩy (tùy chọn): chạy `npx web-push generate-vapid-keys` trên máy bạn; đặt `VAPID_PUBLIC_KEY` và `VITE_VAPID_PUBLIC_KEY` bằng khóa công khai, `VAPID_PRIVATE_KEY` bằng khóa riêng, `VAPID_SUBJECT` dạng `mailto:email-clb@...`. KHÔNG dán khóa riêng vào file hay gửi qua tin nhắn.
- [ ] `ALLOWED_ORIGINS`: liệt kê mọi tên miền của web (có cả tên miền riêng sau này), cách nhau bởi dấu phẩy.
- [ ] Sau khi deploy: tăng `public/sw.js` lên bản kế tiếp (hiện `ignisia-ptnk-static-v19`) cho các lần phát hành sau; điện thoại cần mở lại hai lần để nhận bản mới.

### Nội dung phải tự nhập ở `/quan-ly` (mã nguồn không tự biết)
- [ ] Mô tả công việc (JD) của ban Điều hành và ban Web Developer (hiện hiển thị "đang cập nhật").
- [ ] Địa chỉ hai cơ sở của trường (bản hiện tại là địa chỉ đang dùng trong web, cần chủ dự án xác nhận lại).
- [ ] Đường dẫn đơn tuyển thành viên và JD (mặc định ĐÓNG, bật "open" ở mục Tuyển thành viên khi mở đơn).
- [ ] Email liên hệ mới của CLB (mục "Liên hệ của CLB").
- [ ] Số liệu lịch sử nhập tay (mục "Số liệu lịch sử nhập tay") và số người theo dõi Fanpage / TikTok kèm ngày cập nhật.
- [ ] Danh sách tên miền muốn dùng (xem mục tên miền trong hướng dẫn vận hành).
