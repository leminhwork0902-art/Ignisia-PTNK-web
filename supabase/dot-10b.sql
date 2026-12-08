-- =====================================================================
-- IGNISIA PTNK — Đợt 10b (chạy SAU dot-10.sql; chạy lại nhiều lần an toàn)
--   1. Theo dõi chiến dịch (follows thêm loại 'campaign') + đếm người theo dõi
--   2. Thông báo riêng tư: thông báo gửi cho một người chỉ người đó (và Ban Điều hành) đọc được
--   3. Hỏi đáp công khai dưới mỗi chiến dịch (Q&A) có hộp thư cho Ban Điều hành
--   4. Nhật ký hành trình của chiến dịch (campaign_updates)
--   5. Real-time cho các bảng mới
-- Hoàn tác: supabase/dot-10b-rollback.sql
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Theo dõi chiến dịch
-- ---------------------------------------------------------------------
alter table public.follows drop constraint if exists follows_target_type_check;
alter table public.follows add constraint follows_target_type_check check (target_type in ('user', 'club', 'campaign'));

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
  if p_type not in ('user', 'club', 'campaign') then raise exception 'invalid_target'; end if;
  if char_length(coalesce(p_id, '')) not between 1 and 120 then raise exception 'invalid_target'; end if;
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

-- Số người theo dõi (chỉ trả con số, không lộ danh sách).
create or replace function public.follow_count(p_type text, p_id text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.follows where target_type = p_type and target_id = p_id
$$;
revoke all on function public.follow_count(text, text) from public;
grant execute on function public.follow_count(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Thông báo riêng tư
--    Trước đây site_notices đọc được bởi mọi người. Thông báo có target_type = 'user' chỉ người nhận (và Ban Điều hành) đọc được.
-- ---------------------------------------------------------------------
drop policy if exists site_notices_read on public.site_notices;
create policy site_notices_read on public.site_notices for select to anon, authenticated
  using (target_type is distinct from 'user' or target_id = auth.uid()::text or public.is_club_admin());

-- Có người theo dõi mình: báo riêng cho người được theo dõi (không nêu tên người theo dõi).
create or replace function public.notice_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.target_type = 'user' then
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('update', jsonb_build_object('vi', 'Bạn có người theo dõi mới', 'en', 'You have a new follower', 'zh', '您有新的关注者'),
              '/trang-ca-nhan', 'user', new.target_id);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
drop trigger if exists notice_follow_trg on public.follows;
create trigger notice_follow_trg after insert on public.follows for each row execute function public.notice_on_follow();

-- ---------------------------------------------------------------------
-- 3. Hỏi đáp dưới chiến dịch
-- ---------------------------------------------------------------------
create table if not exists public.campaign_qna (
  id          uuid primary key default gen_random_uuid(),
  campaign_id text not null check (char_length(campaign_id) between 1 and 120),
  asker       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  asker_name  text not null default '' check (char_length(asker_name) <= 60),
  question    text not null check (char_length(btrim(question)) between 5 and 500),
  answer      text check (answer is null or char_length(answer) <= 1500),
  status      text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  created_at  timestamptz not null default now(),
  answered_at timestamptz,
  answered_by uuid
);
create index if not exists campaign_qna_campaign_idx on public.campaign_qna (campaign_id, created_at desc);
create index if not exists campaign_qna_status_idx on public.campaign_qna (status, created_at desc);

create or replace function public.campaign_qna_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nm text;
  recent integer;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then raise exception 'not_authenticated'; end if;
    if not public.is_club_admin() then
      -- Người hỏi thường: luôn "chờ duyệt", không tự điền câu trả lời, tối đa 5 câu mỗi ngày.
      new.status := 'pending';
      new.answer := null;
      new.answered_at := null;
      new.answered_by := null;
      select count(*) into recent from public.campaign_qna where asker = auth.uid() and created_at > now() - interval '1 day';
      if recent >= 5 then raise exception 'too_many_questions'; end if;
    end if;
    new.asker := auth.uid();
    select left(coalesce(nullif(btrim(p.display_name), ''), 'Bạn đọc'), 60) into nm from public.profiles p where p.user_id = auth.uid() limit 1;
    new.asker_name := coalesce(nm, 'Bạn đọc');
    new.question := btrim(new.question);
  elsif tg_op = 'UPDATE' then
    if not public.is_club_admin() then raise exception 'forbidden'; end if;
    if new.answer is not null and old.answer is distinct from new.answer then
      new.answered_at := now();
      new.answered_by := auth.uid();
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists campaign_qna_guard_trg on public.campaign_qna;
create trigger campaign_qna_guard_trg before insert or update on public.campaign_qna for each row execute function public.campaign_qna_guard();

-- Khi Ban Điều hành trả lời và công khai: báo riêng cho người hỏi.
create or replace function public.notice_on_qna_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.status = 'published' and new.answer is not null and (tg_op = 'INSERT' or old.status is distinct from 'published' or old.answer is distinct from new.answer) then
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('update', jsonb_build_object('vi', 'Câu hỏi của bạn đã được trả lời', 'en', 'Your question has been answered', 'zh', '您的问题已得到回复'),
              '/chien-dich', 'user', new.asker::text);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
drop trigger if exists notice_qna_trg on public.campaign_qna;
create trigger notice_qna_trg after insert or update on public.campaign_qna for each row execute function public.notice_on_qna_answer();

alter table public.campaign_qna enable row level security;
drop policy if exists campaign_qna_read   on public.campaign_qna;
drop policy if exists campaign_qna_insert on public.campaign_qna;
drop policy if exists campaign_qna_admin  on public.campaign_qna;
create policy campaign_qna_read on public.campaign_qna for select to anon, authenticated
  using ((status = 'published' and answer is not null) or asker = auth.uid() or public.is_club_admin());
create policy campaign_qna_insert on public.campaign_qna for insert to authenticated with check (asker = auth.uid());
create policy campaign_qna_admin on public.campaign_qna for update to authenticated using (public.is_club_admin()) with check (public.is_club_admin());
drop policy if exists campaign_qna_delete on public.campaign_qna;
create policy campaign_qna_delete on public.campaign_qna for delete to authenticated using (public.is_club_admin() or asker = auth.uid());
revoke all on public.campaign_qna from anon, authenticated;
grant select on public.campaign_qna to anon, authenticated;
grant insert, delete on public.campaign_qna to authenticated;
grant update (answer, status) on public.campaign_qna to authenticated;
drop trigger if exists audit_row_trg on public.campaign_qna;
create trigger audit_row_trg after update or delete on public.campaign_qna for each row execute function public.audit_row('id');

-- ---------------------------------------------------------------------
-- 4. Nhật ký hành trình của chiến dịch
-- ---------------------------------------------------------------------
create table if not exists public.campaign_updates (
  id          uuid primary key default gen_random_uuid(),
  campaign_id text not null check (char_length(campaign_id) between 1 and 120),
  happened_on date not null default ((now() at time zone 'Asia/Ho_Chi_Minh')::date),
  title       jsonb not null,            -- {vi,en,zh}
  body        jsonb,
  image_url   text check (image_url is null or image_url like 'https://%' or image_url like '/images/%'),
  visible     boolean not null default true,
  sort        integer not null default 0,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);
create index if not exists campaign_updates_campaign_idx on public.campaign_updates (campaign_id, happened_on desc);
drop trigger if exists campaign_updates_stamp_trg on public.campaign_updates;
create trigger campaign_updates_stamp_trg before insert or update on public.campaign_updates for each row execute function public.stamp_updated();
alter table public.campaign_updates enable row level security;
drop policy if exists campaign_updates_read  on public.campaign_updates;
drop policy if exists campaign_updates_write on public.campaign_updates;
create policy campaign_updates_read on public.campaign_updates for select to anon, authenticated using (visible or public.is_club_admin());
create policy campaign_updates_write on public.campaign_updates for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
revoke all on public.campaign_updates from anon, authenticated;
grant select on public.campaign_updates to anon, authenticated;
grant insert, update, delete on public.campaign_updates to authenticated;
drop trigger if exists audit_row_trg on public.campaign_updates;
create trigger audit_row_trg after insert or update or delete on public.campaign_updates for each row execute function public.audit_row('id');

-- Cập nhật mới của chiến dịch: báo cho những ai đang theo dõi chiến dịch đó (thông báo chung gắn target campaign; chuông lọc theo danh sách theo dõi).
create or replace function public.notice_on_campaign_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  t text;
begin
  begin
    if new.visible and (tg_op = 'INSERT' or old.visible is distinct from true) then
      t := coalesce(new.title ->> 'vi', 'Cập nhật chiến dịch');
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('update', jsonb_build_object('vi', 'Cập nhật chiến dịch: ' || t, 'en', 'Campaign update: ' || coalesce(new.title ->> 'en', t), 'zh', '项目更新：' || coalesce(new.title ->> 'zh', t)),
              '/chien-dich', 'campaign', new.campaign_id);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
drop trigger if exists notice_campaign_update_trg on public.campaign_updates;
create trigger notice_campaign_update_trg after insert or update of visible on public.campaign_updates for each row execute function public.notice_on_campaign_update();

-- ---------------------------------------------------------------------
-- 5. Real-time
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['reactions', 'comments', 'campaign_qna', 'campaign_updates', 'site_notices', 'follows'] loop
    begin
      if to_regclass('public.' || t) is not null
         and exists (select 1 from pg_publication where pubname = 'supabase_realtime')
         and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    exception when others then
      null;
    end;
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
