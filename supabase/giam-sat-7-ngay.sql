-- =====================================================================
-- IGNISIA PTNK - Theo dõi 7 ngày đầu sau khi ra bản Đợt 12 (CHỈ ĐỌC, không đổi gì)
-- Cách dùng: Supabase > SQL Editor > New query > dán TỪNG khối (A, B, C) > Run. Chạy mỗi ngày một lần là đủ.
-- Mọi khối chỉ SELECT, chỉ trả số đếm và nội dung kỹ thuật; không in email, số điện thoại hay tên người dùng.
-- =====================================================================

-- ---------------------------------------------------------------------
-- A. Lỗi trình duyệt trong 7 ngày: lỗi nào lặp nhiều nhất, từ lúc nào đến lúc nào, ở bản phát hành nào.
--    Cách đọc: lỗi lặp trên 20 lần hoặc chỉ xuất hiện ở bản mới (cột release) thì xem trước.
--    Lỗi có chữ "ResizeObserver" hoặc "Script error" thường là nhiễu của trình duyệt, không cần sửa gấp.
-- ---------------------------------------------------------------------
select
  left(message, 120)            as loi,
  count(*)                      as so_lan,
  min(at at time zone 'Asia/Ho_Chi_Minh')::timestamp(0) as lan_dau,
  max(at at time zone 'Asia/Ho_Chi_Minh')::timestamp(0) as lan_cuoi,
  max(release)                  as ban_phat_hanh,
  max(left(url, 80))            as trang
from public.client_errors
where at > now() - interval '7 days'
group by left(message, 120)
order by so_lan desc
limit 20;

-- ---------------------------------------------------------------------
-- B. Bé Lửa trong 7 ngày: số lượt hỏi, lượt chạm hạn mức, câu chưa trả lời được, đánh giá 👍/👎, câu hỏi gửi về CLB.
--    Cách đọc: "chat_limit" tăng nhanh nghĩa là hạn mức đang chật; "faq_miss" cao là cần thêm câu trả lời sẵn;
--    club_questions trạng thái "new" còn tồn thì Ban Điều hành chưa đọc.
-- ---------------------------------------------------------------------
select day, kind, sum(n) as so_luot
from public.site_stats
where day > (now() at time zone 'Asia/Ho_Chi_Minh')::date - 7
  and kind in ('chat_ai', 'chat_faq', 'chat_limit', 'faq_miss', 'search_miss')
group by day, kind
order by day desc, kind;

select
  (at at time zone 'Asia/Ho_Chi_Minh')::date as ngay,
  count(*) filter (where rating = 1)  as tot,
  count(*) filter (where rating = -1) as chua_tot
from public.chat_feedback
where at > now() - interval '7 days'
group by 1
order by 1 desc;

select status, count(*) as so_cau, min(created_at at time zone 'Asia/Ho_Chi_Minh')::date as cau_cu_nhat
from public.club_questions
where created_at > now() - interval '7 days'
group by status
order by so_cau desc;

-- ---------------------------------------------------------------------
-- C. Link mời bạn bè (?ref=): bao nhiêu tài khoản mới trong 7 ngày đến từ link mời, và của ai.
--    Chỉ in tên đăng nhập công khai của người mời (cũng chính là nội dung ?ref=), cộng số tài khoản được mời.
--    Cột invited_by nằm trong auth.users.raw_user_meta_data; tài khoản tạo trước Đợt 12 không có cột này nên không bị tính.
-- ---------------------------------------------------------------------
select
  raw_user_meta_data ->> 'invited_by' as nguoi_moi,
  count(*)                            as so_tai_khoan_moi
from auth.users
where created_at > now() - interval '7 days'
  and coalesce(raw_user_meta_data ->> 'invited_by', '') <> ''
group by 1
order by so_tai_khoan_moi desc
limit 20;

-- Tổng số tài khoản mới trong cùng 7 ngày, để so với số đến từ link mời ở trên.
select count(*) as tai_khoan_moi_7_ngay
from auth.users
where created_at > now() - interval '7 days';
