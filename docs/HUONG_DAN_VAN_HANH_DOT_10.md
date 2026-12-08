# Hướng dẫn vận hành Đợt 10

Dành cho Ban Điều hành và Ban Dev của CLB Thiện nguyện IGNISIA PTNK. Không cần biết lập trình để làm các mục 1 đến 12; riêng mục 13 (tên miền) và mục 5 (Vercel) cần người có quyền ở Vercel.

Đi cùng tài liệu này: `ADMIN_TODO.md` (danh sách việc phải tự làm), `docs/QA_UAT_DOT_10.md` và `docs/QA_UAT_DOT_10.pdf` (bản kiểm thử thủ công), `CLAUDE.md` (cho người viết code).

**Hai nguyên tắc luôn đúng.** (1) Không dán khóa bí mật (khóa Groq, service role, khóa riêng VAPID, `CRON_SECRET`) vào file, tin nhắn hay ảnh chụp màn hình; chỉ nhập ở Vercel hoặc Supabase. (2) Chưa chạy SQL của Đợt 10 thì web vẫn chạy như cũ; chạy xong thì các tính năng mới tự bật.

---

## 1. Tổng quan Đợt 10 trong một trang

| Việc | Ở đâu | Ai làm được |
| --- | --- | --- |
| Sửa chữ, ảnh, danh sách ngay trên trang (nút ✏️) | Các trang Giới thiệu, Nhà tài trợ, trang chủ, banner | Ban Điều hành, Ban Dev |
| Trang quản lý tập trung | `/quan-ly` | Ban Điều hành, Ban Dev (thẻ "Lỗi kỹ thuật" chỉ Ban Dev) |
| Hỏi đáp thường gặp (246 câu, 3 ngôn ngữ) | Trang `/hoi-dap`, và Bé Lửa trả lời trước từ kho này | Mọi người đọc; Ban Điều hành sửa |
| Bé Lửa AI hai tầng (kho hỏi đáp trước, AI sau) | Biểu tượng ngọn lửa góc dưới bên phải | Khách 15 lượt/ngày, thành viên 40 lượt/ngày |
| Tìm kiếm toàn trang | Thanh trên, `Ctrl+K`, phím `/` | Mọi người |
| Chuông thông báo, thông báo đẩy | Thanh trên | Mọi người; Ban Điều hành đăng |
| Theo dõi chiến dịch / người dùng | Thẻ chiến dịch, trang cá nhân | Người đã đăng nhập |
| Hỏi đáp trong chiến dịch, cập nhật chiến dịch, hành trình | Trang chi tiết chiến dịch, trang chủ | Mọi người đọc; Ban Điều hành quản lý |
| Tổ chức tin tưởng, nhà tài trợ, tài khoản thiện nguyện | `/to-chuc-tin-tuong`, `/nha-tai-tro`, `/tai-khoan-thien-nguyen` | Mọi người đọc |
| Bản tin (đăng ký email) | Chân trang | Khách đăng ký; Ban Điều hành xem và xuất |
| Gán giao dịch vào chiến dịch | Trang Sao kê | Ban Điều hành |
| Nhật ký thay đổi, thùng rác 30 ngày | `/quan-ly` | Ban Điều hành |
| Thống kê truy cập ẩn danh, nhật ký lỗi | `/quan-ly` | Ban Điều hành, Ban Dev |

---

## 2. Trước khi bắt đầu: sao lưu

1. Vào Supabase, **Database**, **Backups** (gói miễn phí có thể không có bản sao lưu tự động; khi đó làm tay).
2. Làm tay: vào **SQL Editor**, chạy `select * from public.club_settings;` rồi bấm **Download CSV** ở bảng kết quả. Làm tương tự cho `org_members`, `club_access_config`, `campaigns`, `transactions`, `social_posts`.
3. Lưu các file CSV vào một thư mục riêng của Drive chỉ Ban Điều hành truy cập. Các file này có thể chứa email, đừng đặt thư mục chế độ công khai.

