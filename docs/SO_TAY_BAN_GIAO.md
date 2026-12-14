# Sổ tay bàn giao web IGNISIA PTNK

Tài liệu này dành cho người nhận việc quản lý web (Ban Điều hành mới, hoặc ban Web Developer đổi nhiệm kỳ). Đọc xong trong 15 phút là biết web chạy ở đâu, ai giữ khóa gì, việc nào làm đều đặn, và sự cố thì xem ở đâu.

## 1. Web chạy trên những gì

| Phần | Dùng để | Vào ở đâu |
| --- | --- | --- |
| Vercel | Chạy web và các hàm trong `api/` (Bé Lửa, đồng bộ sao kê, dịch, sơ đồ trang, lịch) | vercel.com, dự án `ignisia-ptnk-web` |
| Supabase | Cơ sở dữ liệu, đăng nhập, phân quyền | supabase.com, dự án của CLB |
| Cloudinary | Lưu ảnh tải lên (ảnh bài, hóa đơn đã che, logo) | cloudinary.com |
| Groq | Mô hình AI sau Bé Lửa | console.groq.com |
| Brevo | Gửi email mã OTP đăng nhập qua SMTP (cài trong Supabase, Authentication) | brevo.com |
| GitHub | Mã nguồn, kiểm thử tự động, lịch đồng bộ dự phòng | github.com, kho **Private** |

Tên miền chính thức hiện là địa chỉ Vercel. Việc đổi sang tên miền riêng có checklist ở `docs/DOI_TEN_MIEN.md`. Đừng mua tên miền khi Ban Điều hành chưa duyệt.

## 2. Ai làm được gì

- **Khách** xem trang, hỏi Bé Lửa trong hạn mức, gửi biểu mẫu nhà tài trợ, đăng ký bản tin.
- **Thành viên CLB** (`is_club_member`) xem thêm thông tin nội bộ, làm task, nộp bài.
- **Quản trị viên** (`is_club_admin`) sửa nội dung, duyệt đề xuất, vào `/quan-ly`.
- **Đổi tài khoản quỹ và ảnh mã QR** chỉ năm người (Chủ nhiệm, hai Phó Chủ nhiệm, Trưởng ban và Phó ban Web Developer), mỗi lần đổi phải có mã OTP email còn mới. Danh sách do thẻ nhân sự quyết định, cách thêm người tạm thời xem `docs/THU_TU_CHAY_SQL.md`.

Cuối mỗi nhiệm kỳ, việc đầu tiên là cập nhật thẻ nhân sự (`org_members`) cho người mới và gỡ quyền người cũ, rồi kiểm tra lại năm người trên.

## 3. Khóa và bí mật: ai giữ, để ở đâu

Chỉ ghi **tên** biến ở đây. Giá trị thật không bao giờ nằm trong tài liệu, tệp mã, tin nhắn hay ảnh chụp màn hình.

