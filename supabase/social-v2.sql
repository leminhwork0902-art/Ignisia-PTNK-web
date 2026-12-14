-- =====================================================================
-- IGNISIA PTNK v2.0: bình luận, thả tim, bài đăng mạng xã hội, hồ sơ cá nhân, theo dõi
--
-- CÁCH CHẠY
--  1. Mở Supabase > SQL Editor > New query, dán toàn bộ file này rồi bấm Run.
--  2. File chạy lại nhiều lần vẫn an toàn (không xóa dữ liệu cũ).
--  3. Cần đã chạy supabase/security.sql trước đó (file này dùng hai hàm
--     public.is_club_admin() và public.is_club_member() do security.sql tạo ra).
--
-- KHÔNG đụng tới các bảng hiện có: campaigns, transactions, org_members,
-- club_settings, club_access_config, club_internal_data, club_schedule.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Hồ sơ cá nhân
--    Khóa kín: trình duyệt không đọc/ghi trực tiếp, mọi thao tác đi qua các hàm
--    bên dưới. Nhờ vậy số điện thoại, ngày sinh, địa chỉ không bao giờ lộ ra ngoài.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  username      text unique,
  display_name  text,
  gender        text not null default '',
  birthdate     date,
  phone         text,
  bio           text,
  contact_email text,
  facebook_url  text,
  youtube_url   text,
  tiktok_url    text,
  address       text,
  avatar_url    text,
  cover_url     text,
  donor_alias   text,
  donor_code    text unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;

-- JSON trả về cho trình duyệt. include_private = true chỉ dùng cho chủ tài khoản.
create or replace function public._profile_json(p public.profiles, include_private boolean)
returns jsonb
language sql
stable
as $$
  select case when include_private then
    jsonb_build_object(
      'user_id', p.user_id, 'username', p.username, 'display_name', p.display_name,
      'gender', p.gender, 'birthdate', p.birthdate, 'phone', p.phone, 'bio', p.bio,
      'contact_email', p.contact_email, 'facebook_url', p.facebook_url,
      'youtube_url', p.youtube_url, 'tiktok_url', p.tiktok_url, 'address', p.address,
      'avatar_url', p.avatar_url, 'cover_url', p.cover_url,
      'donor_alias', p.donor_alias, 'donor_code', p.donor_code, 'created_at', p.created_at
    )
  else
    jsonb_build_object(
      'user_id', p.user_id, 'username', p.username, 'display_name', p.display_name,
      'bio', p.bio, 'facebook_url', p.facebook_url, 'youtube_url', p.youtube_url,
      'tiktok_url', p.tiktok_url, 'avatar_url', p.avatar_url, 'cover_url', p.cover_url,
      'created_at', p.created_at
    )
  end
$$;

-- Lấy hồ sơ của chính mình, tự tạo nếu chưa có.
create or replace function public.ensure_my_profile()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid  uuid := auth.uid();
  em   text;
  nm   text;
  av   text;
  base text;
  cand text;
  code text;
  n    int := 0;
  rec  public.profiles;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into rec from public.profiles where user_id = uid;
  if not found then
    select u.email,
           coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(u.email, '@', 1)),
           coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
      into em, nm, av
      from auth.users u where u.id = uid;

    base := regexp_replace(lower(split_part(coalesce(em, 'user'), '@', 1)), '[^a-z0-9]', '', 'g');
    if length(base) < 3 then base := 'user' || base; end if;
    base := left(base, 20);
    cand := base;
    while exists (select 1 from public.profiles where username = cand) and n < 30 loop
      n := n + 1;
      cand := base || (floor(random() * 9000) + 1000)::int::text;
    end loop;

    loop
      code := 'IGN' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from public.profiles where donor_code = code);
    end loop;

    insert into public.profiles (user_id, username, display_name, avatar_url, contact_email, donor_code)
    values (uid, cand, nm, av, em, code)
    returning * into rec;
  end if;

  return public._profile_json(rec, true);
end;
$$;