Hiện **chưa có** tác vụ sao lưu tự động hằng tuần vào Drive. Nếu muốn, hãy nhờ Ban Dev dựng (khóa service role phải nằm trong Script Properties của Apps Script, tuyệt đối không ghi vào mã).

---

## 3. Chạy SQL trên Supabase

Mỗi file chạy bằng **SQL Editor**: mở file trong repo, sao chép toàn bộ nội dung, dán vào ô, bấm **Run**. Chạy lại nhiều lần vẫn an toàn.

| Thứ tự | File | Điều kiện | Kết quả |
| --- | --- | --- | --- |
| 1 | `dot-2-aal2.sql` | Chỉ khi mọi quản trị viên đã bật TOTP (chạy `dot-2-aal2-check.sql` trước). Đã chạy rồi thì bỏ qua | Quyền quản trị yêu cầu mã TOTP |
| 2 | `dot-10.sql` | Các đợt trước đã chạy | Bảng nội dung, hỏi đáp, Bé Lửa, thông báo, thống kê, nhật ký, thùng rác; hàm quyền `my_edit_scope` |
| 3 | `dot-10-seed.sql` | Sau `dot-10.sql` | Nạp 246 câu hỏi, ghi chú Bé Lửa, mốc hành trình, tổ chức tin tưởng ban đầu (không ghi đè phần đã sửa) |
| 4 | `dot-10b.sql` | Sau `dot-10.sql` | Theo dõi, thông báo riêng, hỏi đáp và cập nhật chiến dịch |
| 5 | `dot-10c.sql` | Sau `dot-10.sql` | Đăng ký bản tin |

Sau mỗi file: nếu thấy chữ đỏ **ERROR**, dừng lại, chụp nguyên văn thông báo (che email nếu có) và gửi cho Ban Dev. Đừng chạy tiếp các file sau.

**Kiểm tra nhanh sau khi chạy xong.** Mở `/quan-ly` bằng tài khoản Ban Điều hành: thẻ "Câu hỏi thường gặp" phải liệt kê được các câu hỏi (246 câu nếu vừa chạy seed). Thẻ "Thống kê" và "Nhật ký thay đổi" mở được không lỗi.

### Hoàn tác

Mỗi file có bản `-rollback`. **Chạy theo thứ tự ngược:** `dot-10c-rollback.sql`, rồi `dot-10b-rollback.sql`, cuối cùng `dot-10-rollback.sql`. Chạy `dot-10-rollback.sql` trước sẽ báo lỗi "cannot drop function stamp_updated()". Hoàn tác `dot-10-rollback.sql` xóa các bảng mới cùng dữ liệu trong đó (nội dung đã sửa trên web, câu hỏi đã thêm, nhật ký...); dữ liệu cũ của CLB (chiến dịch, sao kê, bài đăng, nhân sự) không bị đụng. Nếu chỉ muốn quay lại cách phân quyền cũ, chạy riêng PHẦN 1 của `dot-10-rollback.sql` (đến dòng "HẾT PHẦN 1").

---

## 4. Cấp quyền Ban Điều hành và Ban Dev

Quyền sửa nội dung được tính từ bảng `org_members` theo email đăng nhập:

- Ban chính (`department`) hoặc ban phụ (`secondary_department`) là `EXECUTIVE` thì là **Ban Điều hành**.
- Ban chính hoặc ban phụ là `WEB DEVELOPER` thì là **Ban Dev** (có thêm quyền xem lỗi kỹ thuật).
- Email còn nằm trong `club_access_config.admin_emails` (cách cũ) vẫn có quyền như Ban Điều hành.
- Trưởng, Phó của ban khác **không** sửa trực tiếp, chỉ gửi đề xuất cho Ban Điều hành duyệt.

Cách thêm ban phụ cho một người đang ở ban khác: Supabase, **Table Editor**, bảng `org_members`, mở dòng của người đó, điền `secondary_department` (ví dụ `EXECUTIVE`) rồi lưu. Thay đổi quyền được ghi vào Nhật ký thay đổi.

