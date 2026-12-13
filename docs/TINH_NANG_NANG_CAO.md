# Các tính năng mới: hướng dẫn cho Ban Điều hành

Tài liệu này dành cho người đang quản lý web. Mỗi mục nói rõ ai thấy tính năng, bấm ở đâu, và điều gì cần cẩn thận. Việc bật thẻ nhúng và gửi bản tin có tài liệu riêng: `docs/THE_NHUNG.md` và `docs/BAN_TIN_HANG_THANG.md`.

## Lưu thành PDF (dùng chung cho áp phích, báo cáo, giấy xác nhận)

Ba mục in được đều dùng chung cách làm: bấm nút, hộp thoại in của trình duyệt mở ra với đúng một tờ A4. Chọn **Lưu dưới dạng PDF** ở ô máy in, khổ giấy A4, rồi lưu. Chrome và Edge in đúng màu nền. Nếu nền trắng bất thường, bật tùy chọn "Đồ họa nền" (Background graphics). Mã QR trên tờ in luôn trỏ về địa chỉ chính thức của web, kể cả khi bạn in từ bản Preview.

## 1. Nhật ký chi tiêu và hóa đơn đã che

Ai dùng: người được sửa chiến dịch (Ban Điều hành, hoặc Trưởng/Phó ban gửi đề xuất).

1. Mở chiến dịch ở chế độ sửa, vào tab **3. Hoạt động và Cơ cấu chi**.
2. Mỗi khoản chi có thêm ô **Ngày chi** và nút **Thêm ảnh hóa đơn (che trước khi tải)**.
3. Chọn ảnh JPG, PNG hoặc WebP (tối đa 12 MB). Kéo chuột (hoặc ngón tay) trên ảnh để phủ ô đen lên họ tên, số tài khoản, số điện thoại, địa chỉ nhà, mã QR và mã vạch. Có **Hoàn tác** và **Bỏ hết ô đen**.
4. Tích ô xác nhận "Mình đã che…", rồi bấm **Tải bản đã che lên**. Đổi ô đen (thêm, hoàn tác, bỏ) thì phải tích xác nhận lại.
5. Trang chiến dịch hiện ngày chi và liên kết **Xem hóa đơn (đã che thông tin cá nhân)** cạnh khoản đó. Báo cáo một trang đếm tỷ lệ khoản chi có chứng từ.

Điều cần biết:

- Ảnh gốc không rời khỏi máy bạn. Trình duyệt vẽ ô đen thẳng vào điểm ảnh, lưu thành ảnh JPEG mới (cạnh dài tối đa 1600 px, không còn thông tin EXIF) rồi mới tải lên. Ô đen là điểm ảnh thật, không phải lớp phủ có thể gỡ.
- Web không tự nhận ra chỗ nào cần che. Tích xác nhận là bạn cam đoan đã che hết, nên hãy phóng to xem lại trước khi tải. Che nhầm thì chọn lại ảnh gốc làm lại, ảnh đã tải lên Cloudinary không sửa được.
- Cloudinary lưu bản đã che. Muốn thay hóa đơn thì bấm **Gỡ ảnh** rồi thêm ảnh mới. Bản cũ vẫn nằm trong kho Cloudinary cho đến khi bạn xóa tay ở đó.

## 2. Áp phích A4 có mã QR

Ai dùng: mọi người, không cần đăng nhập. Nút **Áp phích A4 có mã QR (PDF)** nằm ở trang chi tiết mỗi chiến dịch.

Tờ áp phích có tên chiến dịch, thời gian, địa điểm và mã QR (62 mm) trỏ về trang chiến dịch kèm `?utm_source=poster`. Áp phích không in số tiền (giấy in không tự cập nhật) và không in số điện thoại. Thời gian lấy từ ô giờ giấc nhập tay trước, sau đó mới tới ngày diễn ra, nên điền đủ hai ô này trong trình sửa trước khi in.

## 3. Báo cáo sau chiến dịch, một trang

Ai dùng: mọi người. Nút **Báo cáo sau chiến dịch, 1 trang (PDF)** chỉ hiện khi chiến dịch đã kết thúc hoặc đã có báo cáo nghiệm thu.

Một tờ A4 gồm tổng thu, tổng chi, số dư, tối đa 4 chỉ số kết quả, tối đa 6 khoản chi (còn lại gộp thành "và N khoản khác"), tối đa 3 điểm nhấn và 3 ảnh nghiệm thu (chỉ nhận ảnh https). Tổng chi lấy từ sao kê nếu có khoản chi của chiến dịch đó. Chưa có thì lấy từ bảng kê khai khoản chi. Báo cáo không có tên người ủng hộ.

