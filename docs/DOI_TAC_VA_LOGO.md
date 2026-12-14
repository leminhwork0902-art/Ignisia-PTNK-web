# Rà soát đối tác và logo

Trang `/to-chuc-tin-tuong` có một nhóm 18 đơn vị đối tác và nhà tài trợ, lấy từ `PARTNER_SPONSOR_ORGS` trong `src/data/trustedOrgsSeed.js`. Nội dung gốc gom từ các booklet và ghi chú Bé Lửa "Danh sách nhà tài trợ và đối tác đồng hành qua 4 nhiệm kỳ", rồi đối chiếu với 205 bài đăng Facebook của CLB (làm sạch từ bảy tệp xuất bảng tin). Cột "Lần nhắc" đếm số lần tên đơn vị xuất hiện trong 205 bài đó. Con số thấp (TTE, Thủy Lợi 4, USNC, Art Club chỉ 2 lần) nghĩa là chỉ có rất ít bằng chứng công khai, nên càng cần xác nhận. **Chưa đơn vị nào xác nhận bằng văn bản** rằng đồng ý được nêu tên và dùng logo trên web. Việc này nên làm trước khi bản Đợt 12 ra chính thức.

## Bảng rà soát

Cột "Nguồn logo hiện tại" là nơi `node scripts/fetch-logos.mjs` tải về. Thư mục `public/images/orgs/` chưa có trong dự án, nên nếu bạn chưa chạy script (hoặc chưa tự đặt logo vào), web đang hiện huy hiệu chữ viết tắt thay cho logo. Ngay cả khi đã chạy, ảnh tải về chỉ là biểu tượng thu nhỏ của trang web đơn vị đó, chưa phải logo gốc.

| Đơn vị | Vai trò | Xuất hiện ở | Lần nhắc trong 205 bài | Tệp logo | Nguồn logo hiện tại | Việc cần làm |
| --- | --- | --- | --- | --- | --- | --- |
| American Study | NTT Kim cương · NTT Vàng | Workshop Solace (12/2024), Workshop Reverie (06/2025), HTTT Talkshow Ivy League (01/2025) | 44 | american-study.png | favicon americanstudy.edu.vn | Thay bằng logo gốc |
| YOLA | NTT Kim cương | Workshop Solace (12/2024), HTTT IELTS & SAT (2025) | 58 | yola.png | favicon yola.vn | Thay bằng logo gốc |
| USAS Global | NTT Hiện kim · NTT Bạc | Chuyến thăm Mái ấm Truyền Tin (Ignisia PTNK), Workshop Solace (12/2024) | 12 | usas-global.png | không có nguồn | Xin logo gốc từ đơn vị |
| King Car / Mr. Brown | NTT Vàng · NTT Hiện vật | Workshop Solace (12/2024), Workshop Reverie (06/2025) | 34 | mr-brown.png | favicon mrbrown.com.tw | Thay bằng logo gốc |
| BIDV MetLife | NTT Địa điểm (Venue) | Workshop Solace (07/12/2024) | 46 | bidv-metlife.png | favicon bidvmetlife.com.vn | Thay bằng logo gốc |
| Phuong Nam Education | NTT Địa điểm (Venue) | Workshop Pinocchia (27/12/2025) | 22 | pne.png | favicon phuongnameducation.com | Thay bằng logo gốc |
| Potato Clothing | NTT Đồng phục & Đồng hành | Áo CLB Gen 2.0 & 3.0, Workshop Solace (12/2024), Workshop Pinocchia (12/2025) | 64 | potato-clothing.png | favicon potatoclothing.vn | Thay bằng logo gốc |
| eTeacher | NTT Đồng hành | Workshop Pinocchia (12/2025) | 16 | eteacher.png | favicon eteacher.vn | Thay bằng logo gốc |
| EduBao Việt Nam | NTT Vàng | Workshop Reverie (06/2025) | 18 | edubao.png | favicon edubao.org | Thay bằng logo gốc |
| TTE | NTT Vàng | Workshop Reverie (06/2025) | 2 | tte.png | favicon tte.com.vn | Thay bằng logo gốc |
| Thủy Lợi 4 | NTT Vàng | Workshop Reverie (06/2025) | 2 | thuy-loi-4.png | hyco4.com.vn | Thay bằng logo gốc |
| USNC Education | NTT Vàng | Workshop Reverie (06/2025) | 2 | usnc.png | favicon usnc.edu.vn | Thay bằng logo gốc |
| Beemart | Đối tác địa điểm | Workshop Bittersweet (10 đến 11/08/2024) | 4 | beemart.png | không có nguồn | Xin logo gốc từ đơn vị |
| Photo Time | Đối tác hợp tác | Photobooth Photo Time x PTNK (11/2025) | 6 | photo-time.png | favicon phototimevn.com | Thay bằng logo gốc |
| SUGAR Vietnam | Đồng tổ chức | Vui Hội Trăng Rằm (01/10/2023) | 7 | sugar-vietnam.png | favicon sugarvietnam.org | Thay bằng logo gốc |
| Tổ Phát Thanh PTNK | Đối tác truyền thông (HTTT) | Mùa Yêu 5: Mùa Không Phai (02/2025), Mùa Yêu 6: The Blueprint of Scars (03/2026) | 6 | to-phat-thanh.png | không có nguồn | Xin logo gốc từ đơn vị |
| Art Club PTNK | Đồng tổ chức gian hàng | Gian hàng "Thời Niên Khiếu", 30 năm PTNK (11/2026) | 2 | art-club-ptnk.png | không có nguồn | Xin logo gốc từ đơn vị |
| ELVIA Project | Đối tác truyền thông (HTTT) | HTTT Tuyển thành viên Gen 3.0 (01/2025) | 22 | elvia.png | favicon facebook.com | Logo đang là của Facebook, phải thay |