Sau khi cấp quyền: người đó đăng xuất rồi đăng nhập lại; Ban Điều hành phải nhập mã TOTP nếu đã chạy `dot-2-aal2.sql`. Nút ✏️ và mục **Quản lý** trên menu chỉ hiện với đúng nhóm này.

---

## 5. Biến môi trường trên Vercel

Vercel, chọn project, **Settings**, **Environment Variables**. Đổi xong phải **Redeploy** (Deployments, ba chấm, Redeploy). Mẫu đầy đủ (chỉ có chỗ giữ chỗ) nằm ở `.env.example`.

| Biến | Cần cho | Ghi chú |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Toàn web | Có sẵn |
| `GROQ_API_KEY` | Bé Lửa AI, nút gợi ý dịch | Bí mật |
| `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `APPS_SCRIPT_URL` | Đồng bộ sao kê | Bí mật, có sẵn |
| `CHAT_GUEST_SALT` | Hạn mức Bé Lửa cho khách | Mới. Tự đặt một chuỗi ngẫu nhiên dài (trên 32 ký tự) |
| `CLUB_PUBLIC_EMAIL` | Bé Lửa không che email công khai của CLB | Mới. Email chung của CLB |
| `VAPID_PUBLIC_KEY`, `VITE_VAPID_PUBLIC_KEY` | Thông báo đẩy | Cùng một giá trị (khóa công khai) |
| `VAPID_PRIVATE_KEY` | Thông báo đẩy | Bí mật |
| `VAPID_SUBJECT` | Thông báo đẩy | Dạng `mailto:email-clb@...` |
| `ALLOWED_ORIGINS` | Chặn trang lạ gọi API | Liệt kê mọi tên miền của web, cách nhau bởi dấu phẩy |
| `VITE_RELEASE` | Nhãn phiên bản trong nhật ký lỗi | Tùy chọn, ví dụ `dot-10` |

**Tạo cặp khóa VAPID.** Trên máy có Node.js, mở PowerShell, chạy `npx web-push generate-vapid-keys`. Lệnh in ra khóa công khai và khóa riêng. Dán khóa công khai vào hai biến `VAPID_PUBLIC_KEY` và `VITE_VAPID_PUBLIC_KEY`, khóa riêng vào `VAPID_PRIVATE_KEY`. Sau đó đóng cửa sổ PowerShell, không lưu lại ở bất cứ file nào. Không đặt các biến này thì web vẫn chạy bình thường: chỉ không có thông báo đẩy, còn chuông trong web vẫn hoạt động.

Sau khi Redeploy, mở web trên điện thoại hai lần để nhận bản mới (service worker, xem mục 14).

---

## 6. Sửa nội dung tại chỗ (nút ✏️)

Đăng nhập bằng tài khoản Ban Điều hành, trên các trang có nội dung sửa được sẽ hiện nút ✏️ cạnh khối chữ. Bấm vào để mở hộp sửa:

1. Mỗi ô chữ có ba dòng cho **tiếng Việt, tiếng Anh, tiếng Trung**. Điền tiếng Việt trước.
2. Khi bản EN hoặc ZH còn trống sẽ hiện nút **Gợi ý dịch EN / ZH**. Máy chủ dịch bằng AI rồi điền vào ô; bạn phải đọc lại. Bản dịch AI có thể sai tên riêng và sắc thái, hãy nhờ người biết ngôn ngữ đó đọc trước khi xuất bản.
3. **Lưu nháp** giữ lại chỗ vừa sửa mà chưa hiện ra ngoài (mở lại bằng **Mở bản nháp**). **Xuất bản** đưa nội dung lên web ngay: các trang đang mở của mọi người tự cập nhật (trong vài giây nếu Realtime bật, tối đa 60 giây nếu không).
4. Bấm **Lịch sử** để xem 20 bản gần nhất và khôi phục một bản cũ (bản đó được xuất bản ngay và thay bản đang dùng). Có thể đưa một mục về **nội dung viết sẵn trong mã nguồn**; bản đang dùng vẫn nằm trong lịch sử.
5. Đóng hộp khi chưa lưu, web hỏi lại "Đóng mà chưa lưu?" để tránh mất chữ.
6. Mọi lần xuất bản được ghi vào **Nhật ký thay đổi**.

Các mục sửa được nằm ở thẻ **Nội dung các trang** trong `/quan-ly`, chia nhóm: Tuyển thành viên; Trang Giới thiệu; Toàn trang (thanh thông báo, chế độ bảo trì, liên hệ CLB); Trang chủ và số liệu; Nhà tài trợ. Mục nào đã sửa sẽ có nhãn **Đã sửa**, chưa sửa là **Bản gốc**.

### Một số mục hay dùng

- **Thanh thông báo đầu trang**: bật `on`, chọn màu (`info`, `warning`, `success`), nhập chữ ba ngôn ngữ và liên kết (nếu có). Tắt `on` để ẩn.
- **Chế độ bảo trì**: bật `on` thì khách thấy màn hình "Web đang bảo trì"; Ban Điều hành vẫn vào sửa được. Nhớ tắt sau khi xong.
- **Đơn tuyển thành viên**: mặc định ĐÓNG (web hiện câu thông báo chưa mở đơn). Khi mở đơn, điền đường dẫn form và JD rồi bật `open`.
- **Liên hệ của CLB**: điền email liên hệ mới. Để trống thì web dùng email trong cấu hình cũ.
- **Số liệu lịch sử nhập tay**: số này được CỘNG thêm vào số tự tính từ sao kê (số tiền thu, chi, số chiến dịch, người, suất ăn, phần quà). Điền cả "tính đến ngày" và ghi chú để người xem hiểu. Tắt `on` thì quay lại số tự tính.
- **Số người theo dõi Fanpage / TikTok**: nhập tay kèm ngày cập nhật (định dạng `YYYY-MM-DD`).

---

## 7. Trang quản lý `/quan-ly`

Vào bằng menu **Quản lý**, **Quản lý nội dung** (chỉ hiện với Ban Điều hành, Ban Dev). Người khác gõ địa chỉ này sẽ thấy thông báo không có quyền.

| Thẻ | Dùng để | Lưu ý |
| --- | --- | --- |
| Nội dung các trang | Danh sách mọi khối chữ sửa được, bấm để mở hộp sửa | Xem mục 6 |
| Câu hỏi thường gặp | Thêm, sửa, ẩn, xóa câu hỏi; chọn nhóm; chọn đối tượng (công khai hay chỉ thành viên); trạng thái `published`, `draft`, `hidden` | Mỗi câu cần đủ VI, EN, ZH. Thêm từ khóa (kw) để Bé Lửa và tìm kiếm khớp tốt hơn |
| Ghi chú cho Bé Lửa | Kiến thức nền cho AI (Groq) | Chỉ bản `published` mới được dùng. Ghi chú "chỉ thành viên" không lộ cho khách |
| Tổ chức tin tưởng | Dải logo ở trang chủ và trang `/to-chuc-tin-tuong` | Có cờ "đang tuyển" |
| Hành trình | Các mốc theo tháng của CLB | Hiện thành biểu đồ ở trang chủ |
| Thông báo | Đăng thông báo lên chuông; gắn với một chiến dịch; tùy chọn gửi thông báo đẩy | Xem mục 9 |
| Bản tin | Danh sách email đăng ký, tìm, xuất CSV, xóa | Xem mục 10 |
| Hộp hỏi đáp | Câu hỏi ở từng chiến dịch; lọc theo "Chờ trả lời", "Đã đăng", "Đã ẩn"; viết câu trả lời rồi bấm **Đăng câu trả lời** | Người hỏi (nếu đã đăng nhập) nhận thông báo riêng khi được trả lời |
| Nhật ký thay đổi | Ai sửa gì, lúc nào (giờ Việt Nam) | Chỉ đọc |
| Thùng rác | Mục đã xóa trong 30 ngày | Xem mục 11 |
| Thống kê | Lượt truy cập, từ khóa tìm không ra, câu hỏi chưa có trong bộ hỏi đáp, dùng Bé Lửa | Ẩn danh, xem mục 8 |
| Lỗi kỹ thuật | Lỗi JavaScript trên trình duyệt người dùng, gộp theo nội dung | Chỉ Ban Dev, xem mục 12 |

**Bộ hỏi đáp và tổ chức: một điểm cần nhớ.** Khi bảng trong cơ sở dữ liệu đã có ít nhất một dòng, web dùng bảng đó làm nguồn duy nhất. Lần đầu bạn thêm hoặc sửa, `/quan-ly` tự nhập bộ gốc vào bảng trước, nên các câu cũ không biến mất. Đừng xóa hết dòng rồi mong "quay lại bản gốc" theo cách thủ công; muốn khôi phục bản gốc thì chạy lại `dot-10-seed.sql` (không ghi đè phần đã sửa).

---

## 8. Bé Lửa và thống kê

Bé Lửa trả lời theo thứ tự: (1) câu hỏi nhanh có sẵn, (2) kho hỏi đáp 246 câu (khớp mờ; nếu chưa chắc thì hiện gợi ý "Có phải bạn muốn hỏi..."), (3) AI Groq với dữ liệu công khai của web. Khách (và người có tài khoản nhưng chưa thuộc CLB) có 15 lượt hỏi AI mỗi ngày, thành viên CLB đã đăng nhập có 40. Câu thuộc tầng 1 và 2 không tính vào hạn mức. Mọi tin nhắn đều được che email, số điện thoại, dãy số dài, mật khẩu và mã OTP trước khi gửi cho nhà cung cấp AI.

**Cách làm Bé Lửa trả lời đúng hơn (nên làm mỗi tuần):**

1. Vào `/quan-ly`, **Thống kê**, xem mục "Câu hỏi chưa có trong bộ hỏi đáp" và "Từ khóa tìm không ra".
2. Với câu hỏi lặp lại nhiều: thêm vào thẻ **Câu hỏi thường gặp** (đủ 3 ngôn ngữ, thêm từ khóa).
3. Với thông tin dài hoặc thay đổi theo thời gian: thêm vào **Ghi chú cho Bé Lửa**.
4. Đọc phản hồi 👍 👎 mà người dùng gửi (ở bảng `chat_feedback` trong Supabase) để biết câu nào trả lời chưa tốt.

**Bé Lửa không nên và không biết:** số liệu ngoài những gì web có; thông tin cá nhân của thành viên; JD của ban Điều hành và Web Developer (đang chờ Ban gửi nội dung; hiện Bé Lửa trả lời "đang cập nhật").

---

## 9. Thông báo và thông báo đẩy

- **Chuông** hiện thông báo chung, chiến dịch mới, cập nhật của chiến dịch mình theo dõi và thông báo riêng (ví dụ có người theo dõi bạn, câu hỏi của bạn được trả lời). Một số thông báo do hệ thống tự tạo (chiến dịch mới, bài mới, cập nhật chiến dịch, trả lời câu hỏi).
- **Đăng thông báo tay**: `/quan-ly`, **Thông báo**, khối "Đăng thông báo mới": **Tiêu đề** (ba ngôn ngữ), **Nội dung ngắn** (tùy chọn), **Liên kết khi bấm** (đường dẫn trong web, ví dụ `/chien-dich`), **Gửi cho** (Tất cả mọi người, hoặc "Người theo dõi: <tên chiến dịch>" để chỉ báo cho người đang theo dõi chiến dịch đó). Bấm **Đăng thông báo**.
- **Thông báo đẩy** chỉ gửi khi bạn tích ô "Gửi cả thông báo đẩy tới các thiết bị đã bật thông báo" rồi bấm Đăng; không bao giờ tự gửi. Mỗi tài khoản gửi tối đa 6 lần mỗi 10 phút. Chỉ những thiết bị đã bấm bật thông báo mới nhận. Chưa đặt khóa VAPID thì thông báo vẫn lên chuông nhưng không có thông báo đẩy (web báo kết quả gửi đẩy sau khi đăng).
- Người dùng tắt thông báo đẩy ở chính hộp chuông.

---

## 10. Bản tin (newsletter)

Web **chỉ thu thập email**, không tự gửi thư. Cách gửi:

1. `/quan-ly`, **Bản tin**, bấm **Xuất CSV (chỉ người đang đăng ký)**. File có cột email, ngôn ngữ, ngày đăng ký và cột **liên kết hủy đăng ký** riêng của từng người; chỉ người còn đăng ký được xuất.
2. Soạn thư trong Gmail hoặc công cụ gửi thư của CLB. **Đặt người nhận ở ô BCC**, không bao giờ để lộ danh sách ở ô To hay Cc.
3. Cuối thư thêm dòng hủy đăng ký. Mỗi người có một liên kết dạng `https://<tên miền>/?huy-ban-tin=<mã riêng>`; ai bấm sẽ được hủy ngay và thấy thông báo xác nhận. Với danh sách nhỏ, gửi từng nhóm cùng ngôn ngữ và dán liên kết chung hướng dẫn trả lời thư để hủy; với danh sách lớn nên dùng công cụ gộp thư (mail merge) để mỗi người có đúng liên kết của mình.
4. Danh sách email chỉ Ban Điều hành và Ban Dev đọc được; không chia sẻ file CSV ra ngoài và xóa file khi xong. Người xin xóa dữ liệu: bấm xóa dòng của họ ở thẻ **Bản tin**.

