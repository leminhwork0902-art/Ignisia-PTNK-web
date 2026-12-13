# IGNISIA PTNK – Nâng cấp web v2.0: hướng dẫn cài đặt

Làm lần lượt từ Bước 1 đến Bước 7. Mỗi bước xong rồi mới sang bước sau.
Gói này **không đổi màu, bố cục, cron, api/chat, api/sync-statement, vercel rewrites**. Các file cũ chỉ được thêm vài dòng (script `apply-v2.mjs` tự làm và tự sao lưu).

Trước khi bắt đầu: commit hoặc sao lưu dự án hiện tại (ví dụ `git commit -am "truoc v2.0"`).

---

## Bước 1. Chạy SQL trên Supabase (5 phút)

1. Vào Supabase → **SQL Editor** → **New query**.
2. Mở file `supabase/social-v2.sql`, dán **toàn bộ** nội dung, bấm **Run**.
3. Thấy "Success" là xong. File chạy lại nhiều lần vẫn an toàn.
4. Nếu báo lỗi thiếu `is_club_admin` hoặc `is_club_member`: chạy lại `supabase/security.sql` cũ của bạn trước, rồi chạy lại file này.

File này tạo: bình luận, thả tim, bài đăng mạng xã hội, hồ sơ cá nhân, theo dõi. Không đụng tới bảng campaigns, transactions, org_members hay các bảng hiện có.

---

## Bước 2. Bật đăng nhập 2 bước bằng mã OTP qua email (15 phút)

Supabase gửi email mặc định rất hạn chế (vài email mỗi giờ), nên cần SMTP riêng. Miễn phí: **Brevo** hoặc **Resend**.

1. Tạo tài khoản Brevo (hoặc Resend), xác minh email gửi (ví dụ `ignisia@ptnk.edu.vn`).
2. Supabase → **Project Settings → Authentication → SMTP Settings** → bật **Enable Custom SMTP**, điền host, port, user, password do Brevo/Resend cung cấp, **Sender email** là email đã xác minh.
3. Supabase → **Authentication → Email Templates**, sửa hai mẫu **Magic Link** và **Confirm signup**: thêm dòng

   ```
   <h2>Mã đăng nhập IGNISIA PTNK của bạn</h2>
   <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
   <p>Mã có hiệu lực trong vài phút. Không chia sẻ mã này cho ai.</p>
   ```

   (bắt buộc có `{{ .Token }}`, nếu không email chỉ có đường dẫn, không có mã 6 số).
4. Supabase → **Authentication → Providers → Email**: để **Enable Email provider** bật. Có thể đặt **Email OTP Expiration** 600 giây và độ dài OTP là 6.

**Nếu chưa kịp cấu hình email:** trên Vercel thêm biến môi trường `VITE_LOGIN_OTP` = `off` rồi deploy lại. Web quay về đăng nhập mật khẩu như cũ, không bị khóa. Khi đã cấu hình xong thì xóa biến này.

---

## Bước 3. Chép file vào dự án

1. Giải nén gói `ignisia-v2.zip`.
2. Chép **toàn bộ** thư mục `api`, `public`, `src`, `supabase` và file `apply-v2.mjs`, `HUONG_DAN.md` vào **thư mục gốc dự án** (nơi có `package.json`), chọn **Gộp/Merge**. Đây chỉ thêm file mới, chưa thay file cũ nào.

---

## Bước 4. Chạy script vá (1 phút)

Mở terminal tại thư mục gốc dự án:

```bash
node apply-v2.mjs --dry     # chạy thử, chưa sửa gì, xem có chỗ nào không khớp không
node apply-v2.mjs           # vá thật
```

- Script chỉ thêm/sửa đúng các dòng cần thiết ở 11 file: `App.jsx`, `Navbar.jsx`, `Footer.jsx`, `HeroSection.jsx`, `CampaignSection.jsx`, `CampaignDetailModal.jsx`, `InternalWorkspaceSection.jsx`, `AuthModal.jsx`, `clubConfig.js`, `i18n.jsx`, `vercel.json`.
- Bản gốc được lưu ở `.ignisia-v2-backup/<thời gian>/`. Muốn hoàn tác: chép ngược các file từ thư mục đó.
- Chạy lại nhiều lần vẫn an toàn (chỗ nào vá rồi sẽ bỏ qua).
- Nếu báo "không khớp" ở một chỗ nào đó: **không file nào bị sửa**. Chụp màn hình thông báo gửi mình, mình chỉnh script cho đúng với file của bạn. (Hoặc chạy `node apply-v2.mjs --partial` để vá các chỗ khớp trước.)

---

## Bước 5. Build, thử và deploy

```bash
npm run build
npm run dev      # thử trên máy: trang chủ, /gioi-thieu, đăng nhập
```

Rồi deploy như bình thường (git push). Sau khi deploy:

- Nếu web dùng service worker (`public/sw.js`) và người dùng vẫn thấy bản cũ: tăng số phiên bản cache trong `sw.js` (ví dụ `v12` → `v13`) rồi deploy lại.
- Biến môi trường cho `/api/extract-social` (đã có sẵn thì không cần làm gì thêm): hàm tự dùng `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` của bạn. Cloudinary upload preset phải ở chế độ **Unsigned** và cho phép tải ảnh từ URL.

---

## Bước 6. Quản trị viên: chuyển bài mạng xã hội cũ sang bài đăng mới

