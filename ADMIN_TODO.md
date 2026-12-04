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