---

## 11. Sao kê, nhật ký thay đổi và thùng rác

**Gán giao dịch vào chiến dịch.** Ở trang **Sao kê**, Ban Điều hành thấy ô chọn chiến dịch trên từng giao dịch. Chọn chiến dịch rồi xác nhận; thao tác được ghi vào Nhật ký thay đổi (loại ASSIGN). Giao dịch chưa gán thuộc "Quỹ chung IGNISIA". Nội dung chuyển khoản cho người ủng hộ không đổi.

**Nhật ký thay đổi.** Ghi lại ai đã thêm, sửa, xóa nội dung web, câu hỏi, ghi chú Bé Lửa, tổ chức, hành trình, hỏi đáp, cập nhật chiến dịch; và những thay đổi nhạy cảm về quyền, vai trò, danh sách truy cập, cấu hình CLB. Chỉ xem, không sửa được.

**Thùng rác 30 ngày.** Khi xóa chiến dịch, bài đăng, nhân sự, lịch hoặc giao dịch, bản sao được giữ 30 ngày. Vào thẻ **Thùng rác**, bấm **Khôi phục** để đưa về, rồi tải lại trang tương ứng để thấy. Nếu mục đó đã được tạo lại thì không khôi phục đè lên được. Quá 30 ngày mục bị dọn đi và không khôi phục được. Hiện không có nút "xóa hẳn" thủ công.