1. Đăng nhập tài khoản admin → vào trang mạng xã hội (menu **CLB Ignisia PTNK**) → nút **Nhập tất cả bài cũ**.
2. Các bài Facebook/TikTok nhúng cũ được chuyển thành bài đăng của web. Thả tim và bình luận cũ của từng bài vẫn giữ nguyên (khóa bài được tính từ đường dẫn).
3. Nếu Facebook chặn việc đọc tự động một bài (hay xảy ra), bài đó được tạo ở dạng "tạm". Mở bài, **dán nội dung vào ô chữ và dán ảnh bằng Ctrl+V**. Hoặc dùng **bookmarklet** (có hướng dẫn ngay trong cửa sổ soạn bài).
4. Đăng bài mới: bấm **Thêm bài mới**, dán link Facebook/TikTok, bấm **Lấy tự động**, kiểm tra rồi **Lưu bài**.

---

## Bước 7. Kiểm tra và bổ sung trang Giới thiệu (`/gioi-thieu`)

Nội dung trang đã được điền sẵn theo bài bạn đã dán: **Bọn mình là ai**, **Từ Benignity đến Ignisia** (có đúng bài thông báo đổi tên của câu lạc bộ), **Bọn mình muốn làm việc thế nào**, **7 hoạt động**, **4 thế hệ**, **Muốn đi cùng thì sao**, đủ 3 ngôn ngữ VI/EN/ZH. Sửa chữ ở `src/data/introContent.js`.

Bạn cần làm:

1. Link đơn tuyển và mô tả công việc: điền `RECRUIT_FORM_URL` và `RECRUIT_JD_URL` ở đầu file (để trống thì nút tự ẩn).
2. Ảnh hoạt động: mỗi hoạt động trong mục `activities` có một ô `image` đang để trống, vì ảnh nằm trong các booklet của bạn mà mình không lấy ra được. Lấy ảnh từ booklet Gen 1 (chuyến Mộc), booklet Gen 3.0 (Solace, 500 phần ăn, Mái ấm Kim Chi) và booklet Ignisia (Pinocchia, miền Trung, 300 suất ăn), chép vào `public/images/intro/` rồi ghi đường dẫn dạng `'/images/intro/ten-anh.jpg'`.
3. Đã có sẵn: ảnh bìa `benignity-to-ignisia.jpg` và 6 ảnh hoạt động lấy từ booklet Benignity (`public/images/intro/`). Chú thích ảnh do mình viết theo những gì nhìn thấy, bạn sửa tùy ý. Hãy xem lại các ảnh có học sinh đã được phép đăng công khai chưa.
4. Mục "Các thế hệ": mình xếp theo thứ tự 4 booklet (Gen 1, 2, 3.0, 4.0) và chỉ ghi những gì booklet nói. Bạn kiểm tra lại cách gán hoạt động cho từng thế hệ có đúng không.
5. Mốc thời gian: booklet Ignisia không ghi ngày của Pinocchia, miền Trung và 300 suất ăn nên mình để trống. Bổ sung ở ô `date` nếu có.
6. Ảnh cho từng ban và dải ảnh trên cùng (`heroImage`) đang trống, thêm khi có ảnh.

---

## Người ủng hộ dùng thế nào

- Lượt ủng hộ của chiến dịch được **tự đếm** từ sao kê: giao dịch tiền vào có nội dung chuyển khoản chứa **mã chiến dịch** hoặc **tên chiến dịch** (từ 6 ký tự, không phân biệt hoa thường, dấu). Nếu một chiến dịch chưa có giao dịch khớp thì giữ số bạn nhập tay như cũ.
- Mục **Ủng hộ của tôi**: người dùng thấy các khoản chuyển có **mã người ủng hộ** (dạng `IGN` + 6 ký tự, hiện ở trang **Ủng hộ của tôi**) trong nội dung chuyển khoản, hoặc khớp với **tên gọi khi chuyển khoản** mà họ đặt ở Chỉnh sửa thông tin cá nhân.
- Lượt quan tâm = số lượt thả tim của chiến dịch/ấn phẩm/workshop.

---

## Những điều cần biết

- **Đăng nhập 2 bước hiện ở mức giao diện**: mật khẩu đúng rồi mới gửi mã, nhập đúng mã mới vào được. Đăng nhập bằng Google không qua bước mã. Nếu muốn ép 2 bước ở tầng cơ sở dữ liệu (không thể vượt qua dù gọi API trực tiếp), nhắn mình, đây là bước làm thêm.
- **Đọc bài Facebook tự động chưa thử được với Facebook thật** (Facebook thường xuyên đổi và chặn). Đã có phương án dự phòng: dán chữ + Ctrl+V ảnh, bookmarklet, bài tạm.
- **Điện thoại:** menu tài khoản mới nằm trên thanh trên cùng ở màn hình lớn. Menu bên (SidePanel) trên điện thoại chưa có mục trang cá nhân vì mình chưa có file `SidePanel.jsx`. Gửi file đó mình thêm vào.
- `api/og.js` (xem trước link khi chia sẻ) và `sitemap.xml` chưa được cập nhật cho trang `/gioi-thieu`. Gửi `api/og.js` nếu muốn thêm.
- Bình luận bị giới hạn 8 bình luận/phút/người để chống spam. Bình luận bảng tin nội bộ chỉ thành viên CLB đọc được.

Có lỗi gì ở bất kỳ bước nào, chụp màn hình thông báo gửi mình.
