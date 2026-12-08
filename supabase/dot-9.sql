-- =====================================================================
-- IGNISIA PTNK - ĐỢT 9: "Mô tả ảnh" cho bài đăng trên bảng tin (giúp người khiếm thị và giúp Bé Lửa trả lời về ảnh)
--
-- CÁCH CHẠY: Supabase > SQL Editor > dán toàn bộ > Run. Chạy lại nhiều lần không sao (idempotent).
-- ĐIỀU KIỆN: đã có bảng public.social_posts (social-v2.sql).
-- KHÔNG ĐỤNG: phân quyền (is_club_admin, is_club_member), chính sách RLS, và mọi cột cũ.
--             Chỉ THÊM 1 cột image_description cho bảng social_posts và 1 ràng buộc độ dài.
-- FILE KHÔNG CHỨA BÍ MẬT. Hoàn tác: supabase/dot-9-rollback.sql.
--
-- AI GHI / AI XEM
--   - Chỉ Quản trị viên sửa được cột này (qua chính sách social_posts_admin_write có sẵn).
--   - Ai xem được bài (khách, thành viên) thì đọc được mô tả ảnh của bài đó: bảng đã cấp quyền đọc cả bảng cho anon và
--     authenticated, bài chờ duyệt / đã ẩn vẫn chỉ Quản trị viên thấy (chính sách social_posts_read của dot-5.sql).
--
-- GHI CHÚ
--   - Mô tả ảnh của CHIẾN DỊCH / WORKSHOP không cần SQL: được lưu trong club_settings.config.campaignDetailsById
--     cùng các chi tiết khác của chiến dịch.
--   - Web chỉ ghi cột này khi có mô tả, nên chưa chạy file này thì mọi thứ khác vẫn lưu bình thường; chỉ khi nhập mô tả ảnh
--     cho bài đăng mới báo "Chưa chạy supabase/dot-9.sql".
-- =====================================================================

begin;

alter table public.social_posts
  add column if not exists image_description text;

-- Mô tả chỉ là một hai câu: chặn dữ liệu quá dài (web giới hạn 300 ký tự, ở đây để dư cho an toàn).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'social_posts_image_description_check') then
    alter table public.social_posts
      add constraint social_posts_image_description_check
      check (image_description is null or char_length(image_description) <= 600);
  end if;
end $$;

comment on column public.social_posts.image_description is
  'Mô tả ngắn nội dung ảnh của bài (một hai câu): làm chữ thay thế cho ảnh và là nguồn để trợ lý Bé Lửa trả lời về ảnh.';

commit;

-- Báo cho API của Supabase đọc lại cấu trúc bảng (nếu không, lần lưu đầu có thể báo "không tìm thấy cột image_description").
notify pgrst, 'reload schema';
