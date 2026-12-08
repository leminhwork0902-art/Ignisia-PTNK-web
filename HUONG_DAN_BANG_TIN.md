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

Chỉ cài một lần (và **cài lại mỗi khi web được cập nhật bookmarklet**, vì dấu trang cũ giữ nguyên mã cũ):

1. Bấm **Thêm từ link** để mở cửa sổ thêm bài. Mục **Lấy đủ chữ và ảnh từ Facebook (khuyên dùng): bookmarklet** đang mở sẵn.
2. Bấm **Sao chép mã**. Trên trình duyệt, tạo một dấu trang mới (Ctrl+D), đặt tên là `Lấy bài Ignisia`, rồi dán mã vào ô địa chỉ (URL) của dấu trang đó.

Mỗi lần dùng:

1. Mở bài Facebook **trên trang riêng của bài** (bấm vào thời gian đăng của bài để mở trang riêng), đợi ảnh tải xong.
2. Nếu bài dài, tự bấm **Xem thêm** cho hiện hết chữ. Bookmarklet cũng tự bấm giúp.
3. Bấm dấu trang vừa tạo và **đợi**: bookmarklet tự bấm **Xem thêm**, **Xem thêm bình luận**, **Xem N phản hồi**, chuyển danh sách bình luận sang **Tất cả bình luận**, rồi chờ Facebook hiện đủ mới đọc. Bài ít bình luận mất khoảng 1 đến 5 giây, bài nhiều bình luận có thể mất đến 15 giây (trang sẽ tự cuộn xuống phần bình luận). Hộp thông báo cho biết đã lấy được bao nhiêu ký tự chữ, bao nhiêu ảnh và bao nhiêu bình luận. Mỗi bình luận lấy kèm **tên, nội dung, thời gian và ảnh đại diện** của người bình luận. Nội dung được chép vào bộ nhớ tạm.
4. Quay lại web, bấm vào ô **Dán dữ liệu từ bookmarklet vào đây** và dán (**Ctrl+V**). Chữ, ảnh và đường link tự điền (nếu không tự điền, bấm **Điền dữ liệu**). Chữ bài lấy cả emoji.
5. Nếu có bình luận, bên dưới hiện khung **Bình luận Facebook hiện dưới bài (N)**: từng dòng có ảnh đại diện, tên, thời gian và nội dung. Web tự lưu ảnh đại diện lên Cloudinary (có thanh tiến trình). Xem thêm mục **Bình luận Facebook hiện dưới bài** ngay bên dưới.
6. Kiểm tra lại, bấm **Lưu bài**.

Lưu ý:

