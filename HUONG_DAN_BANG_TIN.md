# Hướng dẫn: Bảng tin CLB, Bảng tin mạng xã hội, Chiến dịch và Workshop ấn phẩm

Tài liệu này dành cho quản trị viên. Mọi thao tác dưới đây cần đăng nhập tài khoản có quyền sửa.

## 1. Đăng bài ở "Tin từ CLB"

1. Vào trang mạng xã hội, chọn tab **Tin từ CLB**, bấm **Viết bài** (hoặc dùng khung soạn bài ở đầu tab).
2. Gõ nội dung. Có thể dán ảnh bằng **Ctrl+V**, kéo thả ảnh vào khung, hoặc bấm nút chọn ảnh. Ảnh được thu nhỏ về tối đa 1920 px trước khi tải lên nên web không nặng.
3. Ảnh đầu tiên là **ảnh bìa**. Muốn đổi, bấm **Đưa lên đầu** ở ảnh muốn làm ảnh bìa.
4. Bấm **Đăng bài** (hoặc **Ctrl+Enter**). Quản trị viên đăng thẳng. Thành viên thường gửi bài ở trạng thái chờ duyệt.
5. Đang gõ dở mà lỡ đóng trang: nội dung được lưu nháp trên máy này (khóa `ignisia:social-draft:v1`). Mở lại sẽ có ghi chú khôi phục và nút **Xóa nháp**.

## 2. Bảng tin mạng xã hội (Facebook, TikTok): lấy đủ chữ và ảnh

Facebook chặn máy chủ đọc nội dung bài, nên web **không thể đảm bảo tự lấy đủ chữ và ảnh chỉ từ đường link**. Cách chắc chắn nhất là lấy ngay trên trình duyệt của bạn (đang đăng nhập Facebook), bằng một trong các cách sau, xếp từ dễ đến khó.

### Cách A. Bookmarklet (khuyên dùng)

Chỉ cài một lần:

1. Bấm **Thêm từ link** để mở cửa sổ thêm bài. Mục **Lấy đủ chữ và ảnh từ Facebook (khuyên dùng): bookmarklet** đang mở sẵn.
2. Bấm **Sao chép mã**. Trên trình duyệt, tạo một dấu trang mới (Ctrl+D), đặt tên là `Lấy bài Ignisia`, rồi dán mã vào ô địa chỉ (URL) của dấu trang đó.

Mỗi lần dùng:

1. Mở bài Facebook **trên trang riêng của bài** (bấm vào thời gian đăng của bài để mở trang riêng), đợi ảnh tải xong.
2. Nếu bài dài, tự bấm **Xem thêm** cho hiện hết chữ. Bookmarklet cũng cố tự bấm giúp.
3. Bấm dấu trang vừa tạo. Hộp thông báo cho biết đã lấy được bao nhiêu ký tự chữ và bao nhiêu ảnh. Nội dung được chép vào bộ nhớ tạm.
4. Quay lại web, bấm vào ô **Dán dữ liệu từ bookmarklet vào đây** và dán (**Ctrl+V**). Chữ, ảnh và đường link tự điền (nếu không tự điền, bấm **Điền dữ liệu**).
5. Kiểm tra lại, bấm **Lưu bài**.

Lưu ý:

- Ảnh trên Facebook có đường dẫn hết hạn sau một thời gian. Web tự chép ảnh sang Cloudinary khi lưu (có thanh tiến trình). Ảnh nào chép không được sẽ có viền vàng, bạn nên tải ảnh đó về rồi dán lại bằng Ctrl+V.
- Nếu hộp thông báo báo "Không đọc được nội dung", bạn đang ở trang danh sách chứ chưa ở trang riêng của bài, hoặc Facebook chưa tải xong. Mở lại trang riêng của bài rồi thử lại.
- Facebook đổi giao diện thường xuyên, nên đôi khi bookmarklet đọc thiếu. Khi đó dùng Cách B.

### Cách B. Dán tay (chắc chắn nhất)

1. Trong cửa sổ thêm bài, dán link bài vào ô **Link bài Facebook / video / TikTok**.
2. Mở bài Facebook, chọn toàn bộ chữ, sao chép, dán vào ô **Nội dung bài**.
3. Ảnh: bấm chuột phải vào ảnh, chọn sao chép ảnh, quay lại web rồi bấm **Ctrl+V**. Hoặc lưu ảnh về máy rồi kéo thả vào khung. Nhiều ảnh thì làm lần lượt.
4. Bấm **Lưu bài**.

### Cách C. Dán danh sách link ảnh

Nếu bạn đã có link ảnh (đuôi `.jpg`, `.png`, link Cloudinary...), dán mỗi link một dòng vào ô **Hoặc dán link ảnh**. Web sẽ chép sang Cloudinary khi lưu.

### Cách D. Tải dữ liệu từ Facebook (khi cần nhập hàng loạt)

