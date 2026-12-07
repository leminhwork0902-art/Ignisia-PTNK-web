-- =====================================================================
-- IGNISIA PTNK - HOÀN TÁC ĐỢT 8 (chỉ chạy khi cần quay lại trước đợt 8)
-- CẢNH BÁO: xóa toàn bộ bình luận Facebook đã đăng kèm các bài (cột fb_comments). Bài đăng, ảnh, tim, bình luận của thành viên
-- không bị ảnh hưởng. Web bản mới vẫn chạy bình thường sau khi hoàn tác: bài chỉ không còn khung bình luận Facebook.
-- =====================================================================
begin;

alter table public.social_posts drop constraint if exists social_posts_fb_comments_check;
alter table public.social_posts drop column if exists fb_comments;

commit;

notify pgrst, 'reload schema';
