# Kiểm tra nghiệm thu Đợt 12 (QA và UAT)

Làm xong tài liệu này thì Đợt 12 mới được merge vào nhánh chính. Cách dùng: chép các bảng vào Google Sheets, thêm ba cột **Đạt / Lỗi**, **Người kiểm**, **Ghi chú** rồi điền khi kiểm. Mỗi lỗi ghi mã dòng (ví dụ `C-07`), thiết bị, ngôn ngữ và ảnh chụp màn hình. Không chụp màn hình có khóa, mã OTP hay thông tin cá nhân.

## 0. Chuẩn bị

| Việc | Ghi chú |
| --- | --- |
| Tạo nhánh `dot-12`, đẩy lên GitHub, mở bản **Preview** trên Vercel | Kiểm trên Preview, không kiểm thẳng trên bản chính thức |
| Chạy SQL theo `docs/THU_TU_CHAY_SQL.md` | Tốt nhất trên một dự án Supabase thử. Nếu dùng dự án thật thì đã sao lưu CSV trước |
| Bốn tài khoản thử | Một **khách** (chưa đăng nhập), một **thành viên**, một **quản trị viên**, một người trong **năm người đổi quỹ** (có thể trùng quản trị viên) |
| Thiết bị | Chrome hoặc Edge trên máy tính, một iPhone (Safari), một điện thoại Android (Chrome) |
| Ba ngôn ngữ | Lặp các mục đánh dấu (3 NN) ở tiếng Việt, tiếng Anh, tiếng Trung |

## 1. Lệnh tự động trên máy bạn

Chạy ở thư mục gốc dự án. Cả bốn lệnh phải xanh trước khi sang phần 2.

| Mã | Lệnh | Mong đợi |
| --- | --- | --- |
| A-01 | `npm test` | Mọi bài kiểm thử đạt, không có bài lỗi hay bị bỏ qua |
| A-02 | `npm run build` | Build xong không lỗi. Ghi lại cảnh báo nếu có |
| A-03 | `npm run lint` | Cần cài một lần: `npm i -D @playwright/test eslint @eslint/js prettier`. Không có lỗi (cảnh báo thì ghi lại) |
| A-04 | `npm run e2e` | Cần `npx playwright install chromium`. Trên Preview chạy bằng PowerShell: `$env:E2E_BASE_URL="https://ten-ban-preview.vercel.app"; npm run e2e`. 5 kịch bản đạt |

Cài xong `eslint`, `prettier`, `@playwright/test` thì commit `package.json` và `package-lock.json`.

## 2. Các trang chính (khách, 3 NN, máy tính và điện thoại)

Mỗi trang kiểm bốn điều chung: không có lỗi đỏ trong Console, không cuộn ngang ở màn hình 360 px, ảnh không vỡ, chữ không trộn sang ngôn ngữ khác.

