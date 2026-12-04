# Báo cáo rà soát và chỉnh sửa

Bản này giữ nguyên giao diện cũ (màu cam, bố cục, mọi `className`). So với bản gốc chỉ có thêm 3 `className` cho ô "Ngày kết thúc" trong form chiến dịch (dùng lại các lớp Tailwind đã có) và 5 `className` của màn hình báo lỗi mới. Không lớp nào bị xóa hay đổi. `tailwind.config.js`, `src/index.css`, `vite.config.js`, `package.json` giữ nguyên.

## Những gì đã sửa

### Bảo mật

| Vấn đề trong bản gốc | Cách xử lý |
| --- | --- |
| Mã số học sinh của 85 thành viên nằm sẵn trong JavaScript công khai (`orgMembers.js`) | Xóa khỏi mã nguồn. Thành viên đã đăng nhập lấy qua hàm RPC `org_member_student_ids` (xem `supabase/security.sql`) |
| Có mật khẩu quản trị mặc định ghi thẳng trong README và cơ chế đăng nhập cục bộ chạy được cả trên bản deploy | Đăng nhập và đăng ký cục bộ chỉ chạy khi `npm run dev`. Mật khẩu thử nghiệm không còn vào bản build (đã thử bằng bản build giả lập có đặt biến, không tìm thấy chuỗi đó) |
| `api/chat.js` nhận cả "system prompt" từ trình duyệt, ai cũng gọi được qua Groq bằng khóa của câu lạc bộ | Prompt hệ thống nằm ở máy chủ. Máy chủ chỉ nhận ngữ cảnh dạng chuỗi và các tin nhắn vai trò `user` hoặc `assistant`, kiểm tra Origin, giới hạn theo IP, không trả lỗi gốc của nhà cung cấp về trình duyệt |
| `api/sync-statement.js` nhận bí mật qua URL (`?secret=`), so sánh chuỗi thường | Mặc định chỉ nhận `Authorization: Bearer`, so sánh thời gian cố định. `?secret=` chỉ bật khi đặt `ALLOW_QUERY_SECRET=true`. Link chứng từ phải là http(s). Có giới hạn số dòng mỗi lần chạy |
| `api/og.js` ghép chuỗi vào HTML không escape | Thêm `escapeHtml`, dùng khóa anon thay vì khóa mạnh |
| Chưa có CSP, đường dẫn nhúng tự do | `vercel.json` có CSP, HSTS, X-Frame-Options, Permissions-Policy. Danh sách tên miền nhúng được liệt kê rõ |
| Link do người dùng nhập đưa thẳng vào `href` và `src` của iframe | Thêm `safeUrl` và `safeEmbedUrl` (chỉ cho http, https, mailto, tel; iframe chỉ https) |
| Xuất CSV có thể chạy công thức nếu ô bắt đầu bằng `=`, `+`, `-`, `@` | Thêm dấu nháy đơn ở đầu ô văn bản (`src/lib/csv.js`) |
| Nội dung chuyển khoản gồm tên có dấu và ký tự lạ | Bỏ dấu, chỉ giữ chữ và số, tối đa 30 ký tự |
| Email thật làm ví dụ trong ô nhập | Đổi thành `@example.com` |

Không có khóa nào được ghi vào file. Mọi giá trị trong `.env.example` và `supabase/security.sql` là chỗ giữ chỗ.

### Logic

- Số ngày còn lại của chiến dịch trước đây là một con số gõ tay và không bao giờ giảm. Giờ có thể đặt ngày kết thúc, số ngày tự tính theo giờ Việt Nam (tính cả ngày kết thúc, không bao giờ âm). Chiến dịch không đặt ngày kết thúc vẫn chạy như cũ.
- Mọi chỗ lấy "hôm nay", năm hiện tại, giờ cập nhật đều dùng giờ Việt Nam thay vì múi giờ của trình duyệt hay của máy chủ Vercel.
- Khi tải sao kê lỗi mạng, trang không còn xóa trắng bảng và ghi giờ cập nhật giả. Số liệu cũ được giữ, có giới hạn 15 giây cho mỗi lần gọi Apps Script và 60 giây cho tải ảnh lên Cloudinary.
- Tìm kiếm trong sao kê và danh sách thành viên không phân biệt dấu ("nguyen" khớp "Nguyễn") và dùng `useDeferredValue` để gõ không bị khựng.
- Chatbot Bé Lửa có câu trả lời dự phòng bằng cả ba ngôn ngữ khi máy chủ AI không phản hồi.

### Độ bền và khả năng tiếp cận

