-- =====================================================================
-- IGNISIA PTNK: ĐỢT 5
--   (1) Cho quản trị viên đăng bài thẳng trên web (mục "Tin từ CLB"), không cần link Facebook / TikTok.
--   (2) Thêm cột "người đăng" và "trạng thái" để sau này mở đăng bài cho thành viên có kiểm duyệt (hướng B).
--       Đợt này CHƯA mở quyền đó: chỉ quản trị viên được thêm, sửa, xóa. Người xem chỉ thấy bài "published".
--
-- Chạy sau social-v2.sql. Chạy lại nhiều lần vẫn an toàn. Không xóa dữ liệu nào.
-- Cách chạy: Supabase > SQL Editor > New query > dán toàn bộ > Run.
-- =====================================================================
begin;

-- 1) Cho phép platform = 'native' (bài viết đăng trực tiếp trên web).
alter table public.social_posts drop constraint if exists social_posts_platform_check;
alter table public.social_posts
  add constraint social_posts_platform_check
  check (platform in ('facebook_post', 'facebook_video', 'tiktok', 'native'));

-- 2) Cột mới.
--    author_id: tài khoản đã đăng bài (để truy trách nhiệm, và để làm hướng B sau này).
--    status   : published = ai cũng thấy | pending = chờ duyệt | hidden = đã ẩn.
alter table public.social_posts
  add column if not exists author_id uuid references auth.users(id) on delete set null;
alter table public.social_posts
  add column if not exists status text not null default 'published';

alter table public.social_posts drop constraint if exists social_posts_status_check;
alter table public.social_posts
  add constraint social_posts_status_check
  check (status in ('published', 'pending', 'hidden'));

-- 3) Tự ghi người đăng khi thêm bài (không cần trình duyệt gửi lên, nên không giả mạo được).
create or replace function public.social_posts_set_author()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.author_id is null then
    new.author_id := auth.uid();
  end if;
  if new.created_by is null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists social_posts_set_author on public.social_posts;
create trigger social_posts_set_author
  before insert on public.social_posts
  for each row execute function public.social_posts_set_author();

-- 4) Bài tự đăng phải có chữ hoặc ảnh (ảnh là một danh sách), không có link gốc, tối đa 5000 ký tự và 20 ảnh.
alter table public.social_posts drop constraint if exists social_posts_native_check;
alter table public.social_posts
  add constraint social_posts_native_check
  check (
    platform <> 'native'
    or (
      source_url is null
      and jsonb_typeof(images) = 'array'
      and (
        nullif(btrim(coalesce(content, '')), '') is not null
        or case when jsonb_typeof(images) = 'array' then jsonb_array_length(images) else 0 end > 0
      )
      and char_length(coalesce(content, '')) <= 5000
      and case when jsonb_typeof(images) = 'array' then jsonb_array_length(images) else 0 end <= 20
    )
  );

-- 5) Người xem (kể cả khách) chỉ đọc được bài đã published.
--    Quản trị viên vẫn thấy tất cả nhờ chính sách social_posts_admin_write (FOR ALL) có sẵn.
drop policy if exists social_posts_read on public.social_posts;
create policy social_posts_read on public.social_posts
  for select to anon, authenticated
  using (status = 'published');

commit;

-- ---------------------------------------------------------------------
-- Kiểm tra nhanh (chạy riêng sau khi xong): phải thấy 2 cột author_id, status và constraint platform có 'native'.
--   select column_name from information_schema.columns
--    where table_schema = 'public' and table_name = 'social_posts' and column_name in ('author_id', 'status');
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'social_posts_platform_check';
--
-- ---------------------------------------------------------------------
-- HƯỚNG B (CHƯA BẬT, chỉ ghi lại để sau này làm): thành viên gửi bài, quản trị viên duyệt.
--   Khi làm, cần thêm đủ các chính sách sau rồi mới làm giao diện:
--   create policy social_posts_member_submit on public.social_posts
--     for insert to authenticated
--     with check (public.is_club_member() and platform = 'native' and status = 'pending' and author_id = auth.uid());
--   create policy social_posts_member_read_own on public.social_posts
--     for select to authenticated using (author_id = auth.uid());
--   (quản trị viên đổi status thành 'published' để duyệt, 'hidden' để ẩn)
--
-- ---------------------------------------------------------------------
-- HOÀN TÁC ĐỢT 5 (nếu cần): xóa bài tự đăng rồi gỡ các thay đổi.
--   delete from public.social_posts where platform = 'native';
--   drop trigger if exists social_posts_set_author on public.social_posts;
--   drop function if exists public.social_posts_set_author();
--   alter table public.social_posts drop constraint if exists social_posts_native_check;
--   alter table public.social_posts drop constraint if exists social_posts_status_check;
--   alter table public.social_posts drop constraint if exists social_posts_platform_check;
--   alter table public.social_posts add constraint social_posts_platform_check
--     check (platform in ('facebook_post', 'facebook_video', 'tiktok'));
--   drop policy if exists social_posts_read on public.social_posts;
--   create policy social_posts_read on public.social_posts for select to anon, authenticated using (true);
--   alter table public.social_posts drop column if exists status, drop column if exists author_id;