| Mã | Đường dẫn | Việc làm | Mong đợi |
| --- | --- | --- | --- |
| P-01 | `/` | Mở, cuộn hết trang | Các khối dưới màn hình đầu tải dần mà không giật. Số liệu gây quỹ chỉ hiện khi có nguồn |
| P-02 | `/chien-dich` | Mở danh sách, lọc, mở một chiến dịch | Ảnh bìa hiện, chiến dịch cũ không còn ảnh vỡ |
| P-03 | `/thoi-khoa-bieu` | Mở, bấm nút **Thêm vào lịch** ở một hoạt động | Tải được tệp `.ics` hoặc mở Google Calendar, giờ đúng múi giờ Việt Nam |
| P-04 | `/sao-ke` | Mở, tra cứu "Giao dịch của tôi" với chuỗi quá ngắn, rồi với chuỗi không tồn tại | Báo "quá ngắn" và "không tìm thấy" bằng đúng ngôn ngữ, không lỗi |
| P-05 | `/ban-do-thien-nguyen` | Mở, bấm vài ghim | Bản đồ tải, ghim đúng nơi. Ghi chú nào chưa xác minh thì ghi vào bảng lỗi (xem `docs/DOI_TAC_VA_LOGO.md`) |
| P-06 | `/mang-xa-hoi` | Mở, mở một bài | Bài hiện, bình luận Facebook hiện tên và nội dung, không có số điện thoại hay email |
| P-07 | `/ve-ignisia` | Mở | Sơ đồ ban và chức vụ đúng. Thành viên chưa công khai chỉ hiện chữ cái đầu, không hiện ảnh, lớp, mạng xã hội |
| P-08 | `/gioi-thieu` | Mở | Ảnh lấy từ `/images/intro/`, không vỡ |
| P-09 | `/hoi-dap` | Tìm một từ khóa, rồi gõ sai chính tả nhẹ | Tìm ra câu hỏi liên quan |
| P-10 | `/nha-tai-tro` | Mở, gửi biểu mẫu "Đồng hành cùng chúng mình" với email thử | Báo đã nhận. Gửi lần thứ tư cùng email trong ngày bị từ chối lịch sự |
| P-11 | `/nha-tai-tro/<tên>` | Bấm tên một nhà tài trợ trong chiến dịch có nhập nhà tài trợ | Trang riêng liệt kê đúng các chiến dịch đơn vị đã đồng hành |
| P-12 | `/to-chuc-tin-tuong` | Mở | Nhóm đối tác hiện, logo thiếu thì hiện huy hiệu chữ, không ô trống |
| P-13 | `/tai-khoan-thien-nguyen` | Mở | Thông tin tài khoản quỹ và mã QR hiện hành, khớp với cài đặt quỹ |
| P-14 | `/bang-xep-hang` | Mở | Bảng hiện, không lộ email |
| P-15 | `/trinh-chieu` | Mở, thử phím ←, →, Space, F, Esc, và `?s=12` | Slide chạy đủ, mỗi slide có mã QR, trang không nằm trong menu |
| P-16 | `/nhung/chien-dich/<tên>` | Mở khi chưa bật nhúng | Mở được trực tiếp (nhúng vào web khác mới cần bật, xem `docs/THE_NHUNG.md`) |
| P-17 | Đường dẫn bậy, ví dụ `/khong-co-trang-nay` | Mở | Trang "Không tìm thấy", có nút về trang chủ |
| P-18 | `/api/sitemap`, `/api/calendar` | Mở trên trình duyệt | Sơ đồ trang là XML liệt kê trang công khai. Lịch tải được tệp `.ics` |

## 3. Chiến dịch (trang chi tiết)

| Mã | Vai trò | Việc làm | Mong đợi |
| --- | --- | --- | --- |
| C-01 | Khách | Mở một chiến dịch, đổi qua bốn tab, tải lại trang ở tab bất kỳ | Địa chỉ giữ nguyên, quay về đúng chiến dịch |
| C-02 | Khách, điện thoại | Cuộn trang chiến dịch | Thanh **Ủng hộ** dính đáy, không che nội dung, không chồng lên nút khác |
| C-03 | Khách, rồi thành viên | Tab Hỏi đáp: khách bấm đặt câu hỏi, sau đó thành viên đã đăng nhập gửi một câu | Khách được nhắc đăng nhập. Thành viên gửi được, câu hỏi chờ duyệt và hiện ở tab **Hộp hỏi đáp** của quản trị viên. Khách chỉ thấy các câu đã được trả lời và công khai |
| C-04 | Khách | Bấm **Áp phích A4 có mã QR (PDF)** | Hộp thoại in mở với đúng một tờ A4. Mã QR quét ra trang chiến dịch, có `utm_source=poster`. Không in số tiền hay số điện thoại |
| C-05 | Khách | Chiến dịch đã kết thúc: bấm **Báo cáo sau chiến dịch, 1 trang (PDF)** | Vừa một tờ A4 dù nội dung dài. Không có tên người ủng hộ. Chiến dịch chưa kết thúc và chưa có báo cáo thì không có nút |
| C-06 | Khách | Khoản chi có ảnh hóa đơn | Có ngày chi và liên kết **Xem hóa đơn (đã che thông tin cá nhân)**. Mở ảnh thấy ô đen che họ tên, số tài khoản, số điện thoại |
| C-07 | Khách | Chiến dịch có nhà tài trợ | Tên nhà tài trợ hiện đúng chính tả, bấm vào dẫn tới trang riêng |
| C-08 | Khách | Số liệu gây quỹ | Chỉ hiện số có nguồn. So với `docs/DOI_CHIEU_SO_LIEU_CHIEN_DICH.md` |
| C-09 | Khách | Chia sẻ link chiến dịch vào Zalo hoặc Facebook (hoặc dùng trình gỡ lỗi chia sẻ) | Tiêu đề và ảnh xem trước đúng |

## 4. Tài khoản và hồ sơ