-- Lưu hồ sơ. Chỉ nhận các trường được phép, kiểm tra độ dài và định dạng link.
create or replace function public.save_my_profile(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  rec public.profiles;
  v_name text;
  v_gender text;
  v_birth date;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  perform public.ensure_my_profile();

  v_name := nullif(btrim(coalesce(p ->> 'display_name', '')), '');
  if v_name is not null and char_length(v_name) > 60 then
    raise exception 'display_name_too_long';
  end if;

  v_gender := coalesce(p ->> 'gender', '');
  if v_gender not in ('', 'male', 'female', 'other') then
    v_gender := '';
  end if;

  begin
    v_birth := nullif(p ->> 'birthdate', '')::date;
  exception when others then
    v_birth := null;
  end;

  update public.profiles set
    display_name  = coalesce(v_name, display_name),
    gender        = v_gender,
    birthdate     = v_birth,
    phone         = left(nullif(btrim(coalesce(p ->> 'phone', '')), ''), 20),
    bio           = left(nullif(btrim(coalesce(p ->> 'bio', '')), ''), 255),
    contact_email = left(nullif(btrim(coalesce(p ->> 'contact_email', '')), ''), 120),
    facebook_url  = case when coalesce(p ->> 'facebook_url', '') ~* '^https?://' then left(p ->> 'facebook_url', 300) else null end,
    youtube_url   = case when coalesce(p ->> 'youtube_url', '')  ~* '^https?://' then left(p ->> 'youtube_url', 300)  else null end,
    tiktok_url    = case when coalesce(p ->> 'tiktok_url', '')   ~* '^https?://' then left(p ->> 'tiktok_url', 300)   else null end,
    address       = left(nullif(btrim(coalesce(p ->> 'address', '')), ''), 200),
    avatar_url    = case when coalesce(p ->> 'avatar_url', '') ~* '^https://' then left(p ->> 'avatar_url', 500) else avatar_url end,
    cover_url     = case when p ? 'cover_url' then
                      (case when coalesce(p ->> 'cover_url', '') ~* '^https://' then left(p ->> 'cover_url', 500) else null end)
                    else cover_url end,
    donor_alias   = left(nullif(btrim(coalesce(p ->> 'donor_alias', '')), ''), 80),
    updated_at    = now()
  where user_id = uid
  returning * into rec;

  -- Đồng bộ tên và ảnh đã ghi kèm các bình luận cũ.
  update public.comments
     set author_name = coalesce(rec.display_name, author_name),
         author_avatar = rec.avatar_url,
         author_username = rec.username
   where user_id = uid;

  return public._profile_json(rec, true);
end;
$$;

create or replace function public.set_my_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  u   text := lower(btrim(coalesce(p_username, '')));
  rec public.profiles;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform public.ensure_my_profile();
  if u !~ '^[a-z0-9_.]{3,30}$' then
    raise exception 'invalid_username';
  end if;
  if exists (select 1 from public.profiles where username = u and user_id <> uid) then
    raise exception 'username_taken';
  end if;
  update public.profiles set username = u, updated_at = now() where user_id = uid returning * into rec;
  update public.comments set author_username = u where user_id = uid;
  return public._profile_json(rec, true);
end;
$$;

-- Hồ sơ công khai (không có số điện thoại, ngày sinh, địa chỉ, mã ủng hộ).
create or replace function public.get_public_profile(p_username text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  rec public.profiles;
  j   jsonb;
begin
  select * into rec from public.profiles where username = lower(btrim(coalesce(p_username, '')));
  if not found then
    return null;
  end if;
  j := public._profile_json(rec, false);
  j := j || jsonb_build_object(
    'follower_count', (select count(*) from public.follows f where f.target_type = 'user' and f.target_id = rec.user_id::text),
    'comment_count',  (select count(*) from public.comments c where c.user_id = rec.user_id and c.target_type in ('campaign', 'social_post'))
  );
  return j;
end;
$$;

-- Bình luận công khai gần đây của một người (không gồm nội bộ CLB).
create or replace function public.profile_activity(p_user uuid)
returns table (id uuid, target_type text, target_id text, body text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
    select c.id, c.target_type, c.target_id, c.body, c.created_at
    from public.comments c
    where c.user_id = p_user and c.target_type in ('campaign', 'social_post')
    order by c.created_at desc
    limit 30;
end;
$$;


-- ---------------------------------------------------------------------
-- 2. Bình luận kiểu Facebook (có trả lời, có ảnh)
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id              uuid primary key default gen_random_uuid(),
  target_type     text not null check (target_type in ('campaign', 'social_post', 'internal_post')),
  target_id       text not null,
  parent_id       uuid references public.comments(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  author_name     text not null,
  author_avatar   text,
  author_username text,
  body            text not null check (char_length(body) between 1 and 2000),
  image_url       text,
  created_at      timestamptz not null default now(),
  edited_at       timestamptz
);

create index if not exists comments_target_idx on public.comments (target_type, target_id, created_at);
create index if not exists comments_user_idx on public.comments (user_id, created_at desc);

alter table public.comments enable row level security;
revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert, update, delete on public.comments to authenticated;

drop policy if exists comments_read on public.comments;
drop policy if exists comments_insert on public.comments;
drop policy if exists comments_update_own on public.comments;
drop policy if exists comments_delete on public.comments;

-- Chiến dịch và bài đăng MXH: ai cũng đọc được. Bảng tin nội bộ: chỉ thành viên CLB.
create policy comments_read on public.comments
  for select to anon, authenticated
  using (target_type in ('campaign', 'social_post') or public.is_club_member());

create policy comments_insert on public.comments
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and (target_type in ('campaign', 'social_post') or public.is_club_member())
  );

create policy comments_update_own on public.comments
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy comments_delete on public.comments
  for delete to authenticated
  using (user_id = auth.uid() or public.is_club_admin());

-- Chống spam (tối đa 8 bình luận mỗi phút) và kiểm tra bình luận trả lời.
create or replace function public.comments_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.comments;
  recent int;
begin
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

-- Đếm bình luận theo bài (dùng cho nhãn "N bình luận" mà không cần tải cả danh sách).
create or replace function public.comment_counts(p_type text, p_ids text[] default null)
returns table (target_id text, cnt bigint)
language sql
stable
security definer
set search_path = public
as $$
  select c.target_id, count(*)::bigint
  from public.comments c
  where c.target_type = p_type
    and (p_ids is null or c.target_id = any (p_ids))
    and (p_type in ('campaign', 'social_post') or public.is_club_member())
  group by c.target_id
$$;

revoke all on function public.comment_counts(text, text[]) from public;
grant execute on function public.comment_counts(text, text[]) to anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. Thả tim (chiến dịch, bài đăng MXH, bình luận)
--    Người dùng chỉ thấy các tim của chính mình; số lượng tim đọc qua hàm đếm.
-- ---------------------------------------------------------------------
create table if not exists public.reactions (
  target_type text not null check (target_type in ('campaign', 'social_post', 'comment')),
  target_id   text not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (target_type, target_id, user_id)
);

create index if not exists reactions_target_idx on public.reactions (target_type, target_id);

alter table public.reactions enable row level security;
revoke all on public.reactions from anon, authenticated;
grant select, insert, delete on public.reactions to authenticated;

drop policy if exists reactions_own_select on public.reactions;
drop policy if exists reactions_own_insert on public.reactions;
drop policy if exists reactions_own_delete on public.reactions;
create policy reactions_own_select on public.reactions
  for select to authenticated using (user_id = auth.uid());
create policy reactions_own_insert on public.reactions
  for insert to authenticated with check (user_id = auth.uid());
create policy reactions_own_delete on public.reactions
  for delete to authenticated using (user_id = auth.uid());

create or replace function public.reaction_counts(p_type text, p_ids text[] default null)
returns table (target_id text, cnt bigint)
language sql
stable
security definer
set search_path = public
as $$
  select r.target_id, count(*)::bigint
  from public.reactions r
  where r.target_type = p_type
    and (p_ids is null or r.target_id = any (p_ids))
  group by r.target_id
$$;

revoke all on function public.reaction_counts(text, text[]) from public;
grant execute on function public.reaction_counts(text, text[]) to anon, authenticated;


-- ---------------------------------------------------------------------
-- 4. Bài đăng mạng xã hội (thay cho các link nhúng iframe)
--    Ai cũng đọc được, chỉ quản trị viên được thêm, sửa, xóa.
-- ---------------------------------------------------------------------
create table if not exists public.social_posts (
  id            uuid primary key default gen_random_uuid(),
  platform      text not null check (platform in ('facebook_post', 'facebook_video', 'tiktok')),
  source_url    text,
  title         text,
  content       text,
  images        jsonb not null default '[]'::jsonb,
  thumbnail_url text,
  author_name   text not null default 'Ignisia PTNK',
  author_avatar text,
  posted_at     timestamptz,
  imported      boolean not null default false,
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Mỗi link gốc chỉ có một bài (NULL được phép lặp).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'social_posts_source_url_key') then
    alter table public.social_posts add constraint social_posts_source_url_key unique (source_url);
  end if;
end $$;

create index if not exists social_posts_platform_idx on public.social_posts (platform, posted_at desc nulls last, created_at desc);

alter table public.social_posts enable row level security;
revoke all on public.social_posts from anon, authenticated;
grant select on public.social_posts to anon, authenticated;
grant insert, update, delete on public.social_posts to authenticated;

drop policy if exists social_posts_read on public.social_posts;
drop policy if exists social_posts_admin_write on public.social_posts;
create policy social_posts_read on public.social_posts
  for select to anon, authenticated using (true);
create policy social_posts_admin_write on public.social_posts
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());


-- ---------------------------------------------------------------------
-- 5. Theo dõi (người dùng theo dõi người dùng, hoặc theo dõi CLB)
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('user', 'club')),
  target_id   text not null,
  created_at  timestamptz not null default now(),
  primary key (follower_id, target_type, target_id)
);

alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;
grant select, insert, delete on public.follows to authenticated;

drop policy if exists follows_own_select on public.follows;
drop policy if exists follows_own_insert on public.follows;
drop policy if exists follows_own_delete on public.follows;
create policy follows_own_select on public.follows
  for select to authenticated using (follower_id = auth.uid());
create policy follows_own_insert on public.follows
  for insert to authenticated with check (follower_id = auth.uid());
create policy follows_own_delete on public.follows
  for delete to authenticated using (follower_id = auth.uid());

-- Danh sách người mình đang theo dõi, kèm tên và ảnh để hiển thị.
create or replace function public.my_follows()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'target_type', f.target_type,
    'target_id', f.target_id,
    'username', p.username,
    'display_name', p.display_name,
    'avatar_url', p.avatar_url
  ) order by f.created_at desc), '[]'::jsonb)
  from public.follows f
  left join public.profiles p on f.target_type = 'user' and p.user_id::text = f.target_id
  where f.follower_id = auth.uid()
$$;

revoke all on function public.my_follows() from public;
grant execute on function public.my_follows() to authenticated;


-- ---------------------------------------------------------------------
-- 6. Bình luận trực tiếp (realtime) cho bảng comments
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.comments;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- Các hàm hồ sơ phải gọi được từ trình duyệt đã đăng nhập (và hồ sơ công khai cho khách).
revoke all on function public.ensure_my_profile() from public;
revoke all on function public.save_my_profile(jsonb) from public;
revoke all on function public.set_my_username(text) from public;
revoke all on function public.get_public_profile(text) from public;
revoke all on function public.profile_activity(uuid) from public;
grant execute on function public.ensure_my_profile() to authenticated;
grant execute on function public.save_my_profile(jsonb) to authenticated;
grant execute on function public.set_my_username(text) to authenticated;
grant execute on function public.get_public_profile(text) to anon, authenticated;
grant execute on function public.profile_activity(uuid) to anon, authenticated;

-- Hàm theo dõi: bật/tắt theo dõi, trả về true nếu đang theo dõi sau khi gọi.
create or replace function public.toggle_follow(p_type text, p_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_type not in ('user', 'club') then raise exception 'invalid_target'; end if;
  if p_type = 'user' and p_id = uid::text then raise exception 'cannot_follow_self'; end if;
  if exists (select 1 from public.follows where follower_id = uid and target_type = p_type and target_id = p_id) then
    delete from public.follows where follower_id = uid and target_type = p_type and target_id = p_id;
    return false;
  end if;
  insert into public.follows (follower_id, target_type, target_id) values (uid, p_type, p_id);
  return true;
end;
$$;

revoke all on function public.toggle_follow(text, text) from public;
grant execute on function public.toggle_follow(text, text) to authenticated;

-- =====================================================================
-- Hoàn tác nhanh (chỉ chạy khi muốn gỡ toàn bộ tính năng v2.0, sẽ mất dữ liệu bình luận):
--   drop table if exists public.follows, public.reactions, public.comments,
--                        public.social_posts, public.profiles cascade;
-- =====================================================================