**Xác nhận lại bằng mã OTP.** Trước một số thao tác nhạy cảm (đổi tài khoản ngân hàng hay mã VietQR, xóa vĩnh viễn), web gửi mã OTP về email để xác nhận. Đây là bước chống bấm nhầm và chống người khác dùng chung máy; rào chắn thật vẫn là phân quyền ở cơ sở dữ liệu và TOTP của Ban Điều hành.

---

## 12. Lỗi kỹ thuật (chỉ Ban Dev)

Thẻ **Lỗi kỹ thuật** gom lỗi JavaScript xảy ra trên máy người dùng, nhóm theo nội dung lỗi và hiện số lần ("N×"). Các thông tin cá nhân (email, số điện thoại, token) bị lọc trước khi ghi. Mỗi phiên chỉ gửi tối đa 8 lỗi và hệ thống giới hạn 60 lỗi mỗi phút để không bị tràn. Cách dùng: mở thẻ sau mỗi lần phát hành, nếu có lỗi mới lặp lại nhiều lần thì chép nội dung và nhờ người viết code sửa. Nhãn phiên bản lấy từ biến `VITE_RELEASE`.

---

## 13. Tên miền riêng `ignisia-ptnk.org`

Hiện web chạy ở `https://ignisia-ptnk-web.vercel.app`. Khi có tên miền mới, làm theo thứ tự. **Chỉ chuyển sang tên miền chính thức khi từng bước dưới đây đã kiểm tra xong**, và giữ tên miền Vercel cũ chạy song song một thời gian.