Vào **Cài đặt Facebook, Thông tin của bạn trên Facebook, Tải thông tin của bạn** (với trang CLB: **Trung tâm tài khoản** hoặc **Công cụ trang**). Chọn định dạng JSON, mục **Bài viết**. Tệp tải về chứa đủ chữ và ảnh, có thể dùng để dán lại từng bài.

### Cách E. Facebook Graph API (làm sau nếu cần tự động hoàn toàn)

Cần tạo ứng dụng Facebook và lấy mã truy cập của Trang. Mã này là bí mật, **chỉ đặt trong biến môi trường Vercel, không bao giờ ghi vào file mã nguồn**. Nếu muốn, có thể bổ sung một hàm máy chủ đọc bài qua API này sau.

### Video Facebook và TikTok

Bài video hiện ảnh bìa và nút phát. Bấm vào mới tải trình phát nhúng (giúp trang mở nhanh). Nếu mạng xã hội chặn nhúng, web hiện nút mở bài gốc.

### Sau khi lưu mà không thấy bài?

Từ bản này, sau khi lưu web **tự chuyển sang đúng tab và cuộn tới bài vừa lưu**, đồng thời hiện thông báo kết quả. Nếu vẫn không thấy, kiểm tra theo thứ tự:

1. Thông báo có nói "đã lưu" không? Nếu báo lỗi, đọc nội dung lỗi (thiếu quyền, trùng đường dẫn, chưa chạy SQL mới).
2. Bài có đang ở trạng thái **chờ duyệt** hoặc **ẩn**? Quản trị viên mở tab tương ứng để duyệt.
3. Link trùng với một bài đã có: web hiện nút **Mở bài đã có** thay vì tạo bản trùng.
4. Tải lại trang bằng Ctrl+F5. Nếu vừa cập nhật web, thiết bị di động cần mở lại hai lần để lấy phiên bản cache mới.

## 3. Chiến dịch và Workshop ấn phẩm

Vào trang **Chiến dịch**, bấm **Tạo dự án / Workshop** (hoặc nút sửa trên thẻ chiến dịch).

### Nhập tiền

Các ô tiền nhận kiểu gõ quen thuộc ở Việt Nam: `1500000`, `1.500.000`, `1,500,000`, `1500000đ`, `500k`, `2tr`, `1,5tr`, `2 triệu`. Dưới ô hiện ngay số đã hiểu (ví dụ `= 1.500.000 đ`). Rời khỏi ô thì số tự được định dạng.

### Khi bấm Lưu

- Thiếu tên, số tiền không hiểu được, link đăng ký không bắt đầu bằng `https://`, dòng chi tiêu thiếu tên: cửa sổ **tự chuyển về tab có lỗi** và báo rõ lỗi gì. Trước đây có thể bấm Lưu ở tab 2 đến 4 mà không có phản hồi nào.
- Lưu lỗi (mất mạng, thiếu quyền): cửa sổ **vẫn mở, nội dung còn nguyên**, bấm Lưu lại là được. Bấm nhiều lần vẫn chỉ tạo **một** chiến dịch (cùng một mã).
- Máy chủ chỉ cập nhật giao diện **sau khi** đã lưu xong, nên khi lỗi không có chuyện hiện nửa vời.
- Cấu hình chung của CLB (thông báo, liên kết mạng xã hội...) được đọc lại từ máy chủ ngay trước khi lưu và chỉ thay phần chi tiết của chiến dịch này, nên không bị đè lên thay đổi người khác vừa lưu.

### Bản nháp

Đang sửa dở mà đóng cửa sổ hoặc nhấn Esc: web hỏi lại và giữ nội dung thành bản nháp trên máy này (khóa `ignisia:campaign-draft:v1:...`). Lần sau mở lại có thanh **Khôi phục** hoặc **Bỏ nháp**. Bản nháp chỉ nằm trên trình duyệt của bạn, không gửi đi đâu.

### Workshop ấn phẩm

Chọn **Hiển thị ở thẻ** là Workshop / Ấn phẩm để có thêm: ngày giờ và địa điểm tổ chức, link form đăng ký, khối bảng giá và gói ủng hộ ở tab 2, hạng mục chi và nghiệm thu ở tab 3 và 4. Ảnh tải lên được thu nhỏ trước khi gửi; tải nhiều ảnh mà một ảnh lỗi thì các ảnh còn lại vẫn được giữ.

## 4. Nếu thấy lag

- Bảng tin chỉ vẽ lại bài nào thay đổi, ảnh tải lười, video chỉ tải khi bấm. Nếu máy yếu vẫn chậm, thử bớt số ảnh mỗi bài (nên dưới 10) và dùng ảnh đã thu nhỏ.
- Bài rất dài tự gập lại, bấm **Xem thêm** để mở.
- Sau khi cập nhật web, tải lại trang bằng Ctrl+F5 để xóa cache cũ.