| Nhóm | Tên biến | Để ở đâu |
| --- | --- | --- |
| Bí mật (không có `VITE_`) | `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`, `CHAT_GUEST_SALT` | Vercel (Settings, Environment Variables) và `.env.local` trên máy người cần chạy script. Không đặt ở nơi nào khác |
| Công khai (có `VITE_`) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` và các biến `VITE_` còn lại | Vercel. Ai mở web cũng đọc được các giá trị này, nên không được đặt bí mật vào biến có `VITE_` |
| GitHub (chỉ khi bật lịch dự phòng) | Secrets `SITE_URL`, `CRON_SECRET`, Variable `ENABLE_GH_SYNC` | GitHub, Settings, Secrets and variables |

Quy tắc giữ khóa:

1. Khóa `SUPABASE_SERVICE_ROLE_KEY` bỏ qua mọi phân quyền, nên chỉ ít người giữ nhất có thể và không đặt vào mã nguồn.
2. Khi một người từng giữ khóa rời ban, hoặc khóa từng bị gửi qua tin nhắn hay chụp màn hình, **tạo khóa mới và đổi trên Vercel**, rồi Redeploy. Biến đổi trên Vercel chỉ có hiệu lực sau khi deploy lại.
3. Đổi xong khóa Groq, kiểm tra Bé Lửa còn trả lời được. Đổi `CRON_SECRET` thì đổi luôn ở GitHub Secrets nếu bạn đang bật lịch dự phòng.
4. Nếu nghi khóa lộ: đổi khóa trước, tìm hiểu sau.

## 4. Việc đều đặn

**Mỗi tuần (10 phút)**

- Chạy sao lưu CSV: xem `docs/SAO_LUU_HANG_TUAN.md`.
- Vào `/quan-ly`, tab **Hộp hỏi đáp** và **Giám sát**: trả lời câu hỏi mới, xem các câu Bé Lửa bị bấm 👎. Câu nào Bé Lửa trả lời sai thì thêm một ghi chú ở tab **Ghi chú cho Bé Lửa**.
- Xem tab **Nhà tài trợ** (lời nhắn của đơn vị muốn đồng hành) và trả lời trong vài ngày.
- Mở trang **Sao kê** và chắc rằng dòng giao dịch mới nhất khớp với bảng tính gốc.

**Mỗi tháng**

- Gửi bản tin: `docs/BAN_TIN_HANG_THANG.md`.
- Xem Vercel, tab Usage, và Supabase, tab Reports: còn bao xa mới chạm giới hạn gói Free. Vercel Hobby giới hạn 12 hàm serverless, hiện web dùng 9.
- Chạy `npm test` và `npm run build` trên máy nếu có sửa mã, đừng deploy khi một trong hai đỏ.

**Mỗi chiến dịch**

- Trước chiến dịch: điền đủ thời gian, địa điểm, mục tiêu và nhà tài trợ (đã được đồng ý). In áp phích A4 có mã QR.
- Trong chiến dịch: ghi khoản chi kèm ảnh hóa đơn đã che.
- Sau chiến dịch: điền báo cáo nghiệm thu, in báo cáo một trang. Xem `docs/TINH_NANG_NANG_CAO.md`.

**Mỗi năm học**

- Cập nhật nhân sự và quyền (mục 2).
- Đổi khóa nếu có người rời ban (mục 3).
- Đọc lại trang Chính sách và Điều khoản. Nếu nội dung thay đổi, tăng `LEGAL_VERSION` trong mã để người dùng được hỏi lại.
- Kiểm tra lại các đối tác và logo: `docs/DOI_TAC_VA_LOGO.md`.

Sau mỗi lần sửa lớn cho điện thoại, hãy tăng số phiên bản bộ nhớ đệm trong `public/sw.js` (dòng `ignisia-ptnk-static-vNN`). Quên bước này thì điện thoại đã cài web giữ giao diện cũ.

## 5. Bảy ngày đầu sau khi ra bản Đợt 12

Mỗi sáng trong bảy ngày, chạy ba khối câu trong `supabase/giam-sat-7-ngay.sql` (chỉ đọc, không đổi dữ liệu) và xem:

| Khối | Xem gì | Cần để ý khi |
| --- | --- | --- |
| A | 20 lỗi trình duyệt nhiều nhất | Có lỗi lặp lại nhiều lần từ cùng một trang |
| B | Số lượt Bé Lửa trả lời bằng AI, bằng FAQ, bị chặn hạn mức, không tìm thấy, và số 👍/👎 | 👎 nhiều hơn 👍, hoặc nhiều lượt bị chặn hạn mức |
| C | Số tài khoản mới và số tài khoản đến từ link mời | Bình thường, chỉ để biết link mời có dùng được không |

Gặp lỗi nghiêm trọng thì quay về checklist ở mục 6.

## 6. Sự cố thường gặp

| Triệu chứng | Xem ở đâu |
| --- | --- |
| Web trắng hoặc lỗi sau khi deploy | Vercel, Deployments: mở bản chạy tốt gần nhất, dùng nút Promote to Production hoặc Instant Rollback (nếu gói của bạn có) hoặc Redeploy để quay lại. Sau đó tìm lỗi trong tab Lỗi kỹ thuật ở `/quan-ly` |
| Không nhận được mã OTP đăng nhập | Brevo (hạn mức gửi trong ngày, trạng thái SMTP). Tạm tắt OTP bằng `VITE_LOGIN_OTP=off` trên Vercel rồi Redeploy, và nhớ bật lại |
| Sao kê không cập nhật | Vercel, Logs của `api/sync-statement`. Gói Hobby không chạy được lịch 15 phút, hãy bật workflow dự phòng `.github/workflows/sync-statement.yml` |
| Bé Lửa không trả lời | Kiểm tra `GROQ_API_KEY` và hạn mức bên Groq, rồi xem Logs của `api/chat` |
| Ảnh lỗi hoặc không tải lên được | Cloudinary (dung lượng, upload preset còn bật chế độ unsigned không) |
| Không đổi được tài khoản quỹ | Bình thường nếu bạn không thuộc năm người, hoặc mã OTP đã quá 10 phút. Đăng xuất, đăng nhập lại bằng OTP rồi thử |
| Nghi lộ khóa hoặc thấy dữ liệu cá nhân bị lộ | Đổi khóa ngay (mục 3), rồi báo Ban Điều hành. Xem thêm `docs/THU_TU_CHAY_SQL.md` phần sự cố |

## 7. Bản đồ tài liệu

| Muốn biết | Đọc |
| --- | --- |
| Chạy SQL theo thứ tự nào | `docs/THU_TU_CHAY_SQL.md` |
| Sao lưu dữ liệu | `docs/SAO_LUU_HANG_TUAN.md` |
| Kiểm tra trước khi ra bản mới | `docs/QA_UAT_DOT_12.md` |
| Áp phích, báo cáo, giấy xác nhận, trình chiếu, nhà tài trợ | `docs/TINH_NANG_NANG_CAO.md` |
| Nhúng thẻ chiến dịch sang web khác | `docs/THE_NHUNG.md` |
| Gửi bản tin tháng | `docs/BAN_TIN_HANG_THANG.md` |
| Đổi tên miền | `docs/DOI_TEN_MIEN.md` |
| Đối tác và logo | `docs/DOI_TAC_VA_LOGO.md` |
| Đối chiếu số liệu chiến dịch | `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md` |
| Tốc độ tải trang | `docs/BAO_CAO_TOC_DO.md` |
| Vận hành Đợt 10: tài khoản, phân quyền, trang `/quan-ly` | `docs/HUONG_DAN_VAN_HANH_DOT_10.md` |
| Đăng bài bảng tin, lấy chữ và ảnh từ Facebook | `docs/HUONG_DAN_BANG_TIN.md` |
| Bé Lửa lấy thông tin từ đâu, chỉnh thế nào | `docs/HUONG_DAN_BE_LUA.md` |
| Cho người viết mã: quy tắc, cấu trúc, cái bẫy đã gặp | `CLAUDE.md` |
| Tài liệu của các đợt cũ | `docs/legacy/` |