### 13.1. Việc ở nhà cung cấp tên miền và Vercel

1. Mua tên miền ở một nhà đăng ký uy tín; bật khóa chuyển nhượng và xác thực hai lớp cho tài khoản nhà đăng ký.
2. Vercel, project, **Settings**, **Domains**, **Add**: nhập `ignisia-ptnk.org` và `www.ignisia-ptnk.org`. Vercel hiện các bản ghi DNS cần tạo (thường bản ghi `A` cho tên miền gốc và `CNAME` cho `www`). Vào trang quản lý DNS của nhà đăng ký, tạo đúng như Vercel hiển thị. Chờ trạng thái **Valid Configuration** (từ vài phút đến 48 giờ). Vercel tự cấp chứng chỉ HTTPS.
3. Chọn tên miền chính (primary): một trong hai; cái còn lại tự chuyển hướng về cái chính.

### 13.2. Việc ở Supabase

Supabase, **Authentication**, **URL Configuration**:
- **Site URL**: đổi sang tên miền chính thức.
- **Redirect URLs**: thêm cả tên miền mới và giữ tên miền Vercel cũ trong thời gian chuyển tiếp.

Nếu bỏ bước này, đăng nhập và đặt lại mật khẩu sẽ đưa người dùng về địa chỉ cũ hoặc báo lỗi.

