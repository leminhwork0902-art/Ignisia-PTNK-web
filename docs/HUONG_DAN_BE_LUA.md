# Bé Lửa: cách trợ lý lấy thông tin và cách chỉnh

## 1. Bé Lửa trả lời bằng ba lớp

1. **Câu hỏi thường gặp, trả lời ngay** (không gọi AI, không tốn lượt): cách ủng hộ, số dư và sao kê, chiến dịch đang mở, cách tham gia CLB, liên hệ, giới thiệu, các ban, lịch sử các thế hệ, lời chào, lời cảm ơn. Số liệu lấy từ chính dữ liệu web đang hiển thị. Ba nút gợi ý nhanh trong khung chat thuộc lớp này.
2. **AI (Groq)** cho mọi câu còn lại (câu hỏi gộp nhiều ý, câu hỏi về một chiến dịch cụ thể, nhân sự, bài đăng...). Máy chủ **tự đọc dữ liệu công khai từ Supabase** mỗi khi có câu hỏi (nhớ tạm 60 giây), nên bạn đăng chiến dịch, lịch, bài mới lên web là Bé Lửa biết trong vòng khoảng một phút, không cần làm gì thêm.
3. **Câu trả lời dự phòng** khi máy chủ AI không phản hồi hoặc người dùng đã hỏi hết lượt AI trong ngày (khách 15 câu, thành viên CLB 40 câu).

## 2. Bé Lửa đọc những gì, không đọc những gì

Đọc (chỉ phần công khai, bằng khóa `anon`, không dùng `service_role`): chiến dịch và workshop, chi tiết chiến dịch (câu chuyện, nơi nhận, hoạt động, mô tả ảnh), lịch hoạt động sắp tới, tổng thu / tổng chi / số dư, trưởng và phó các ban đang để công khai, các bài đã đăng trên bảng tin, thông tin CLB và kênh liên hệ.

Không đọc: bình luận (kể cả bình luận Facebook), hồ sơ cá nhân, đăng ký tham gia, việc nội bộ, thông báo nội bộ, danh sách quản trị và thành viên, đề xuất, điểm đóng góp, **tên người đóng góp và nội dung chuyển khoản trong sao kê**. Bảng riêng tư vốn đã bị khóa bằng RLS; code còn chọn cột thủ công thêm một lớp nữa.

## 3. Việc cần làm một lần

1. Supabase, **SQL Editor**: chạy `supabase/dot-9.sql` (thêm cột mô tả ảnh cho bài đăng). Có thể bỏ qua nếu chưa cần mô tả ảnh cho bài đăng.
2. Vercel, **Settings, Environment Variables**: đã có `GROQ_API_KEY` là đủ. Máy chủ tự dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` có sẵn; nếu muốn tách riêng thì đặt `SUPABASE_URL` và `SUPABASE_ANON_KEY`. **Không** đặt khóa `service_role` cho phần này.
3. Deploy. Sau khi deploy, tăng cache PWA (`public/sw.js` đã được tăng lên v18 trong gói này) để điện thoại tải bản mới.
4. Thử: hỏi Bé Lửa "Ai là chủ nhiệm CLB?" hoặc tên một chiến dịch đang mở; hỏi bằng tiếng Anh và tiếng Trung xem có trả lời đúng ngôn ngữ không. Để biết máy chủ có tự đọc được Supabase không: mở trang web, bấm F12, thẻ **Network**, hỏi một câu AI (ví dụ "Ai là chủ nhiệm CLB?"), bấm vào yêu cầu `chat`, xem **Response**: `"knowledge":"server"` là máy chủ đã tự đọc Supabase; `"knowledge":"client"` là đang dùng dữ liệu dự phòng do trình duyệt gửi (kiểm tra biến môi trường Supabase trên Vercel, hoặc xem Vercel, **Logs**, hàm `api/chat`: dòng "không nạp được chatKnowledge" hoặc "đọc kiến thức lỗi").

## 4. Mô hình AI

Dùng `openai/gpt-oss-120b`, nếu lỗi hoặc hết lượt thì `openai/gpt-oss-20b`, nhiệt độ 0.3 (trả lời bám dữ liệu, ít sáng tạo). Các mô hình Llama 3.1 8B, Llama 3.3 70B, Llama 4 Scout và Qwen3 32B mà bản cũ dùng đã được Groq ngừng phục vụ (hạn chót tháng 7 và tháng 8 năm 2026) nên được thay. Theo trang giới hạn của Groq lúc viết, gói miễn phí cho hai mô hình này khoảng 30 yêu cầu mỗi phút, 1.000 yêu cầu mỗi ngày và 8.000 token mỗi phút (con số có thể đổi, bạn nên xem lại trong trang quản lý Groq); web đã giữ ngữ cảnh gọn (tối đa 4.500 ký tự) và cho FAQ trả lời không qua AI để tiết kiệm. Đổi mô hình thì sửa `PREFERRED_MODELS` ở đầu `api/chat.js` và kiểm tra lại trang deprecations của Groq.

## 5. Thêm câu hỏi thường gặp

Mở `src/data/chatbotFaq.js`, thêm một mục vào `FAQ_ENTRIES` (có sẵn hướng dẫn ở đầu file): `id`, `match` (các nhóm từ khóa, viết thường, không dấu, gộp cả tiếng Việt, Anh, Trung), `answer(lang)` trả đủ ba ngôn ngữ. Chỉ viết những điều chắc chắn đúng. Sau đó chạy `npm test` (đã có sẵn bộ kiểm tra mọi mục có đủ ba ngôn ngữ và không trả lời nhầm câu hỏi gộp).

Lưu ý: câu hỏi nhắc tên hoặc mã một chiến dịch, câu hỏi dài trên 140 ký tự và câu hỏi khớp nhiều mục luôn được giao cho AI, để tránh trả lời sai.

## 6. Giới hạn nên biết

- Bé Lửa chỉ biết những gì đã có trên web. Thông tin chưa đăng (ví dụ link đơn tuyển thành viên đang để trống trong `src/data/introContent.js`) thì Bé Lửa sẽ nói là chưa có và mời nhắn fanpage.
- Bé Lửa chỉ đọc chữ, không nhìn được ảnh. Muốn Bé Lửa nói đúng về một ảnh, hãy nhập **Mô tả ảnh** (xem `HUONG_DAN_BANG_TIN.md`).
- Giới hạn tần suất 15 lượt mỗi phút theo IP dùng bộ đếm chung ở Supabase khi đã chạy `supabase/dot-12e-rate-limit.sql`. Chưa chạy thì đếm trong bộ nhớ từng instance của Vercel, chỉ là lớp chặn cơ bản.