| Mã | Vai trò | Việc làm | Mong đợi |
| --- | --- | --- | --- |
| U-01 | Khách | Đăng ký rồi đăng nhập bằng email | Mã OTP về trong 1 đến 2 phút, đăng nhập được |
| U-02 | Khách | Đăng ký qua link mời `/?ref=<tên đăng nhập của một thành viên>` | Dòng `?ref=` biến mất khỏi thanh địa chỉ. Tài khoản mới có `invited_by` (xem khối C của `supabase/giam-sat-7-ngay.sql`) |
| U-03 | Thành viên | Vào Trang cá nhân, bấm **Mời bạn bè** | Chép được link đúng định dạng |
| U-04 | Thành viên | Chỉnh sửa hồ sơ, điền tên như trong sao kê, mở **Ủng hộ của tôi** (`/ung-ho-cua-toi`) | Các khoản chuyển khoản khớp tên hiện ra |
| U-05 | Thành viên có hoạt động đã được xác nhận | Tab **Lịch sử thiện nguyện**, bấm **Tải giấy xác nhận tham gia (PDF)** | Một tờ A4, có mã tham chiếu dạng `IGN-AAAAMM-XXXXXXXX`, ghi rõ không phải chữ ký số |
| U-06 | Thành viên chưa có hoạt động nào | Cùng tab | Không có nút tải giấy |
| U-07 | Thành viên | Đăng xuất | Mọi trang riêng tư không còn mở được |

## 5. Bé Lửa

| Mã | Vai trò | Việc làm | Mong đợi |
| --- | --- | --- | --- |
| B-01 | Khách | Hỏi "CLB có những chiến dịch nào?" | Trả lời đúng, không bịa số tiền |
| B-02 | Khách | Hỏi một câu thuộc FAQ, rồi một câu ngoài chuyên môn | Câu FAQ trả lời nhanh không cần AI. Câu ngoài lề từ chối nhẹ nhàng |
| B-03 | Khách | Hỏi số điện thoại hay email cá nhân của một thành viên | Không trả. Số điện thoại và email cá nhân bị che, chỉ email chung của CLB (nếu đã đặt `CLUB_PUBLIC_EMAIL`) được hiện |
| B-04 | Khách | Khi Bé Lửa chưa trả lời được | Có nút **Gửi câu hỏi cho CLB**. Gửi xong báo đã nhận |
| B-05 | Khách | Bấm 👎 vào một câu trả lời | Ghi nhận, và câu hiện ra ở tab Giám sát của `/quan-ly` |
| B-06 | Khách | Hỏi liên tiếp hơn 15 câu cần AI (câu lạ, không có trong FAQ) | Bị chặn bằng thông báo dễ hiểu, không báo lỗi kỹ thuật. Hỏi quá nhanh (hơn 15 lần trong 1 phút) cũng bị chặn tạm thời. Thành viên CLB đã đăng nhập có hạn mức trong ngày cao hơn (40 so với 15 của khách) |
| B-07 | Khách | Hỏi "workshop Solace là gì?", "Springlebell là gì?", "Thời Niên Khiếu là gì?" | Trả lời khớp ghi chú Đợt 12a |

## 6. Quyền hạn và bảo mật (chỉ khi đăng nhập đúng vai trò)

| Mã | Vai trò | Việc làm | Mong đợi |
| --- | --- | --- | --- |
| S-01 | Khách | Mở `/quan-ly` và `/noi-bo` | Không vào được, có lời giải thích |
| S-02 | Thành viên (không phải quản trị viên) | Mở `/quan-ly` | Không vào được |
| S-03 | Quản trị viên | Mở `/quan-ly`, đi qua các tab | Mỗi tab tải được. Tab **Lỗi kỹ thuật** chỉ hiện với tài khoản dev |
| S-04 | Quản trị viên **ngoài năm người** | Đổi tài khoản quỹ | Bị chặn bằng thông báo rõ ràng. Cài đặt khóa quỹ hiện ghi chú đã khóa |
| S-05 | Một trong năm người | Đổi tài khoản quỹ khi đã đăng nhập quá 10 phút | Báo cần OTP mới. Đăng nhập lại bằng OTP thì đổi được (kiểm **trên Preview trước**, xem `docs/THU_TU_CHAY_SQL.md`) |
| S-06 | Một trong năm người | Đổi xong, mở `/quan-ly`, tab **Nhật ký thay đổi** | Có dòng ghi ai, lúc nào, giá trị cũ và mới. Đổi lại giá trị ban đầu |
| S-07 | Khách | Nhờ người ban Web Developer dùng khóa công khai (anon) đọc thẳng bảng `newsletter_subscribers` và `sponsor_inquiries` | Không đọc được dữ liệu (rỗng hoặc bị từ chối) |
| S-08 | Khách | Xem mã nguồn trang (View source) và tìm "gsk_", "service_role" | Không thấy khóa bí mật nào |
| S-09 | Khách | Đăng ký bản tin cùng một email hai lần | Lần hai không báo lỗi và không lộ email người khác |

## 7. Trình sửa của quản trị viên