### 13.3. Việc ở Vercel (biến môi trường)

Cập nhật `ALLOWED_ORIGINS` thêm cả `https://ignisia-ptnk.org` và `https://www.ignisia-ptnk.org`. Redeploy.

### 13.4. Việc ở các dịch vụ khác

- **Brevo (SMTP gửi OTP):** nếu muốn email OTP gửi từ tên miền riêng, thêm và xác thực tên miền gửi (bản ghi SPF, DKIM, DMARC mà Brevo cung cấp) rồi đổi địa chỉ người gửi.
- **Cloudflare Turnstile:** thêm tên miền mới vào danh sách tên miền được phép của widget.
- **Cloudinary:** nếu có giới hạn tên miền cho preset thì thêm tên miền mới.
- **Facebook / TikTok / Google Search Console:** cập nhật liên kết trong phần giới thiệu; thêm tên miền mới vào Google Search Console và gửi `sitemap.xml`; dùng công cụ Sharing Debugger của Facebook để làm mới thẻ xem trước.

### 13.5. Sáu chỗ phải sửa trong mã nguồn

Tên miền đang được ghi cứng ở các file sau; thay `https://ignisia-ptnk-web.vercel.app` bằng tên miền chính thức rồi chạy `npm test` và `npm run build`:

1. `src/lib/site.js` (`SITE_ORIGIN`)
2. `api/og.js` (`SITE_ORIGIN`)
3. `index.html` (canonical, `og:url`, `og:image`, dữ liệu JSON-LD)
4. `public/sitemap.xml` (mọi thẻ `<loc>`)
5. `public/robots.txt` (dòng `Sitemap:`)
6. `src/lib/ics.js` (đuôi `UID` của sự kiện lịch)

Sau đó tăng số phiên bản cache trong `public/sw.js` và deploy.

### 13.6. Chuyển hướng tên miền cũ

Khi tên miền mới ổn định, đặt trong Vercel chuyển hướng vĩnh viễn (301) từ `ignisia-ptnk-web.vercel.app` sang tên miền chính để giữ thứ hạng tìm kiếm và liên kết cũ đã chia sẻ. Chỉ làm sau khi đã kiểm tra đăng nhập, quyên góp, thẻ chia sẻ trên tên miền mới.

---

## 14. Phát hành bản mới và cache điện thoại