- Ảnh trên Facebook có đường dẫn hết hạn sau một thời gian. Web tự chép ảnh sang Cloudinary khi lưu (có thanh tiến trình). Ảnh nào chép không được sẽ có viền vàng, bạn nên tải ảnh đó về rồi dán lại bằng Ctrl+V.
- Nếu hộp thông báo báo "Không đọc được nội dung", bạn đang ở trang danh sách chứ chưa ở trang riêng của bài, hoặc Facebook chưa tải xong. Mở lại trang riêng của bài rồi thử lại.
- Nếu hộp thông báo chỉ báo vài trăm ký tự và 0 ảnh trong khi bài dài hơn, bạn đang dùng dấu trang cũ hoặc Facebook chưa hiện đủ bài. Bấm **Sao chép mã** lại, sửa dấu trang cũ (hoặc tạo dấu trang mới) rồi dán mã mới, cuộn bài cho ảnh hiện ra rồi bấm lại.
- Khi bấm **Lưu bài** mà web báo không sửa được bài, dòng báo lỗi nói rõ nguyên nhân: hết phiên đăng nhập, chưa nhập mã xác thực 2 bước (TOTP), bài đã bị xóa hoặc tài khoản chưa có trong danh sách Quản trị viên trên máy chủ. Đây là lỗi quyền lưu, không phải lỗi của bookmarklet. Nội dung bạn đã dán vẫn còn nguyên trong cửa sổ.
- Hộp thông báo của bookmarklet có ghi nguồn chữ trong ngoặc: `(msg)` là lấy đúng khung chữ của bài, `(dir)` là dự phòng (lấy khối chữ dài nhất ngoài bình luận), `(og)` là chỉ lấy được đoạn mô tả ngắn (thường bị cắt, nên mở lại trang riêng của bài rồi thử lại). Nếu số ký tự nhỏ bất thường, chụp ảnh hộp thông báo gửi lại để chỉnh.
- Bình luận: Facebook tải bình luận từ từ khi cuộn. Bookmarklet đọc con số tổng ghi trên bài (ví dụ "35 comments") và **tự cuộn xuống cuối khung bình luận, chờ Facebook tải thêm** cho đến khi lấy đủ hoặc hết tải thêm được (thường 5 đến 15 giây, bài ít bình luận thì nhanh hơn). Kiểm tra trên một bài công khai, chưa đăng nhập: lấy được 33 trong 35 bình luận. Số còn thiếu thường là bình luận Facebook không hiện cho khách hoặc bình luận đã bị ẩn. Đăng nhập Facebook trước sẽ đầy đủ hơn. Bình luận trả lời (phản hồi) được lấy riêng thành từng dòng, theo đúng thứ tự trên trang.
- Bookmarklet đã có thêm phần lấy ảnh đại diện và thời gian, nên **sau bản cập nhật này cần tạo lại dấu trang** (Sao chép mã, dán vào dấu trang cũ). Dấu trang cũ vẫn chạy nhưng không lấy ảnh đại diện và không lấy ngày đăng.
- **Ngày đăng**: bookmarklet đọc ngày hiển thị trên bài (ví dụ "23 December 2024") và đối chiếu với giờ chính xác mà Facebook nhúng sẵn trong trang. Khớp nhau thì ô **Ngày đăng (nếu biết)** được điền **đúng giờ phút** (kiểm tra trên bài công khai: ra 20:30 ngày 23/12/2024 giờ Việt Nam). Chỉ đọc được ngày mà không có giờ chính xác thì điền ngày đó lúc 12:00. Chỉ thấy chữ kiểu "3d", "1y" mà không đối chiếu được thì **để trống, không đoán**, vì ngày đăng quyết định thứ tự bài trên dòng thời gian. Ô này chỉ được điền khi đang trống, không ghi đè ngày bạn đã nhập hoặc đã lưu.
- Ảnh: bookmarklet lấy mọi ảnh đang hiện trong bài. Bài nhiều ảnh thì Facebook chỉ hiện tối đa khoảng 5 ảnh trên trang bài (ảnh còn lại nằm sau dấu "+N"), những ảnh đó cần thêm bằng Cách B hoặc Cách C.
- Facebook đổi giao diện thường xuyên, nên đôi khi bookmarklet đọc thiếu. Khi đó dùng Cách B.

### Bình luận Facebook hiện dưới bài

**Làm một lần trước khi dùng:** vào Supabase, **SQL Editor**, dán toàn bộ file `supabase/dot-8.sql`, bấm **Run**. File chỉ thêm một cột `fb_comments` cho bảng `social_posts`, chạy lại nhiều lần không sao, không chứa bí mật. Chưa chạy thì bài **không có bình luận** vẫn lưu bình thường, còn bài có bình luận sẽ báo "Chưa chạy supabase/dot-8.sql". Muốn hoàn tác: `supabase/dot-8-rollback.sql`.

Cách web hiển thị:

- Dưới bài hiện khối **Bình luận từ Facebook (N)**: ảnh đại diện tròn, tên, nội dung, thời gian. Hiện sẵn 2 bình luận đầu, bấm **Xem thêm bình luận** để mở thêm 10 bình luận mỗi lần, bấm **Thu gọn bình luận** để gập lại. Bình luận quá dài (trên 280 ký tự) có nút **Xem thêm** riêng.
- **Không có link nào**: tên và ảnh đại diện không bấm được, nội dung bình luận không biến thành link, nên người xem không bị đưa sang trang Facebook của người bình luận. Người không có ảnh đại diện (hoặc ảnh hết hạn) hiện chữ cái đầu của tên trên nền cam.
- Thời gian hiện kiểu "3 ngày trước", "2 tuần trước", "1 năm trước". Bình luận nào Facebook nhúng sẵn giờ chính xác thì web dùng giờ đó, còn lại tính từ chữ thời gian lúc lấy (ví dụ `3d`, `2 tuần`, `1y`; với tuần, tháng, năm chỉ là ước lượng). Web không hiện ngày giờ cụ thể của bình luận.
- Bình luận hiện **công khai cho mọi người vào web** (tên, ảnh đại diện, nội dung). Nên xem lại trước khi lưu, nhất là bình luận của học sinh hoặc người chưa muốn lộ danh tính.

