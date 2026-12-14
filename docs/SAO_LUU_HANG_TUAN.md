# Sao lưu dữ liệu mỗi tuần

Gói Free của Supabase không có khôi phục theo thời điểm. Nếu ai đó lỡ xóa một bảng, hoặc một tệp SQL chạy sai, cách duy nhất lấy lại dữ liệu là có sẵn một bản sao. Script `scripts/backup-csv.mjs` xuất các bảng chính ra tệp CSV, mở được bằng Excel hoặc Google Sheets.

## Cần gì trước khi chạy

- Node 20.6 trở lên (máy bạn đang dùng Node 22 là đủ).
- Tệp `.env.local` ở thư mục gốc dự án có hai dòng: địa chỉ Supabase (`VITE_SUPABASE_URL` hoặc `SUPABASE_URL`) và `SUPABASE_SERVICE_ROLE_KEY`. Khóa này bỏ qua mọi phân quyền, nên **chỉ để trong `.env.local` trên máy bạn**. Đừng đưa lên Git, đừng gửi qua tin nhắn, đừng dán vào tài liệu. Script không in khóa ra màn hình và không ghi khóa vào tệp nào.
- Một thư mục đích chỉ Ban Điều hành xem được (ví dụ một thư mục Google Drive for desktop không chia sẻ rộng).

## Chạy một lần

Mở terminal ở thư mục gốc dự án:

```
node --env-file=.env.local scripts/backup-csv.mjs --out "D:\Drive\Ignisia-backup"
```

Mỗi lần chạy tạo một thư mục con theo ngày, ví dụ `Ignisia-backup\2026-12-14\`, trong đó có mỗi bảng một tệp `.csv` và một tệp `manifest.json` ghi bảng nào xong, bảng nào bị bỏ qua, bao nhiêu dòng. Không ghi đè bản của ngày khác.

Mã thoát: `0` là xong, `1` là có bảng lỗi hoặc tùy chọn sai, `2` là thiếu biến môi trường.

## Hai chế độ

| Chế độ | Lệnh thêm | Gồm gì |
| --- | --- | --- |
| Công khai (mặc định) | không | Chiến dịch, giao dịch, cài đặt và nội dung trang, lịch, bài mạng xã hội, hỏi đáp, ghi chú Bé Lửa, tổ chức tin tưởng, hành trình, và bảng nhân sự chỉ gồm ban và chức vụ (không có họ tên) |
| Đầy đủ | `--with-private` | Thêm nhân sự đủ cột (có họ tên, lớp, liên hệ), cấu hình quyền, danh sách email bản tin, lời nhắn nhà tài trợ, câu hỏi gửi CLB, task, bài nộp, đề xuất, nhật ký quản trị, thông báo (có thông báo riêng của từng người) |

Chế độ đầy đủ chứa dữ liệu cá nhân. Chỉ chạy khi thư mục đích do Ban Điều hành kiểm soát, và đừng để chung với bản công khai. Có thể chọn riêng vài bảng, ví dụ `--tables sponsor_inquiries,club_questions` (nên làm trước khi hoàn tác `dot-12b` hoặc `dot-12c`).

Bảng nào chưa tồn tại (chưa chạy tệp SQL tương ứng) sẽ được bỏ qua và ghi vào `manifest.json`, không làm hỏng cả lần sao lưu.

## Đặt lịch chạy mỗi tuần trên Windows

1. Mở **Task Scheduler**, chọn **Create Basic Task**, đặt tên "Ignisia sao luu CSV", chọn **Weekly**, một giờ máy chắc chắn đang bật (ví dụ Chủ nhật 21:00).
2. Ở bước **Action**, chọn **Start a program** và điền:
   - Program/script: `cmd.exe`
   - Add arguments: `/c node --env-file=.env.local scripts/backup-csv.mjs --out "D:\Drive\Ignisia-backup"`
   - Start in: đường dẫn thư mục gốc dự án (nơi có `.env.local`)
3. Chạy thử bằng cách bấm chuột phải vào tác vụ, **Run**, rồi mở thư mục đích xem đã có thư mục ngày hôm nay và `manifest.json` chưa.

Máy tắt đúng giờ hẹn thì lần đó bị lỡ. Trong **Properties, Settings** bật "Run task as soon as possible after a scheduled start is missed".

## Việc nên làm đều đặn

- Mở `manifest.json` của bản mới nhất và kiểm tra không có bảng nào `"ok": false` ngoài các bảng bạn biết chưa tạo.
- Giữ khoảng bốn bản gần nhất, xóa bản cũ hơn nếu chứa dữ liệu cá nhân.
- Mỗi quý, thử mở một tệp CSV để chắc là đọc được tiếng Việt có dấu (tệp có BOM nên Excel hiểu đúng).
- Thư mục `backup/` mặc định đã được `.gitignore` chặn. Nếu bạn đặt `--out` bên trong dự án, đừng đổi tên thư mục này thành tên khác chưa được chặn.

## Giới hạn cần biết

- CSV là ảnh chụp dữ liệu, không phải bản sao cơ sở dữ liệu. Khôi phục nghĩa là nhập lại từng bảng bằng tay hoặc bằng một tệp SQL `insert`. Hàm, chính sách phân quyền và trigger không nằm trong CSV, chúng nằm trong các tệp `supabase/*.sql` của dự án.
- Ảnh trên Cloudinary không nằm trong bản sao lưu này. Chúng đã nằm ở Cloudinary và dự án chỉ lưu đường dẫn.
- Nếu một bảng có hơn 500.000 dòng, script dừng và báo lỗi thay vì chạy mãi. Với quy mô hiện tại điều này chưa xảy ra.
