# IGNISIA PTNK

Website của câu lạc bộ thiện nguyện IGNISIA, học sinh Trường Phổ thông Năng khiếu (ĐHQG-HCM). Trang nhận đóng góp qua VietQR, đưa thu chi từ Google Sheets lên trang sao kê công khai, và đăng biên bản bàn giao sau mỗi chuyến đi. Phần không gian nội bộ dành cho thành viên đăng nhập.

## Công nghệ

- React 18, Vite 5, Tailwind CSS 3.4, lucide-react, recharts
- Supabase: cơ sở dữ liệu, đăng nhập, phân quyền cấp hàng (RLS)
- Vercel: hosting, hàm serverless trong `api/`, Cron đồng bộ sao kê mỗi 15 phút
- Google Apps Script: xuất dữ liệu từ Google Sheets (`google-apps-script/Code.gs`)
- Cloudinary: tải ảnh lên (unsigned preset)
- Groq: trợ lý Bé Lửa (gọi qua `api/chat.js`, khóa không đến trình duyệt)

## Chạy trên máy

```bash
npm install
cp .env.example .env.local   # rồi điền giá trị thật vào .env.local
npm run dev
```

Không có biến Supabase thì web vẫn chạy bằng dữ liệu mặc định trong `src/data/`, và đăng nhập cục bộ chỉ hoạt động ở chế độ `npm run dev`. Danh sách đầy đủ các biến môi trường và ý nghĩa nằm trong `.env.example`.

Kiểm tra bản build trước khi đẩy lên:

```bash
npm run build
npm run preview
```

## Triển khai lên Vercel

1. Nhập repo vào Vercel, framework tự nhận Vite.
2. Thêm các biến trong `.env.example` vào Settings > Environment Variables. Biến có tiền tố `VITE_` là công khai. `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` là bí mật và không được thêm tiền tố `VITE_`.
3. `vercel.json` đã khai báo header bảo mật (CSP, HSTS, X-Frame-Options), lịch Cron `*/15 * * * *` gọi `/api/sync-statement`, và chuyển hướng bộ thu thập Facebook, Zalo sang `/api/og` để có thẻ xem trước đúng.

## Luồng dữ liệu sao kê

1. Ban phụ trách ghi từng khoản thu chi vào Google Sheets (sheet `SaoKe`, các cột ghi trong `google-apps-script/Code.gs`).
2. Apps Script xuất sheet thành JSON.
3. Vercel Cron gọi `/api/sync-statement` mỗi 15 phút. Hàm đọc JSON, bỏ các giao dịch đã có và ghi giao dịch mới vào bảng `transactions` của Supabase.
4. Trang sao kê đọc từ Supabase. Nếu Supabase chưa cấu hình hoặc chưa có giao dịch nào, trang đọc trực tiếp từ Apps Script qua `VITE_APPS_SCRIPT_URL`. Nếu cả hai đều thiếu, danh sách giao dịch trống và trang hiện trạng thái chưa kết nối, nên bản triển khai thật cần có ít nhất một trong hai nguồn. Giờ cập nhật gần nhất hiện ngay trên trang.

## Bảo mật

Khóa anon của Supabase và mọi biến `VITE_*` nằm trong JavaScript công khai. Vì vậy phần kiểm tra quyền trong React chỉ để ẩn hiện giao diện. Bảo vệ thật sự phải nằm ở cơ sở dữ liệu.

- Áp dụng `supabase/security.sql` bằng SQL Editor của Supabase. File gồm các chính sách RLS (dữ liệu công khai ai cũng đọc, chỉ quản trị viên ghi; dữ liệu nội bộ chỉ thành viên đọc) và hàm riêng để lấy mã số học sinh. File này là bản mẫu, hãy chạy thử trên project thử nghiệm trước và sửa email quản trị ngay trong SQL Editor, không điền email thật vào file rồi commit.
- Đặt quản trị viên trong bảng `club_access_config` thay vì `VITE_ADMIN_EMAILS`, vì biến đó bị đóng gói công khai.
- `api/chat.js` giữ chỉ dẫn gốc của trợ lý ở máy chủ, giới hạn 15 lượt hỏi mỗi phút theo IP và chỉ nhận yêu cầu từ cùng tên miền. Bộ đếm lượt hỏi nằm trong bộ nhớ từng instance, nên nếu cần chặt hơn hãy chuyển sang Upstash Redis hoặc Vercel KV.
- `api/sync-statement.js` yêu cầu `CRON_SECRET` trong header. Đường dẫn `?secret=` bị tắt mặc định vì URL bị ghi vào nhật ký.
- Cloudinary unsigned preset cho phép bất kỳ ai biết tên preset tải ảnh lên. Trong Cloudinary, giới hạn định dạng, dung lượng tối đa và thư mục đích của preset.
- Supabase Auth: bật xác nhận email, và cân nhắc tắt đăng ký mở rồi mời thành viên qua email.
- Nếu một khóa từng bị dán vào nơi công khai hoặc gửi qua tin nhắn, hãy tạo khóa mới và thu hồi khóa cũ ngay.

## Giao diện

Màu và kiểu chữ khai báo một chỗ:

- `src/index.css`: biến CSS (`--bg-paper`, `--line-ink`, `--ink-primary`, `--accent-ember`, `--signal-moss`...)
- `tailwind.config.js`: ánh xạ biến thành class (`bg-paper`, `border-line`, `text-ink`, `text-ember`, `text-moss`). Thang `slate` được đặt lại thành xám ấm nên class `slate-*` cũ vẫn đúng tông.

Quy ước: nền giấy ấm, chữ mực đậm, một màu nhấn đỏ gạch, xanh rêu cho tiền thu vào, đỏ rượu cho cảnh báo. Không dùng gradient, bóng phát sáng, hiệu ứng xuất hiện chuyển động. Chỉ giữ chuyển màu viền và chữ khoảng 150ms.

## Đa ngôn ngữ

`src/lib/i18n.jsx` dịch giao diện sang tiếng Anh và tiếng Trung giản thể.

- `TRANSLATIONS`: các khóa kiểu `hero.title`, gọi bằng `t('hero.title')`.
- `AUTO_PHRASES`: câu tiếng Việt viết trực tiếp trong JSX, khớp không phân biệt hoa thường. Đổi chữ trong JSX thì phải đổi khóa tương ứng ở đây.
- `DYNAMIC_PATTERNS`: các tiêu đề có phần thay đổi, ví dụ `Tên chiến dịch | Chiến dịch IGNISIA PTNK`.

## Cấu trúc thư mục

```
api/                 hàm serverless (chat, sync-statement, og)
google-apps-script/  mã Apps Script xuất sao kê
public/              ảnh, manifest, service worker, robots, sitemap
src/components/      các khối giao diện
src/data/            dữ liệu mặc định khi chưa có Supabase
src/lib/             Supabase, Cloudinary, i18n
supabase/            SQL phân quyền
```