Báo cáo chỉ nói lại những gì đã công khai, nên nếu trang chiến dịch còn thiếu (chưa kê khai khoản chi, chưa có ảnh) thì tờ báo cáo cũng thiếu theo. Điền cho đủ trong trình sửa rồi in.

## 4. Giấy xác nhận tham gia thiện nguyện

Ai dùng: từng người, cho chính mình. Vào **Trang cá nhân**, tab **Lịch sử thiện nguyện**, bấm **Tải giấy xác nhận tham gia (PDF)**. Nút chỉ hiện khi bạn có ít nhất một hoạt động đã được Ban Điều hành xác nhận trên hệ thống và đã đặt tên hiển thị.

Giấy liệt kê tối đa 12 hoạt động (theo ngày xác nhận), có **mã tham chiếu** dạng `IGN-202612-3FA9C20B`. Mã này chỉ để Ban Điều hành tra lại hồ sơ cho nhanh. Nó **không phải chữ ký số**: ai cũng có thể in một tờ giấy khác nội dung. Giấy chỉ có giá trị khi có chữ ký và dấu của Ban Điều hành. Khi ai đó đưa giấy cho bạn, hãy đối chiếu mã với danh sách xác nhận trên hệ thống rồi mới ký.

## 5. Trình chiếu tại sự kiện

Mở `/trinh-chieu` (gõ thẳng địa chỉ, không có nút trên menu) trên máy nối với màn hình. Trang tự chạy qua các slide: giới thiệu CLB, tối đa 6 chiến dịch, rồi lời kết dẫn đến trang sao kê. Chiến dịch đang mở xếp trước, thiếu thì bù bằng chiến dịch gần đây đã kết thúc. Mỗi slide có mã QR, và có số tiền đã gây quỹ nếu chiến dịch có số liệu.

- Thêm `?s=12` để mỗi slide hiện 12 giây (nhận 5 đến 30, mặc định 9).
- Phím **←** và **→** đổi slide, **Space** tạm dừng, **F** toàn màn hình, **Esc** thoát. Thanh điều khiển ẩn sau 3 giây, di chuột để hiện lại.
- Trang có `noindex`, không nằm trong sơ đồ trang. Số tiền trên slide lấy từ web lúc mở, nên làm mới trang trước giờ chiếu.

## 6. Nhà tài trợ và trang riêng của từng đơn vị

Nhập tên nhà tài trợ trong trình sửa chiến dịch, tab **1. Thông tin và Mục tiêu**, ô **Nhà tài trợ và đơn vị đồng hành**: mỗi dòng một đơn vị, thêm ` | vai trò` sau tên nếu muốn (ví dụ `Công ty Ánh Sáng | Tài trợ quà`). Tối đa 12 đơn vị, bỏ dòng trùng tên.

Kết quả: tên hiện ở trang chiến dịch. Đơn vị chưa có trong danh sách tổ chức tin cậy được dẫn tới trang riêng `/nha-tai-tro/<tên-không-dấu>` liệt kê những chiến dịch đơn vị đã đồng hành. Trang `/nha-tai-tro` có thêm mục "Các đơn vị đã đồng hành".

**Hỏi ý kiến trước khi ghi tên.** Trang này công khai tên thật của doanh nghiệp, mà trang `/nha-tai-tro` cũ cố ý không nêu tên công ty nào. Chỉ nhập đơn vị đã đồng ý bằng tin nhắn hoặc thư, và lưu tin nhắn đó lại. Không có nút gỡ riêng một đơn vị khỏi mọi chiến dịch: muốn gỡ thì xóa dòng đó ở từng chiến dịch.

## 7. Link mời bạn bè

Trong **Trang cá nhân** của mình có nút **Mời bạn bè**, chép link dạng `https://…/?ref=<tên-đăng-nhập>`. Người mở link được web nhớ mã này 30 ngày trên chính trình duyệt đó, dòng `?ref=` biến mất khỏi thanh địa chỉ, và nếu họ tạo tài khoản thì mã đi kèm hồ sơ (trường `invited_by`). Mã chính là tên đăng nhập công khai của người mời, không lộ thêm gì. Hiện **không có phần thưởng** nào gắn với mã. Muốn đếm số người đăng ký qua link mời, chạy truy vấn thứ ba trong `supabase/giam-sat-7-ngay.sql`.

## 8. Thẻ nhúng và bản tin

Xem `docs/THE_NHUNG.md` và `docs/BAN_TIN_HANG_THANG.md`.
