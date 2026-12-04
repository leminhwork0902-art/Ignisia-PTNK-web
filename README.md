# IGNISIA PTNK

Website của câu lạc bộ thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu (ĐHQG-HCM). Trang có chiến dịch gây quỹ, bảng sao kê thu chi lấy từ Google Sheets, bản đồ các điểm đã đến, thời khóa biểu câu lạc bộ, giới thiệu nhân sự và một khu nội bộ cho thành viên. Giao diện có ba ngôn ngữ: tiếng Việt, tiếng Anh và tiếng Trung giản thể.

## Chạy trên máy cá nhân

Cần Node.js 18 trở lên.

```bash
cp .env.example .env.local   # rồi điền giá trị thật vào .env.local
npm install
npm run dev
```

Không commit `.env.local`. File `.gitignore` đã chặn sẵn.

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
| `APPS_SCRIPT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | `api/sync-statement.js` | Bí mật |
| `ALLOWED_ORIGINS`, `ALLOW_QUERY_SECRET` | tùy chọn | Xem chú thích trong `.env.example` |

## Triển khai lên Vercel

1. Nhập cùng các biến ở trên vào Project, Settings, Environment Variables.
2. Deploy. `vercel.json` đã có tiêu đề bảo mật (CSP, HSTS...), quy tắc chuyển hướng đường dẫn và lịch chạy `api/sync-statement.js` mỗi 15 phút.
3. Làm theo `ADMIN_TODO.md` trước khi mở cho người dùng thật.

## Cấu trúc

```
api/                      hàm máy chủ của Vercel
  chat.js                 trợ lý Bé Lửa (gọi Groq, prompt nằm ở máy chủ)
  sync-statement.js       đồng bộ Google Sheets sang Supabase, chạy bằng cron
  og.js                   thẻ xem trước khi chia sẻ link chiến dịch
google-apps-script/       mã Apps Script xuất bảng sao kê thành JSON
supabase/security.sql     mẫu chính sách RLS (chưa chạy thử, xem ADMIN_TODO.md)
public/                   ảnh, manifest, sitemap, service worker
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

## Quản trị

Đăng nhập bằng email thuộc danh sách quản trị trong bảng `club_access_config` của Supabase. Chiến dịch có thể đặt **ngày kết thúc**, khi đó số ngày còn lại tự tính theo giờ Việt Nam. Chiến dịch không đặt ngày kết thúc vẫn dùng số ngày đã nhập như trước.

## Tài liệu kèm theo

- `ADMIN_TODO.md`: việc chủ dự án phải tự làm (đổi khóa, chạy SQL, kiểm tra).
- `AUDIT.md`: những gì đã sửa, đã kiểm tra bằng cách nào và chưa kiểm tra được gì.
