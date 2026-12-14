# Nhúng thẻ chiến dịch vào website khác

Thẻ nhúng là một khung nhỏ (ảnh, tên chiến dịch, tóm tắt, thanh tiến độ và một nút) để đặt lên website của trường, của đối tác hoặc của nhà tài trợ. Thẻ không có form quyên góp. Nút trong thẻ mở trang chiến dịch ở tab mới, kèm `?utm_source=embed` để mình biết lượt vào đến từ thẻ.

Mặc định tính năng này **tắt**. Mọi trang của web đang gửi `X-Frame-Options: SAMEORIGIN` và `frame-ancestors 'self'`, nên website khác nhúng thử sẽ chỉ thấy khung trắng. Chặn như vậy là có chủ ý, để không ai phủ một trang giả lên trên trang của CLB. Bật nhúng chỉ nới đúng đường dẫn `/nhung/`, các trang còn lại giữ nguyên.

## Bật nhúng (làm một lần)

Mình không tự sửa `vercel.json` vì tệp này còn giữ cron và rewrites. Tụi mình viết một script chỉ đụng tới phần tiêu đề, và chỉ chạy khi bạn gõ lệnh.

1. Xem trạng thái hiện tại, lệnh này không ghi gì:

   ```
   node scripts/enable-embed.mjs
   ```

2. Chạy thử với `--dry-run` để xem `vercel.json` sẽ thành thế nào:

   ```
   node scripts/enable-embed.mjs --on --allow "https://ptnk.edu.vn https://*.doitac.org" --dry-run
   ```

   Bỏ `--allow` thì mọi website https đều nhúng được. Thẻ chỉ chứa thông tin đã công khai và một liên kết, nên rủi ro thấp, nhưng nếu biết rõ nơi cần đặt thì nên liệt kê. Chỉ nhận ba dạng giá trị: `'self'`, `https:` và `https://ten-mien` (có thể `https://*.ten-mien`). Script từ chối `*`, `http:` và chữ lạ.

3. Chạy thật (bỏ `--dry-run`), rồi commit `vercel.json` lên nhánh `dot-12` để Vercel dựng bản Preview.

4. Kiểm tra trên bản Preview. Trên Windows dùng `curl.exe` (không phải `curl`):

   ```
   curl.exe -I https://<địa-chỉ-preview>/nhung/chien-dich/pinocchia25
   curl.exe -I https://<địa-chỉ-preview>/
   ```

   - Địa chỉ đầu: **không** được còn dòng `x-frame-options`, và dòng `content-security-policy` phải có `frame-ancestors 'self' ...` đúng danh sách bạn đã cho.
   - Địa chỉ thứ hai (trang chủ): **phải còn** `x-frame-options: SAMEORIGIN` và `frame-ancestors 'self'`.

   Nếu kết quả khác hai điều trên thì chạy `node scripts/enable-embed.mjs --off`, đừng gộp vào `main`. Script đổi nguồn của nhóm tiêu đề chung thành `/((?!nhung/).*)`. Mình chưa kiểm chứng được cách Vercel xử lý mẫu này, nên bước thử trên Preview là bắt buộc.

5. Đạt thì gộp vào `main`, rồi tăng số phiên bản bộ nhớ đệm trong `public/sw.js` nếu bạn đang phát hành cùng một đợt.

Tắt lại bất cứ lúc nào bằng `node scripts/enable-embed.mjs --off`. Khi đó `vercel.json` trở về như trước khi bật.

## Lấy mã và đặt vào web khác

1. Đăng nhập bằng tài khoản Quản trị hoặc Trưởng/Phó ban, mở trang chi tiết một chiến dịch.
2. Bấm **Mã nhúng thẻ chiến dịch**, rồi **Chép mã**.
3. Dán đoạn `<iframe ...>` vào trang đích. Khung gợi ý rộng 360 px, cao 460 px. Thẻ tự co theo chiều rộng đến tối đa 420 px.
4. Web đích dùng tiếng Anh hay tiếng Trung thì đổi `?lang=vi` ở cuối địa chỉ thành `?lang=en` hoặc `?lang=zh`.

Mở web ở địa chỉ CLB đã biết (`ignisia-ptnk-web.vercel.app`, `ignisia-ptnk.org`) thì mã dùng đúng địa chỉ đó. Mở từ bản Preview hay máy cá nhân thì mã dùng địa chỉ mặc định của web (`DEFAULT_ORIGIN` trong `src/lib/seoFeeds.js`), để mã chép lúc thử không trỏ vào địa chỉ tạm. Hệ quả: thẻ trong mã chỉ hiện được sau khi bản có bật nhúng đã gộp vào `main`. Trước đó, thử bằng `curl.exe -I` như bước 4.

## Thẻ có gì và không có gì

- Có: ảnh, danh mục và ngày, tên (tối đa hai dòng), tóm tắt (tối đa ba dòng), thanh tiến độ khi chiến dịch có mục tiêu, nút mở trang chiến dịch, dòng "Thu chi công khai".
- Không có: tên người ủng hộ, form quyên góp, đăng nhập, thanh điều hướng, chân trang, Bé Lửa.
- Số liệu lấy từ nguồn công khai (bảng chiến dịch và cấu hình chung), cùng thứ tự ưu tiên với trang chiến dịch. Sửa chiến dịch xong thì thẻ cập nhật ở lần tải trang sau.
- Chiến dịch không có mã khớp thì thẻ hiện thông báo không tìm thấy, không báo lỗi.

## Tìm kiếm và tốc độ

- Trang nhúng có thẻ `noindex` và không nằm trong sơ đồ trang. Mình **không** chặn `/nhung/` trong `robots.txt`, vì chặn thì công cụ tìm kiếm không đọc được thẻ `noindex` và có thể vẫn liệt kê địa chỉ trần.
- Trang nhúng không đăng ký service worker. Nó vẫn tải gói JavaScript chính của web (khoảng 170 KB nén gzip, số đo ước lượng bằng esbuild), nhưng không tải phần ứng dụng chính. Đặt nhiều thẻ trên một trang thì mỗi khung tải riêng, nên đặt ít thẻ và để `loading="lazy"` như trong mã mẫu.

## Khi đổi tên miền

Sau khi chuyển sang `ignisia-ptnk.org` (xem `docs/DOI_TEN_MIEN.md`), chép lại mã nhúng và nhờ các web đối tác thay. Mã cũ vẫn chạy chừng nào tên miền cũ còn trỏ về cùng một bản triển khai và `frame-ancestors` còn cho phép nơi đó.
