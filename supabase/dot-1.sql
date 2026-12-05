-- =====================================================================
-- IGNISIA PTNK - Đợt 1 (chạy SAU supabase/security.sql và supabase/social-v2.sql)
-- =====================================================================

-- 1. Bình luận: tên, ảnh, tên người dùng lấy từ hồ sơ
create or replace function public.comments_guard()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  p public.comments;
  recent int;
  prof public.profiles;
  m_name text;
  m_avatar text;
begin
  -- Tên / ảnh / tên người dùng luôn lấy theo tài khoản thật, cả khi thêm lẫn khi sửa.
  select * into prof from public.profiles where user_id = new.user_id;
  if found then
    new.author_name := coalesce(nullif(btrim(prof.display_name), ''), 'Thành viên');
    new.author_avatar := prof.avatar_url;
    new.author_username := prof.username;
  else
    select coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(u.email, '@', 1)),
           coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
      into m_name, m_avatar
      from auth.users u
     where u.id = new.user_id;
    new.author_name := coalesce(nullif(btrim(m_name), ''), 'Thành viên');
    new.author_avatar := case
      when m_avatar ~* '^https://(res\.cloudinary\.com|[a-z0-9-]+\.googleusercontent\.com)/' then left(m_avatar, 500)
      else null
    end;
    new.author_username := null;
  end if;

  if tg_op = 'INSERT' then
    select count(*) into recent
      from public.comments
     where user_id = new.user_id and created_at > now() - interval '1 minute';
    if recent >= 8 then
      raise exception 'rate_limited';
    end if;
    if new.parent_id is not null then
      select * into p from public.comments where id = new.parent_id;
      if not found or p.target_type <> new.target_type or p.target_id <> new.target_id or p.parent_id is not null then
        raise exception 'invalid_parent';
      end if;
    end if;
    new.body := btrim(new.body);
    if char_length(new.body) = 0 then
      raise exception 'empty_comment';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.user_id <> old.user_id
       or new.target_type <> old.target_type
       or new.target_id <> old.target_id
       or new.parent_id is distinct from old.parent_id then
      raise exception 'immutable_columns';
    end if;
    new.body := btrim(new.body);
    if new.body is distinct from old.body then
      new.edited_at := now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists comments_guard_trg on public.comments;
create trigger comments_guard_trg
  before insert or update on public.comments
  for each row execute function public.comments_guard();

-- Sửa lại các bình luận cũ cho khớp hồ sơ thật (một lần).
update public.comments c
   set author_name = coalesce(nullif(btrim(p.display_name), ''), 'Thành viên'),
       author_avatar = p.avatar_url,
       author_username = p.username
  from public.profiles p
 where p.user_id = c.user_id
   and (
     c.author_name is distinct from coalesce(nullif(btrim(p.display_name), ''), 'Thành viên')
     or c.author_avatar is distinct from p.avatar_url
     or c.author_username is distinct from p.username
   );

-- 2. Lưu riêng ảnh đại diện
create or replace function public.set_my_avatar(p_url text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  u   text := btrim(coalesce(p_url, ''));
  rec public.profiles;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if char_length(u) > 500 or u !~ '^https://res\.cloudinary\.com/' then
    raise exception 'invalid_avatar';
  end if;
  perform public.ensure_my_profile();
  update public.profiles
     set avatar_url = u, updated_at = now()
   where user_id = uid
  returning * into rec;
  update public.comments set author_avatar = u where user_id = uid;
  return public._profile_json(rec, true);
end;
$$;

revoke all on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;

-- 3. Tra hồ sơ theo email cho bài Bảng tin CLB cũ (chỉ thành viên CLB)
--    Chỉ trả tên người dùng, tên hiển thị, ảnh. Không trả số điện thoại hay thông tin riêng.
create or replace function public.authors_by_email(p_emails text[])
returns table (email text, username text, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(u.email)::text, p.username, p.display_name, p.avatar_url
    from auth.users u
    join public.profiles p on p.user_id = u.id
   where public.is_club_member()
     and lower(u.email) = any (
       select lower(btrim(x)) from unnest(p_emails[1:200]) as x
     )
$$;

revoke all on function public.authors_by_email(text[]) from public, anon;
grant execute on function public.authors_by_email(text[]) to authenticated;

-- 4. Ảnh đại diện / ảnh bìa chỉ nhận từ Cloudinary hoặc Google
--    Link khác bị bỏ qua (giữ ảnh cũ), không báo lỗi để không làm hỏng luồng lưu hồ sơ.
create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  ok_re constant text := '^https://(res\.cloudinary\.com|[a-z0-9-]+\.googleusercontent\.com)/';
begin
  if new.avatar_url is not null and new.avatar_url !~* ok_re then
    new.avatar_url := case when tg_op = 'UPDATE' then old.avatar_url else null end;
  end if;
  if new.cover_url is not null and new.cover_url !~* ok_re then
    new.cover_url := case when tg_op = 'UPDATE' then old.cover_url else null end;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_trg on public.profiles;
create trigger profiles_guard_trg
  before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Báo cho Supabase nạp lại danh sách hàm mới.
notify pgrst, 'reload schema';