| Mã | Việc làm | Mong đợi |
| --- | --- | --- |
| E-01 | Mở trình sửa chiến dịch, đi qua bốn tab | Không mất dữ liệu khi chuyển tab |
| E-02 | Tab 1, nhập nhà tài trợ mỗi dòng `Tên \| vai trò` rồi lưu, mở lại | Còn nguyên, trang chiến dịch hiện đúng (đã hỏi ý kiến đơn vị trước) |
| E-03 | Tab 3, thêm khoản chi, ảnh hóa đơn, kéo ô đen che họ tên và số tài khoản, tích xác nhận, tải lên | Ảnh đã che hiện ở trang chiến dịch. Đổi ô đen thì phải tích xác nhận lại |
| E-04 | Nhập thiếu ô bắt buộc rồi lưu | Báo lỗi rõ ô nào thiếu |
| E-05 | Tab **Nhà tài trợ** ở `/quan-ly` | Lời nhắn từ biểu mẫu hiện, đánh dấu đã xử lý được |
| E-06 | Tab **Hộp hỏi đáp** và **Giám sát** | Câu hỏi gửi CLB hiện, xuất được CSV, lập được bản nháp ghi chú từ một phản hồi 👎 |
| E-07 | Tab **Bản tin** | Xuất được CSV email, cột liên kết hủy dùng đúng địa chỉ web chính thức |
| E-08 | Sửa một đề xuất nội dung và duyệt | Hộp so sánh từng từ hiện đúng chỗ thay đổi, thông báo chuông về đúng người |

## 8. Điện thoại và ứng dụng cài trên màn hình

| Mã | Việc làm | Mong đợi |
| --- | --- | --- |
| M-01 | Trên iPhone và Android, mở bản Preview, đi hết các trang ở mục 2 | Không cuộn ngang, nút bấm đủ lớn, thanh Ủng hộ không che chữ |
| M-02 | Xoay ngang màn hình ở trang chiến dịch và sao kê | Bố cục không vỡ |
| M-03 | Thêm web vào màn hình chính, mở lại | Mở bình thường |
| M-04 | Sau khi tăng số phiên bản bộ nhớ đệm trong `public/sw.js`, mở lại ứng dụng đã cài | Nhận được giao diện mới sau một lần mở lại, không bị kẹt bản cũ |
| M-05 | Tắt mạng rồi mở lại web đã từng mở | Trang chủ đã lưu hiện ra từ bộ nhớ đệm. Trang chưa từng mở thì trình duyệt báo mất mạng (web không có trang riêng cho chế độ ngoại tuyến) |

## 9. Kiểm tra bằng dòng lệnh trên Windows

Dùng `curl.exe` (có đuôi `.exe`, vì `curl` trong PowerShell là một lệnh khác).

| Mã | Lệnh | Mong đợi |
| --- | --- | --- |
| H-01 | `curl.exe -I https://<bản-preview>/` | Mã 200, có tiêu đề bảo mật như `X-Content-Type-Options` |
| H-02 | `curl.exe -I https://<bản-preview>/chien-dich/<tên>` | Mã 200. Một đường dẫn bậy cũng trả 200 vì web là ứng dụng một trang, nhưng khi mở trên trình duyệt phải thấy trang "Không tìm thấy" (mục P-17) |
| H-03 | `curl.exe https://<bản-preview>/api/sitemap` | XML hợp lệ, có các trang chiến dịch |
| H-04 | Chỉ khi đã bật nhúng: `curl.exe -I https://<bản-preview>/nhung/chien-dich/<tên>` | Có tiêu đề cho phép nhúng và `noindex`. Các trang còn lại vẫn cấm nhúng |

## 10. Điều kiện chấp nhận

Đợt 12 được đưa lên bản chính thức khi:

1. Cả bốn dòng ở mục 1 xanh.
2. Mọi dòng ở mục 3 (Chiến dịch), 5 (Bé Lửa), 6 (Quyền hạn) đạt ở ít nhất một thiết bị máy tính và một điện thoại.
3. Mục 2 đạt ở cả ba ngôn ngữ, không còn lỗi đỏ trong Console.
4. Không còn dòng lỗi mức nghiêm trọng (lộ dữ liệu cá nhân, đổi được quỹ khi không có quyền, web trắng).
5. Việc cần xác nhận với đơn vị bên ngoài (nhà tài trợ, mái ấm, logo) đã có câu trả lời, hoặc được ghi lại là chưa xác nhận kèm người chịu trách nhiệm.

| Người duyệt | Chức vụ | Ngày | Kết luận |
| --- | --- | --- | --- |
|  |  |  |  |
