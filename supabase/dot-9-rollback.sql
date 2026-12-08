-- =====================================================================
-- IGNISIA PTNK - HOÀN TÁC ĐỢT 9 (chỉ chạy khi cần quay lại trước đợt 9)
-- CẢNH BÁO: xóa toàn bộ "Mô tả ảnh" đã nhập cho các bài đăng (cột image_description). Bài đăng, ảnh, tim, bình luận không bị
-- ảnh hưởng. Web bản mới vẫn chạy bình thường sau khi hoàn tác: bài chỉ không còn mô tả ảnh (mô tả ảnh của chiến dịch nằm
-- trong cấu hình CLB, không bị ảnh hưởng).
-- =====================================================================
begin;

alter table public.social_posts drop constraint if exists social_posts_image_description_check;
alter table public.social_posts drop column if exists image_description;

commit;

notify pgrst, 'reload schema';