- Mỗi lần phát hành tính năng lớn, người viết code tăng số phiên bản trong `public/sw.js` (hiện là `ignisia-ptnk-static-v19`).
- Điện thoại có thể cần mở lại web hai lần để thấy bản mới. Nếu vẫn thấy bản cũ: xóa dữ liệu trang web trong cài đặt trình duyệt, hoặc nhấn `Ctrl+F5` trên máy tính.
- Trước khi phát hành: `npm test`, `npm run build`, rồi làm lượt kiểm tra nhanh (mục "Kiểm tra khói" trong `docs/QA_UAT_DOT_10.md`).

---

## 15. Xử lý sự cố nhanh

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Không thấy nút ✏️ hoặc mục Quản lý | Chưa đúng ban trong `org_members`, email khác với email đăng nhập, hoặc chưa đăng nhập lại | Kiểm tra mục 4; đăng xuất, đăng nhập lại; nhập TOTP |
| `/quan-ly` báo không có quyền | Tài khoản là Trưởng ban thường hoặc thành viên | Chỉ Ban Điều hành và Ban Dev vào được |
| Lưu nội dung báo lỗi quyền | Chưa chạy SQL Đợt 10 hoặc phiên chưa qua TOTP | Chạy `dot-10.sql`; đăng nhập lại và nhập mã TOTP |
| Sửa xong nhưng trang cũ vẫn hiện | Cache điện thoại hoặc Realtime chưa bật | Chờ 60 giây; tải lại; xem mục 14 |
| Bé Lửa báo hết lượt | Khách dùng quá 15 lượt, thành viên CLB quá 40 lượt trong ngày | Thành viên CLB đăng nhập để có 40 lượt; hạn mức tính lại vào ngày hôm sau (giờ Việt Nam) |
| Bé Lửa trả lời "chưa có thông tin" | Câu hỏi chưa có trong kho hoặc ghi chú | Thêm vào Câu hỏi thường gặp hoặc Ghi chú (mục 8) |
| Không gửi được thông báo đẩy | Chưa đặt khóa VAPID, hoặc vượt 6 lần mỗi 10 phút | Mục 5; chờ 10 phút |
| Form bản tin không hiện | Supabase chưa cấu hình hoặc chưa chạy `dot-10c.sql` | Chạy `dot-10c.sql` |
| Chia sẻ lên Facebook hiện thẻ cũ | Facebook lưu bản cũ | Dùng Sharing Debugger của Facebook để làm mới |
| Đăng nhập không nhận OTP | SMTP Brevo hết hạn mức hoặc bị chặn | Kiểm tra Brevo; tạm đặt `VITE_LOGIN_OTP=off` rồi Redeploy (chỉ khi thật sự cần, nhớ bật lại) |
| Sao kê không cập nhật | Cron của Vercel bị giới hạn theo gói, hoặc `CRON_SECRET` sai | Xem `ADMIN_TODO.md` mục 5 |

---

## 16. Giới hạn đã biết (nói thẳng)

- Chưa chạy được `npm run build` ở môi trường soạn mã; bản dựng thật đầu tiên của Đợt 10 là lần bạn chạy trên máy. Tên biểu tượng `lucide-react` mới dùng cũng chưa đối chiếu được với thư viện thật.
- Thông báo đẩy chỉ gửi khi Ban Điều hành chủ động bấm gửi; không có gửi tự động.
- Báo cáo PDF minh bạch dùng hộp thoại in của trình duyệt (chọn "Lưu dưới dạng PDF").
- Xác nhận OTP trước thao tác nhạy cảm chạy ở trình duyệt, không phải rào chắn máy chủ.
- Thùng rác tự dọn sau 30 ngày; chưa có nút xóa hẳn thủ công.
- Bản tin chỉ thu thập email; việc gửi thư và liên kết hủy phải làm thủ công như mục 10.
- Chưa có sao lưu tự động hằng tuần vào Drive (mục 2).
- JD của ban Điều hành và Web Developer, địa chỉ chính xác của hai cơ sở, đường dẫn đơn tuyển, email liên hệ mới là nội dung chủ dự án phải cung cấp; trong lúc chờ web hiển thị "đang cập nhật" hoặc giá trị đang dùng.