Quản lý trong cửa sổ **Sửa bài đăng**:

- Khung **Bình luận Facebook hiện dưới bài** liệt kê từng bình luận. Bấm **×** cuối dòng để bỏ riêng bình luận đó, bấm **Xóa tất cả** để bỏ hết, rồi bấm **Lưu bài**. Nút **Tải (.csv)** xuất danh sách ra file mở được bằng Excel hoặc Google Sheets.
- Lấy lại bình luận lần nữa (ví dụ bài có thêm bình luận mới): bản mới thay bản cũ. Riêng khi lần này lấy được **ít hơn** bản đang có (thường do chưa đăng nhập Facebook nên chỉ thấy một phần), web giữ nguyên bản đầy đủ hơn và báo cho bạn. Muốn thay hẳn thì bấm **Xóa tất cả** rồi lấy lại.
- Mỗi bài lưu tối đa 500 bình luận và khoảng 250 KB chữ. Vượt thì phần cuối bị bỏ bớt.
- Ảnh đại diện nào chưa lưu lại được lên Cloudinary (hết mạng, Cloudinary chưa cấu hình...) thì web giữ link tạm của Facebook, bấm **Lưu bài** sẽ thử lưu lại. Nếu link hết hạn, web hiện chữ cái đầu của tên thay cho ảnh.
- Bài viết do CLB tự viết trên web (Tin từ CLB) không có khung bình luận Facebook.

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

Đã có sẵn trong web: xem mục **5. Tự động cập nhật bài từ Facebook và TikTok** bên dưới. Cần tạo ứng dụng Facebook và lấy mã truy cập của Trang. Mã này là bí mật, **chỉ đặt trong biến môi trường Vercel, không bao giờ ghi vào file mã nguồn**.

### Video Facebook và TikTok

Bài video hiện ảnh bìa và nút phát. Bấm vào mới tải trình phát nhúng (giúp trang mở nhanh). Nếu mạng xã hội chặn nhúng, web hiện nút mở bài gốc.

### Sau khi lưu mà không thấy bài?

Từ bản này, sau khi lưu web **tự chuyển sang đúng tab và cuộn tới bài vừa lưu**, đồng thời hiện thông báo kết quả. Nếu vẫn không thấy, kiểm tra theo thứ tự:

1. Thông báo có nói "đã lưu" không? Nếu báo lỗi, đọc nội dung lỗi (thiếu quyền, trùng đường dẫn, chưa chạy SQL mới).
2. Bài có đang ở trạng thái **chờ duyệt** hoặc **ẩn**? Quản trị viên mở tab tương ứng để duyệt.
3. Link trùng với một bài đã có: web hiện nút **Mở bài đã có** thay vì tạo bản trùng.
4. Tải lại trang bằng Ctrl+F5. Nếu vừa cập nhật web, thiết bị di động cần mở lại hai lần để lấy phiên bản cache mới.

### Mô tả ảnh (giúp người khiếm thị và giúp Bé Lửa)

Trong cửa sổ **Sửa bài đăng**, bài có ảnh sẽ hiện ô **Mô tả ảnh (không bắt buộc)**. Gõ một hai câu cho cả bài, ví dụ "Các bạn trong CLB trao áo ấm cho học sinh ở Bình Thuận" (tối đa 300 ký tự). Chữ này được dùng làm chữ thay thế của ảnh đầu tiên (người dùng đọc màn hình sẽ nghe được) và để Bé Lửa trả lời đúng khi có người hỏi về bài. Bé Lửa chỉ đọc được chữ, không nhìn được ảnh, nên ảnh nào không có mô tả thì Bé Lửa không biết trong ảnh có gì.

**Làm một lần trước khi dùng:** vào Supabase, **SQL Editor**, dán toàn bộ file `supabase/dot-9.sql`, bấm **Run**. File chỉ thêm một cột `image_description` cho bảng `social_posts`, chạy lại nhiều lần không sao, không chứa bí mật. Chưa chạy thì mọi bài **không nhập mô tả** vẫn lưu bình thường; chỉ khi nhập mô tả mới báo "Chưa chạy supabase/dot-9.sql". Hoàn tác: `supabase/dot-9-rollback.sql`.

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

### Mô tả ảnh bìa