- Thêm `ErrorBoundary` để lỗi hiển thị (hoặc file cũ sau khi deploy) không làm trắng cả trang.
- Ảnh hỏng được thay bằng logo câu lạc bộ, trừ mã QR.
- Các hộp thoại quyên góp, đăng nhập, chỉnh chiến dịch, chỉnh thành viên, cài đặt, quy định đều đóng được bằng phím Esc, có `role="dialog"`, `aria-modal` và nhãn. Nút đóng có `aria-label`.
- `i18n` bỏ qua `textarea`, `noscript` và vùng đánh dấu `translate="no"` để không dịch nhầm nội dung người dùng đang gõ.
- Lazy loading của các hộp thoại và trang nặng đã có sẵn từ bản gốc, được giữ nguyên.

### Câu chữ và SEO

- Viết lại chữ trên giao diện theo lối nói tự nhiên. Bỏ các câu cường điệu như "24/7", "100%", "tuyệt đối", "chuyên nghiệp", bỏ gạch dài và tiêu đề viết hoa từng chữ.
- Tiêu đề trang theo dạng "Tên trang | IGNISIA PTNK". Cập nhật thẻ meta, Open Graph, JSON-LD, `manifest.json`, `sitemap.xml` (7 địa chỉ sạch) và nâng phiên bản cache của service worker lên v2 để người dùng cũ nhận bản mới.

### Ba ngôn ngữ

- 101 khóa `TRANSLATIONS` có đủ vi, en, zh, không khóa nào thiếu hay để sót chữ Việt trong bản en và zh.
- `AUTO_PHRASES` hiện có 977 mục, `DYNAMIC_PATTERNS` có 61 mẫu.
- Bản dịch được thêm cho: các đoạn câu bị tách bởi thẻ `<strong>`, form quản trị (chiến dịch, thành viên, cài đặt, thời khóa biểu, nội bộ), chính sách và điều khoản, hộp thoại `alert` và `confirm` (qua `translateNow`), tiêu đề cột và tên file khi xuất CSV, nhãn trợ năng, thông báo lỗi Cloudinary, địa chỉ trường.

## Đã kiểm tra bằng cách nào

| Việc | Kết quả |
| --- | --- |
| Biên dịch toàn bộ ứng dụng bằng esbuild (gồm mọi import nội bộ) | Không lỗi |
| `node --check` cho `api/*.js` và `public/sw.js` | Không lỗi cú pháp |
| `manifest.json`, `package.json`, `vercel.json`, JSON-LD, `sitemap.xml` | Hợp lệ |
| Trích 741 chuỗi chữ và thuộc tính có tiếng Việt từ JSX rồi cho qua đúng hàm dịch của dự án, ở cả en và zh | Không còn chuỗi nào giữ chữ Việt có dấu |
| Trích mọi chuỗi trong mã đã biên dịch (cả JS, không chỉ JSX), thay chỗ `${...}` bằng số mẫu | Chỉ còn 15 chuỗi: 8 mô tả meta (không hiện trên trang), 1 câu gửi kèm khi chia sẻ link, 2 truy vấn tìm tọa độ cho Google Maps, 1 thông báo ghi vào console, 1 tên thư mục Drive giữ nguyên và 2 tên người. Danh sách thành viên và tên thư mục Drive là tên riêng nên không dịch |
| So sánh `className` với bản gốc | Thêm 3 lớp, không xóa lớp nào |
| Tìm khóa bí mật, email thật, mật khẩu cũ trong toàn bộ cây thư mục | Không còn |

## Chưa kiểm tra được, cần bạn xác nhận

- **Chưa chạy `npm install` và `vite build`** vì môi trường làm việc không có mạng. Bản biên dịch bằng esbuild cho thấy cú pháp và đường dẫn import ổn, nhưng chỉ `npm run build` thật mới là xác nhận cuối.
- **Chưa mở bằng trình duyệt.** Bản dịch được thử qua hàm dịch của dự án, không phải qua DOM thật. Hãy xem mục 8 của `ADMIN_TODO.md`.
- **`supabase/security.sql` chưa chạy trên CSDL nào.** Cấu trúc bảng trong đó được suy ra từ mã nguồn. Chạy thử trên project thử nghiệm trước.
- **CSP có thể chặn nhầm** một nguồn nhúng mà mã nguồn hiện không dùng đến. Nếu Console báo lỗi CSP, thêm tên miền tương ứng vào `vercel.json`.
- **Cron mỗi 15 phút** cần gói Vercel cho phép.
- **Mô tả meta** (thẻ `description`, Open Graph) vẫn là tiếng Việt cho mọi ngôn ngữ vì trình thu thập dữ liệu đọc bản HTML gốc.
- **Nội dung đã lưu trong Supabase** ghi đè bản mặc định, câu cũ sẽ còn cho đến khi bạn sửa và lưu lại (xem `ADMIN_TODO.md` mục 6).
- **Nội dung do người dùng nhập** (tên chiến dịch, bài đăng, bài viết nội bộ) không được dịch.
- Phân quyền quản trị ở phía trình duyệt chỉ để ẩn hiện nút. Quyền thật chỉ có khi RLS đã bật.