## Xử lý theo mức gấp

1. **ELVIA Project: sai logo.** Nguồn tải là biểu tượng của Facebook, nên nếu chạy script thì thẻ ELVIA sẽ hiện logo Facebook. Đừng chạy `fetch-logos.mjs` cho tệp này. Hãy tự đặt logo ELVIA vào `public/images/orgs/elvia.png`.
2. **Bốn đơn vị chưa có nguồn tải:** USAS Global, Beemart, Tổ Phát Thanh PTNK, Art Club PTNK. Hiện web dùng huy hiệu chữ. Nhắn xin logo gốc, hoặc để nguyên huy hiệu chữ nếu đơn vị không phản hồi.
3. **King Car / Mr. Brown:** logo tải từ `mrbrown.com.tw`, trang của thương hiệu ở Đài Loan. Hỏi lại xem đơn vị đồng hành ở Việt Nam dùng nhận diện nào rồi mới thay.
4. **Các đơn vị còn lại (12):** biểu tượng thu nhỏ thường mờ khi hiện to ở trang `/to-chuc-tin-tuong`. Thay bằng bản gốc khi có.

## Cách thay logo

1. Xin tệp PNG nền trong suốt, cạnh dài từ 512 px, nhẹ dưới 100 KB. Xin kèm lời đồng ý dùng logo trên web CLB.
2. Đặt vào `public/images/orgs/` đúng tên ở cột "Tệp logo". Script `fetch-logos.mjs` chỉ tải logo còn thiếu, không ghi đè tệp bạn đã đặt (chỉ ghi đè khi có `--force`, nên đừng dùng cờ này).
3. Logo chữ trắng hoặc nền trong suốt màu sáng sẽ mất trên khung trắng. Thêm `logoTone: 'dark'` vào đúng đơn vị trong `trustedOrgsSeed.js`, hoặc điền mã `id` của đơn vị vào `DARK_LOGO_IDS` trong `src/data/logoTones.js`. Hiện chưa đơn vị nào được đánh dấu, nên cần xem từng logo sau khi đặt.
4. Tăng số phiên bản bộ nhớ đệm trong `public/sw.js` để điện thoại lấy logo mới.

## Việc khác phát hiện khi rà

- **20 CLB cùng trường** (nguồn ScholarBridge ClubList) đang dùng ảnh logo nằm trên kho lưu trữ Supabase của ScholarBridge, đường dẫn dạng `.../storage/v1/object/public/club-images/imports/...`. Nếu họ dọn kho đó, logo của 20 CLB sẽ mất. Nên xin phép rồi tải về, đưa lên Cloudinary của CLB.
- **Mặt Trời Năng Khiếu và EarthiTects** được nêu trong ghi chú Bé Lửa là đồng tổ chức gian hàng "Thời Niên Khiếu", nhưng chưa có thẻ trong danh sách. Quyết định có thêm hay không.
- **Mái ấm Hoa Hồng Nhỏ** (bản đồ thiện nguyện): tên này không xuất hiện ở bài đăng Facebook nào trong 205 bài, nên chưa có nguồn đối chiếu. Tên, địa chỉ và vị trí ghim cần một người đã đến đó xác nhận trước khi để công khai.
- **Mái ấm Kim Chi:** mã nguồn và bản đồ viết "Chùa Long Thạnh" (Thủ Thừa, Long An), còn hai bài Facebook viết "Long Thành". Hỏi lại và chọn một cách viết cho mọi nơi.
- Nhà tài trợ ghi trong từng chiến dịch (trang `/nha-tai-tro/<tên>`) là dữ liệu riêng, nhập ở trình sửa chiến dịch, không lấy từ bảng này. Xem `docs/TINH_NANG_NANG_CAO.md` mục 6.