Ở tab 1 có ô **Mô tả ảnh (không bắt buộc)** ngay dưới ảnh bìa, dùng như phần trên (chữ thay thế của ảnh bìa và để Bé Lửa trả lời về ảnh). Mô tả này lưu cùng chi tiết chiến dịch trong cấu hình CLB nên **không cần chạy SQL mới**.

### Workshop ấn phẩm

Chọn **Hiển thị ở thẻ** là Workshop / Ấn phẩm để có thêm: ngày giờ và địa điểm tổ chức, link form đăng ký, khối bảng giá và gói ủng hộ ở tab 2, hạng mục chi và nghiệm thu ở tab 3 và 4. Ảnh tải lên được thu nhỏ trước khi gửi; tải nhiều ảnh mà một ảnh lỗi thì các ảnh còn lại vẫn được giữ.

## 4. Nếu thấy lag

- Bảng tin chỉ vẽ lại bài nào thay đổi, ảnh tải lười, video chỉ tải khi bấm. Nếu máy yếu vẫn chậm, thử bớt số ảnh mỗi bài (nên dưới 10) và dùng ảnh đã thu nhỏ.
- Bài rất dài tự gập lại, bấm **Xem thêm** để mở.
- Sau khi cập nhật web, tải lại trang bằng Ctrl+F5 để xóa cache cũ.

## 5. Tự động cập nhật bài từ Facebook và TikTok

Trang **Bảng tin mạng xã hội** có sẵn mục **Tất cả**: gom bài Facebook, video Facebook và TikTok vào một dòng thời gian, **bài mới nhất ở trên cùng**. Video TikTok được xếp theo ngày đăng đọc từ chính mã video, nên cả những video cũ chỉ có link vẫn đúng thứ tự. Link Facebook cũ chỉ có đường dẫn thì không biết ngày đăng, nên không đưa vào dòng thời gian chung mà để ở mục "Bài viết & Ảnh FB" và "Video FB" (trang có ghi chú số bài này).

### Cách hoạt động

- Khi có người mở trang, và 5 phút một lần khi tab đang mở, trang gọi hàm máy chủ `/api/sync-social`. Hàm này kéo bài mới từ Facebook / TikTok về bảng `social_posts`, rồi trang đọc lại danh sách. Bài mới tự hiện ra, không cần tải lại trang.
- Chỉ **thêm** bài chưa có. Bài đã có, kể cả bài bạn đã sửa tay, không bao giờ bị ghi đè.
- Máy chủ chạy thật tối đa 5 phút một lần, mỗi lần thêm tối đa 6 bài mới (để kịp chép ảnh sang Cloudinary); phần còn lại được thêm ở lần sau.
- Ảnh được chép sang Cloudinary nếu đã có `VITE_CLOUDINARY_CLOUD_NAME` và `VITE_CLOUDINARY_UPLOAD_PRESET` (ảnh Facebook hết hạn sau ít ngày).
- **Chưa cấu hình nguồn nào thì hàm trả `configured: false` và web tự ngừng gọi**, mọi thứ cũ vẫn chạy bình thường. Bạn vẫn thêm bài bằng "Thêm từ link" như trước.

Cả Facebook lẫn TikTok đều khóa việc đọc công khai, nên cần làm **một lần** các bước sau (mọi giá trị chỉ nhập trong Vercel, Project, Settings, Environment Variables; không ghi vào file nào, không gửi cho ai):

### Facebook: dùng Graph API (đủ chữ và ảnh, chắc nhất)

Giao diện của Meta hay đổi nên tên mục có thể khác đôi chút.

1. Vào developers.facebook.com, **Ứng dụng của tôi**, tạo một ứng dụng (loại Doanh nghiệp hoặc Khác), tên tùy ý. Tài khoản tạo phải là quản trị viên của Fanpage Ignisia PTNK. **App Secret là bí mật, không dán vào đâu cả.**
2. Mở **Graph API Explorer** (developers.facebook.com/tools/explorer), chọn ứng dụng vừa tạo, chọn **Get User Access Token**, tick quyền `pages_show_list` và `pages_read_engagement`, bấm **Generate Access Token** và chọn đúng Fanpage.
3. Mã vừa tạo chỉ sống vài giờ. Dán nó vào **Access Token Debugger** (developers.facebook.com/tools/debug/accesstoken) và bấm **Extend Access Token** để có mã dài hạn của người dùng.
4. Trong Graph API Explorer, dán mã dài hạn vào ô Access Token, gọi `me/accounts`. Kết quả liệt kê các Trang, mỗi Trang có `id` và `access_token`. Mã Trang lấy từ mã người dùng dài hạn thường không hết hạn.
5. Trong Vercel thêm hai biến: `FB_PAGE_ID` (là `id` của Trang) và `FB_PAGE_TOKEN` (là `access_token` của Trang, bật Sensitive nếu có). Bấm **Redeploy**.
6. Kiểm tra: mở `https://ignisia-ptnk-web.vercel.app/api/sync-social` trên trình duyệt. Thấy `"configured":true` và `"facebook_graph":"ok"` là chạy. Mã lỗi thường gặp: `graph_error_190` (mã sai hoặc hết hạn), `graph_error_10` hoặc `graph_error_200` (thiếu quyền), `missing_supabase_env` (thiếu `SUPABASE_URL` hoặc `SUPABASE_SERVICE_ROLE_KEY`), `db_write_...` (ghi cơ sở dữ liệu lỗi).

