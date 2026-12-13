# Bản tin hằng tháng

Web chỉ **thu** email người đăng ký bản tin, không tự gửi thư. Việc gửi làm qua Brevo (CLB đã dùng Brevo để gửi mã OTP đăng nhập). Mỗi tháng một lần, làm theo các bước dưới đây mất chừng một giờ, phần lớn là viết nội dung.

Mẫu thư nằm ở `docs/mau-ban-tin-thang.html`. Mẫu chỉ có tiếng Việt, rộng 600 px, nhẹ (dưới 10 KB), chữ có sẵn trong thư chứ không nằm trong ảnh.

## Mỗi tháng làm gì

1. **Xuất danh sách.** Vào trang Quản lý, tab **Bản tin**, bấm **Xuất CSV (chỉ người đang đăng ký)**. Tệp có bốn cột: `email`, `lang`, `created_at`, `unsubscribe_link`. Người đã hủy không có trong tệp. Cột `unsubscribe_link` ghi địa chỉ web CLB đang mở. Nếu bạn xuất từ bản Preview hay máy cá nhân, web tự dùng địa chỉ mặc định (`DEFAULT_ORIGIN`), nên link hủy không trỏ vào địa chỉ tạm.

2. **Nhập vào Brevo.** Brevo, Contacts, Import contacts. Ghép cột `email` vào `EMAIL`, cột `unsubscribe_link` vào một thuộc tính mới tên `HUY_LINK` (kiểu Text, tạo một lần, tháng sau ghép lại như cũ). **Tạo danh sách mới cho mỗi tháng**, ví dụ "Bản tin 2027-01", và chỉ gửi vào danh sách đó. Lý do: người vừa hủy trên web sẽ vắng mặt trong tệp mới, nhưng vẫn nằm trong danh sách cũ ở Brevo từ lần nhập trước, và họ sẽ nhận thư nếu bạn gửi lại vào danh sách cũ.

3. **Viết thư.** Brevo, Campaigns, Email, tạo chiến dịch, chọn thiết kế **Paste your code**, dán toàn bộ nội dung `mau-ban-tin-thang.html`. Thay mọi chỗ trong dấu `[ ]` bằng nội dung thật (danh sách ở mục dưới). Dấu `{{ ... }}` là biến của Brevo, giữ nguyên.

4. **Gửi thử.** Gửi cho hai người trong CLB, xem ở Gmail, một hộp thư khác và điện thoại. Bấm thử cả hai liên kết hủy: "Hủy nhận bản tin" phải mở được trang xác nhận hủy của web, "Hủy qua Brevo" phải mở được trang của Brevo.

5. **Gửi thật** vào danh sách của tháng, từ địa chỉ người gửi đã được Brevo xác thực (cùng địa chỉ đang gửi mã OTP là được).

6. **Dọn danh sách.** Hai đường hủy cùng hợp lệ, nhưng chỉ đường "Hủy nhận bản tin" cập nhật thẳng danh sách trên web. Ai hủy qua Brevo thì vào Brevo xem mục Unsubscribed/Blocklisted, rồi xóa email đó ở tab Bản tin của trang Quản lý (nút xóa của từng dòng, có hỏi lại trước khi xóa).

## Điền gì vào các chỗ trong `[ ]`

| Chỗ trống | Viết gì |
| --- | --- |
| `[THÁNG/NĂM]` | Ví dụ `01/2027`, có ở tiêu đề thư và đầu thư. |
| Dòng xem trước | Một câu khoảng 60 đến 90 ký tự hiện cạnh tiêu đề trong hộp thư. Không hiện trong thân thư. |
| Lời chào | Hai đến ba câu: tháng vừa rồi làm được gì, cảm ơn ai. Viết như kể cho người quen nghe. |
| Hai hoạt động | Mỗi hoạt động một đến hai câu: ai tham gia, làm gì, kết quả bằng con số nếu có, và link trang chiến dịch. Muốn thêm hoạt động thì sao chép nguyên một khối `<tr>` trong phần "Tháng này tụi mình làm gì". |
| Ảnh (tùy chọn) | Ảnh https, rộng 552 px, dưới 150 KB, kèm một câu mô tả (ai, ở đâu, đang làm gì). Không có ảnh thì xóa cả khối. |
| `[SỐ TIỀN THU]`, `[SỐ TIỀN CHI]` | Lấy từ trang Sao kê, đúng tổng của tháng đó. Tiền chi phải khớp với các khoản đã công khai. |
| Sắp tới | Một sự kiện: tên, ngày giờ, địa điểm, và một câu nói người đọc có thể làm gì. |
| Nút | Một nút duy nhất, chữ nói rõ việc sẽ xảy ra, ví dụ "Xem các chiến dịch đang mở". |

## Điều không được đưa vào thư

- Tên người ủng hộ, số điện thoại hay email cá nhân. Thư chỉ nêu chiến dịch, con số và việc làm.
- Danh sách người nhận. Brevo gửi từng người một nên không lộ danh sách. Nếu có lúc phải gửi tay bằng Gmail thì dùng BCC.
- Danh sách mua hoặc xin từ nơi khác. Chỉ gửi cho người đã tự đăng ký trên web.

## Gửi bằng ngôn ngữ khác

Cột `lang` trong tệp cho biết người đó đăng ký bằng tiếng nào (`vi`, `en`, `zh`). Mẫu hiện chỉ có tiếng Việt. Muốn gửi bản tiếng Anh hoặc tiếng Trung thì sao chép mẫu, dịch chữ trong thư (kể cả hai dòng chân thư), và khi nhập vào Brevo lọc theo cột `lang` thành các danh sách riêng. Số người đăng ký theo từng ngôn ngữ hiện ngay trên tab Bản tin.

## Tần suất và tên miền

Mỗi tháng một thư là đủ, ít hơn cũng không sao. Mẫu ghi link Sao kê theo `ignisia-ptnk-web.vercel.app`. Khi chuyển tên miền thì sửa link đó (xem `docs/DOI_TEN_MIEN.md`).
