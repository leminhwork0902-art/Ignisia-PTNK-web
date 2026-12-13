# Chuyển sang tên miền ignisia-ptnk.org

Hiện tại web chạy ở `ignisia-ptnk-web.vercel.app`. Tên miền `ignisia-ptnk.org` đã được hỗ trợ song song ở những chỗ không cần sửa tay (kiểm tra nguồn gọi API, sitemap, ảnh chia sẻ). Chỉ đổi tên miền chính khi CLB đã duyệt và đã mua tên miền.

## Đang hoạt động cho cả hai tên miền

- `api/chat.js`, `api/translate.js`, `api/push-send.js` chấp nhận lệnh gọi từ chính tên miền đang mở trang, nên không cần khai báo thêm khi gắn `ignisia-ptnk.org` vào cùng dự án Vercel. Biến `ALLOWED_ORIGINS` chỉ cần khi có tên miền khác (ví dụ bản xem trước ở địa chỉ riêng).
- `api/og.js` nhận ra cả `ignisia-ptnk.org`, `www.ignisia-ptnk.org` và `ignisia-ptnk-web.vercel.app`, link chia sẻ dùng đúng tên miền người xem đang mở.
- `public/robots.txt` trỏ tới hai sitemap: `sitemap.xml` (vercel.app) và `sitemap-org.xml` (ignisia-ptnk.org).

## Sáu bước khi muốn lấy ignisia-ptnk.org làm tên miền chính

1. **Mua và gắn tên miền.** Vercel, Project, Settings, Domains, thêm `ignisia-ptnk.org` và `www.ignisia-ptnk.org`; trỏ DNS theo hướng dẫn Vercel hiển thị; chờ chứng chỉ HTTPS báo xanh.
2. **Sửa bảy nơi đang ghi cứng tên miền cũ:** `src/lib/site.js` (`SITE_ORIGIN`), `src/lib/seoFeeds.js` (`DEFAULT_ORIGIN`, địa chỉ in trong mã QR áp phích và mã nhúng khi mở từ bản xem trước), `api/og.js` (`SITE_ORIGIN`), `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `public/sitemap.xml`, `public/robots.txt`, đuôi `UID` trong `src/lib/ics.js`. Mẫu bản tin `docs/mau-ban-tin-thang.html` cũng ghi link Sao kê theo tên miền cũ; sửa trước khi gửi bản tin đầu tiên sau khi đổi.
3. **Supabase.** Authentication, URL Configuration: đặt Site URL là `https://ignisia-ptnk.org` và thêm cả hai tên miền vào Redirect URLs, nếu không link đăng nhập trong email sẽ quay về tên miền cũ hoặc bị từ chối.
4. **Biến môi trường Vercel.** Nếu có dùng `ALLOWED_ORIGINS`, thêm `https://ignisia-ptnk.org,https://www.ignisia-ptnk.org`; bấm Redeploy để biến có hiệu lực.
5. **Chuyển hướng.** Giữ `ignisia-ptnk-web.vercel.app` chạy thêm vài tháng để link cũ trên fanpage không chết; sau đó đặt chuyển hướng 301 từ tên miền cũ sang tên miền mới trong Vercel (Domains, Redirect to).
6. **Báo công cụ tìm kiếm và kiểm tra.** Gửi `https://ignisia-ptnk.org/sitemap.xml` trong Google Search Console; thử đăng nhập OTP, mở một link chia sẻ chiến dịch, tải `calendar.ics`, hỏi Bé Lửa một câu, rồi xem tab Giám sát có lỗi mới không. Sau thay đổi này tăng số phiên bản bộ nhớ đệm trong `public/sw.js`.

## Khi chưa sẵn sàng

Không làm gì cả: web vẫn chạy bình thường ở tên miền hiện tại. Đừng sửa `SITE_ORIGIN` trước khi tên miền mới mở được, vì ảnh chia sẻ và lịch sẽ trỏ vào địa chỉ chưa có.