Ứng dụng để ở chế độ Phát triển vẫn dùng được khi tài khoản của bạn là quản trị viên ứng dụng và quản trị viên Trang.

### TikTok: dùng nguồn cấp RSS

TikTok không có cách đọc công khai chính thức, nên TikTok đi bằng nguồn cấp RSS.

1. Dùng một dịch vụ tạo RSS cho kênh (ví dụ RSS.app, hoặc RSSHub tự dựng) để tạo nguồn cấp cho `https://www.tiktok.com/@ignisia.ptnk_`. Sao chép đường dẫn RSS.
2. Trong Vercel thêm biến `TIKTOK_RSS_URL` = đường dẫn RSS. Đường dẫn này có thể chứa mã riêng nên coi như bí mật. Bấm **Redeploy**.
3. Mở `/api/sync-social`, thấy `"tiktok_rss":"ok"` là chạy. Web chỉ nhận video có đường dẫn đúng kênh `@ignisia.ptnk_` (đổi bằng biến `TIKTOK_HANDLE` nếu kênh đổi tên).

Gói miễn phí của các dịch vụ RSS thường giới hạn số nguồn cấp và có độ trễ (từ vài chục phút tới vài giờ); web chỉ hiện những gì nguồn cấp đưa ra. Facebook cũng có thể đi bằng RSS thay cho Graph API: đặt `FACEBOOK_RSS_URL`.

### Chạy cả khi không ai mở web (tùy chọn)

Mặc định bài mới được kéo về lần tới có người mở trang. Muốn chạy định kỳ: thêm một dòng vào mảng `crons` trong `vercel.json`, ví dụ `{ "path": "/api/sync-social", "schedule": "*/15 * * * *" }` (Vercel tự gửi `CRON_SECRET` đã có sẵn cho `sync-statement`). Một số gói Vercel chỉ cho cron chạy mỗi ngày một lần.

### Nếu một bài hiện hai lần

Một bài vừa là thẻ link cũ (trong `src/data/socialLinks.js`) vừa là bài đầy đủ mới kéo về, khi Facebook trả đường dẫn dạng khác. Xóa dòng link cũ tương ứng trong `FACEBOOK_POSTS` hoặc `FACEBOOK_VIDEOS`; bài đã kéo về là bài DB nên quản trị viên xóa được bằng nút thùng rác.

## 6. Thành tích mạng xã hội và ảnh đại diện

- Đầu trang Bảng tin có khối **Thành tích mạng xã hội** (người theo dõi, lượt thích, đang theo dõi, tổng số). Số liệu nằm ở `SOCIAL_STATS` trong `src/data/socialLinks.js`: sửa số và ngày `asOf` (dạng `YYYY-MM-DD`), không cần sửa giao diện. Hiện lấy theo ảnh chụp ngày 07/12/2026: Facebook khoảng 5,4 N người theo dõi (Facebook chỉ hiện số làm tròn), TikTok 1.175 người theo dõi và khoảng 26,8 N lượt thích.
- Ảnh đại diện mùa đông và địa chỉ trang chủ nằm ở `SOCIAL_PROFILES` trong cùng file. Bấm vào ảnh hoặc tên (ở khối thành tích và trên từng bài) mở `https://www.facebook.com/ignisiaptnk` hoặc `https://www.tiktok.com/@ignisia.ptnk_` ở tab mới. Hết mùa lễ muốn đổi ảnh: đổi `avatarBase` sang ảnh mới (cần có hai bản `-160.jpg` và `-320.jpg`).
