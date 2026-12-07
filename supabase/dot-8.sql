-- =====================================================================
-- IGNISIA PTNK - ĐỢT 8: Đăng bình luận Facebook lên web (tên + ảnh đại diện + nội dung, không có link sang trang cá nhân)
--
-- CÁCH CHẠY: Supabase > SQL Editor > dán toàn bộ > Run. Chạy lại nhiều lần không sao (idempotent).
-- ĐIỀU KIỆN: đã có bảng public.social_posts (social-v2.sql).
-- KHÔNG ĐỤNG: phân quyền (is_club_admin, is_club_member), chính sách RLS, và mọi cột cũ.
--             Chỉ THÊM 1 cột fb_comments cho bảng social_posts và 1 ràng buộc kích thước.
-- FILE KHÔNG CHỨA BÍ MẬT. Hoàn tác: supabase/dot-8-rollback.sql.
--
-- AI GHI / AI XEM
--   - Chỉ Quản trị viên sửa được fb_comments (qua chính sách social_posts_admin_write có sẵn).
--     Thành viên gửi bài (chỉ bài tự viết, platform = 'native') không có bình luận Facebook.
--   - Ai xem được bài (khách, thành viên) thì xem được bình luận của bài đó, vì bình luận hiện công khai dưới bài.
--
-- DẠNG DỮ LIỆU: mảng JSON, mỗi phần tử { name, text, time?, avatar?, at? }
--     name   tên người bình luận (chữ thường, KHÔNG có link tới trang Facebook của họ)
--     text   nội dung
--     time   chữ thời gian gốc trên Facebook (VD "1y", "3 ngày")
--     avatar link ảnh đại diện (https, nên là ảnh đã lưu lên Cloudinary)
--     at     thời điểm ISO (ước lượng từ "time" lúc nhập)
-- =====================================================================

begin;

alter table public.social_posts
  add column if not exists fb_comments jsonb not null default '[]'::jsonb;

-- Chặn dữ liệu sai dạng hoặc quá nặng (bài đăng được tải cùng bình luận trên trang chủ).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'social_posts_fb_comments_check') then
    alter table public.social_posts
      add constraint social_posts_fb_comments_check
      check (
        jsonb_typeof(fb_comments) = 'array'
        and jsonb_array_length(fb_comments) <= 500
        and octet_length(fb_comments::text) <= 400000
      );
  end if;
end $$;

comment on column public.social_posts.fb_comments is
  'Bình luận Facebook hiển thị dưới bài: mảng { name, text, time, avatar, at }. Không lưu link trang cá nhân.';

commit;

-- Báo cho API của Supabase đọc lại cấu trúc bảng (nếu không, lần lưu đầu có thể báo "không tìm thấy cột fb_comments").
notify pgrst, 'reload schema';
