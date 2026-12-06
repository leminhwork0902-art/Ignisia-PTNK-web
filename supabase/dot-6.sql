-- =====================================================================
-- IGNISIA PTNK - ĐỢT 6: phân quyền 5 cấp, đề xuất chờ duyệt, Nội bộ có bảng riêng,
--                        nối thẻ thành viên với tài khoản, đăng ký hỗ trợ chiến dịch
--
-- CÁCH CHẠY: Supabase > SQL Editor > dán toàn bộ > Run. Chạy lại nhiều lần không sao (idempotent).
-- ĐIỀU KIỆN: đã chạy security.sql, social-v2.sql, dot-1.sql, dot-3.sql, dot-5.sql.
-- KHÔNG ĐỤNG: is_club_admin(), is_club_member() (kể cả bản dot-2-aal2.sql nếu bạn đã chạy).
-- FILE KHÔNG CHỨA BÍ MẬT. Hoàn tác: supabase/dot-6-rollback.sql.
--
-- 5 CẤP QUYỀN
--   1. Khách            : chỉ xem phần công khai.
--   2. Đăng nhập        : bình luận, thả tim, hồ sơ, điểm, đăng ký hỗ trợ chiến dịch.
--   3. Thành viên CLB   : vào Nội bộ, nộp bài, đề xuất bài / hoạt động, sửa thẻ giới thiệu của mình.
--   4. Trưởng/Phó ban   : quản lý task ban mình, gửi đề xuất sửa nội dung (chờ Ban Điều hành duyệt).
--   5. Ban Điều hành+Dev: nằm trong danh sách Admin (club_access_config.admin_emails). Sửa trực tiếp.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Hàm hỗ trợ phân quyền (chỉ đọc danh sách thành viên trong club_access_config)
-- ---------------------------------------------------------------------
create or replace function public._my_member_item()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select m.item
    from public.club_access_config c,
         lateral jsonb_array_elements(coalesce(to_jsonb(c.member_access_list), '[]'::jsonb)) as m(item)
   where c.id = 'default'
     and public.current_email() <> ''
     and lower(coalesce(m.item ->> 'email', '')) = public.current_email()
   limit 1
$$;

-- Tên ban của người đang đăng nhập (viết hoa), rỗng nếu không có trong danh sách.
create or replace function public.my_department()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select upper(btrim(coalesce(public._my_member_item() ->> 'department', '')))
$$;

-- Trưởng/Phó ban hoặc Chủ nhiệm/Phó chủ nhiệm theo danh sách thành viên.
create or replace function public.is_club_lead()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(btrim(coalesce(public._my_member_item() ->> 'role', '')))
         in ('president', 'vice president', 'head', 'vice head')
$$;

-- Quản trị viên, hoặc Trưởng/Phó của đúng ban đó (ban EXECUTIVE và WEB DEVELOPER quản lý mọi ban).
create or replace function public.can_manage_dept(p_dept text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_club_admin()
      or (
        public.is_club_lead()
        and (
          public.my_department() in ('EXECUTIVE', 'WEB DEVELOPER', 'ALL')
          or public.my_department() = upper(btrim(coalesce(p_dept, '')))
        )
      )
$$;

-- Bài/việc của ban đó người này có được thấy không (ban ALL ai trong CLB cũng thấy).
create or replace function public.in_my_dept(p_dept text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select upper(btrim(coalesce(p_dept, 'ALL'))) in ('ALL', '')
      or public.can_manage_dept(p_dept)
      or public.my_department() = upper(btrim(p_dept))
$$;

revoke all on function public._my_member_item() from public, anon, authenticated;
revoke all on function public.my_department() from public;
revoke all on function public.is_club_lead() from public;
revoke all on function public.can_manage_dept(text) from public;
revoke all on function public.in_my_dept(text) from public;
grant execute on function public.my_department() to authenticated;
grant execute on function public.is_club_lead() to authenticated;
grant execute on function public.can_manage_dept(text) to authenticated;
grant execute on function public.in_my_dept(text) to authenticated;

-- Hàm tiện ích: đọc ngày an toàn từ chuỗi (dùng khi chuyển dữ liệu cũ).
create or replace function public._try_date(p text)
returns date
language plpgsql
immutable
as $$
begin
  if p is null or btrim(p) = '' then return null; end if;
  return substring(btrim(p) from '^\d{4}-\d{2}-\d{2}')::date;
exception when others then
  return null;
end;
$$;
revoke all on function public._try_date(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Mở rộng các danh sách loại có sẵn (bình luận trên task, điểm từ task / hoạt động)
-- ---------------------------------------------------------------------
alter table public.comments drop constraint if exists comments_target_type_check;
alter table public.comments
  add constraint comments_target_type_check
  check (target_type in ('campaign', 'social_post', 'internal_post', 'task'));

alter table public.contribution_points drop constraint if exists contribution_points_kind_check;
alter table public.contribution_points
  add constraint contribution_points_kind_check
  check (kind in ('login', 'donation', 'manual', 'task', 'activity'));

-- Mỗi bài nộp / mỗi lượt đăng ký chỉ được cộng điểm một lần.
create unique index if not exists contribution_points_ref_once
  on public.contribution_points (ref) where kind in ('task', 'activity');

-- ---------------------------------------------------------------------
-- 2. Task Nội bộ có bảng riêng (thay cho cục JSON trong club_internal_data)
-- ---------------------------------------------------------------------
create table if not exists public.club_tasks (
  id             text primary key check (char_length(id) between 1 and 80),
  title          text not null check (char_length(btrim(title)) between 1 and 200),
  description    text not null default '' check (char_length(description) <= 4000),
  department     text not null default 'ALL' check (char_length(department) <= 40),
  assignee_name  text not null default '' check (char_length(assignee_name) <= 200),
  assignee_email text not null default '' check (char_length(assignee_email) <= 200),
  priority       text not null default 'normal' check (priority in ('urgent', 'high', 'normal')),
  status         text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'done')),
  due_date       date,
  doc_url        text not null default '' check (char_length(doc_url) <= 500),
  task_blocks    jsonb not null default '[]'::jsonb
                 check (jsonb_typeof(task_blocks) = 'array' and pg_column_size(task_blocks) <= 60000),
  checklist      jsonb not null default '[]'::jsonb
                 check (jsonb_typeof(checklist) = 'array' and pg_column_size(checklist) <= 20000),
  points         integer not null default 0 check (points between 0 and 50),
  created_by     text not null default '',
  created_by_id  uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists club_tasks_dept_idx on public.club_tasks (department, status);
create index if not exists club_tasks_due_idx on public.club_tasks (due_date) where status <> 'done';

alter table public.club_tasks enable row level security;
revoke all on public.club_tasks from anon, authenticated;
grant select, insert, update, delete on public.club_tasks to authenticated;

drop policy if exists club_tasks_read on public.club_tasks;
drop policy if exists club_tasks_insert on public.club_tasks;
drop policy if exists club_tasks_update on public.club_tasks;
drop policy if exists club_tasks_delete on public.club_tasks;
create policy club_tasks_read on public.club_tasks
  for select to authenticated using (public.is_club_member());
create policy club_tasks_insert on public.club_tasks
  for insert to authenticated with check (public.can_manage_dept(department));
create policy club_tasks_update on public.club_tasks
  for update to authenticated
  using (public.can_manage_dept(department)) with check (public.can_manage_dept(department));
create policy club_tasks_delete on public.club_tasks
  for delete to authenticated using (public.can_manage_dept(department));

-- Gắn người tạo và giờ sửa, không tin dữ liệu trình duyệt gửi lên.
create or replace function public.club_tasks_stamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_by_id := coalesce(auth.uid(), new.created_by_id);
  else
    new.created_by_id := old.created_by_id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
revoke all on function public.club_tasks_stamp() from public, anon, authenticated;
drop trigger if exists club_tasks_stamp on public.club_tasks;
create trigger club_tasks_stamp before insert or update on public.club_tasks
  for each row execute function public.club_tasks_stamp();

-- Người làm task (đúng người được giao hoặc cùng ban) cập nhật tiến độ và checklist.
-- Chuyển sang 'done' chỉ qua duyệt bài nộp hoặc quản lý ban.
create or replace function public.set_task_progress(p_id text, p_status text, p_checklist jsonb default null)
returns public.club_tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.club_tasks;
  mine boolean;
begin
  if auth.uid() is null or not public.is_club_member() then raise exception 'forbidden'; end if;
  select * into t from public.club_tasks where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  mine := (t.assignee_email <> '' and lower(t.assignee_email) = public.current_email())
          or public.my_department() = upper(btrim(t.department));
  if not (mine or public.can_manage_dept(t.department)) then raise exception 'forbidden'; end if;
  if p_status is not null then
    if p_status not in ('todo', 'in_progress', 'review', 'done') then raise exception 'invalid_status'; end if;
    if p_status = 'done' and not public.can_manage_dept(t.department) then raise exception 'forbidden'; end if;
    t.status := p_status;
  end if;
  if p_checklist is not null then
    if jsonb_typeof(p_checklist) <> 'array' or jsonb_array_length(p_checklist) > 50 then raise exception 'invalid_checklist'; end if;
    t.checklist := p_checklist;
  end if;
  update public.club_tasks set status = t.status, checklist = t.checklist where id = p_id returning * into t;
  return t;
end;
$$;
revoke all on function public.set_task_progress(text, text, jsonb) from public, anon;
grant execute on function public.set_task_progress(text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Bài nộp của task (nhiều lần nộp, có duyệt / yêu cầu sửa / nhận xét, tự cộng điểm)
-- ---------------------------------------------------------------------
create table if not exists public.task_submissions (
  id             uuid primary key default gen_random_uuid(),
  task_id        text not null references public.club_tasks(id) on delete cascade,
  user_id        uuid references auth.users(id) on delete set null,
  author_name    text not null default '',
  url            text not null check (char_length(url) between 1 and 500),
  note           text not null default '' check (char_length(note) <= 1000),
  version        integer not null default 1,
  status         text not null default 'submitted'
                 check (status in ('submitted', 'changes_requested', 'approved', 'rejected')),
  review_note    text not null default '' check (char_length(review_note) <= 1000),
  reviewer_id    uuid,
  reviewer_name  text not null default '',
  reviewed_at    timestamptz,
  points_awarded integer not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists task_submissions_task_idx on public.task_submissions (task_id, created_at);
create index if not exists task_submissions_user_idx on public.task_submissions (user_id, created_at desc);

alter table public.task_submissions enable row level security;
revoke all on public.task_submissions from anon, authenticated;
grant select on public.task_submissions to authenticated;
drop policy if exists task_submissions_read on public.task_submissions;
create policy task_submissions_read on public.task_submissions
  for select to authenticated using (public.is_club_member());

-- Tên hiển thị của người đang đăng nhập (hồ sơ, rồi tên trong tài khoản, rồi đầu email).
create or replace function public._my_display_name()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select left(coalesce(
           nullif(btrim((select p.display_name from public.profiles p where p.user_id = auth.uid())), ''),
           nullif(btrim((select u.raw_user_meta_data ->> 'full_name' from auth.users u where u.id = auth.uid())), ''),
           split_part(public.current_email(), '@', 1),
           'Thành viên'), 80)
$$;
revoke all on function public._my_display_name() from public, anon, authenticated;

create or replace function public.submit_task_work(p_task_id text, p_url text, p_note text default '')
returns public.task_submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.club_tasks;
  s public.task_submissions;
  v_url text := btrim(coalesce(p_url, ''));
  mine boolean;
  recent int;
begin
  if auth.uid() is null or not public.is_club_member() then raise exception 'forbidden'; end if;
  if v_url !~* '^https?://[^\s]+$' or char_length(v_url) > 500 then raise exception 'invalid_url'; end if;
  select * into t from public.club_tasks where id = p_task_id for update;
  if not found then raise exception 'not_found'; end if;
  mine := (t.assignee_email <> '' and lower(t.assignee_email) = public.current_email())
          or public.my_department() = upper(btrim(t.department));
  if not (mine or public.can_manage_dept(t.department)) then raise exception 'forbidden'; end if;
  select count(*) into recent from public.task_submissions
   where user_id = auth.uid() and created_at > now() - interval '1 day';
  if recent >= 30 then raise exception 'too_many'; end if;
  -- Bài nộp trước còn chờ duyệt thì được thay bằng bài mới (không chồng nhiều bài chờ).
  update public.task_submissions set status = 'rejected', review_note = 'Đã thay bằng bài nộp mới',
         reviewed_at = now()
   where task_id = p_task_id and user_id = auth.uid() and status = 'submitted';
  insert into public.task_submissions (task_id, user_id, author_name, url, note, version)
  values (p_task_id, auth.uid(), public._my_display_name(), v_url, left(coalesce(p_note, ''), 1000),
          1 + coalesce((select max(version) from public.task_submissions where task_id = p_task_id), 0))
  returning * into s;
  if t.status <> 'done' then
    update public.club_tasks set status = 'review' where id = p_task_id;
  end if;
  return s;
end;
$$;
revoke all on function public.submit_task_work(text, text, text) from public, anon;
grant execute on function public.submit_task_work(text, text, text) to authenticated;

create or replace function public.review_task_submission(
  p_id uuid, p_decision text, p_note text default '', p_points integer default null)
returns public.task_submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.task_submissions;
  t public.club_tasks;
  pts integer := 0;
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  if p_decision not in ('approved', 'changes_requested', 'rejected') then raise exception 'invalid_decision'; end if;
  select * into s from public.task_submissions where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  select * into t from public.club_tasks where id = s.task_id for update;
  if not public.can_manage_dept(t.department) then raise exception 'forbidden'; end if;
  -- Trưởng ban không tự duyệt bài của chính mình (Admin thì được).
  if s.user_id = auth.uid() and not public.is_club_admin() then raise exception 'self_review'; end if;
  if s.status <> 'submitted' then raise exception 'already_reviewed'; end if;

  if p_decision = 'approved' then
    pts := least(greatest(coalesce(p_points, t.points, 0), 0), 50);
    if pts > 0 and s.user_id is not null then
      insert into public.contribution_points (user_id, day, kind, points, ref, note, created_by)
      values (s.user_id, public._vn_today(), 'task', pts, 'task:' || s.id::text, left(t.title, 120), auth.uid())
      on conflict (ref) where kind in ('task', 'activity') do nothing;
    end if;
    update public.club_tasks set status = 'done' where id = t.id;
  else
    update public.club_tasks set status = 'in_progress' where id = t.id and status <> 'done';
  end if;

  update public.task_submissions
     set status = p_decision, review_note = left(coalesce(p_note, ''), 1000),
         reviewer_id = auth.uid(), reviewer_name = public._my_display_name(),
         reviewed_at = now(), points_awarded = pts
   where id = p_id returning * into s;
  return s;
end;
$$;
revoke all on function public.review_task_submission(uuid, text, text, integer) from public, anon;
grant execute on function public.review_task_submission(uuid, text, text, integer) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Bảng tin Nội bộ có bảng riêng
-- ---------------------------------------------------------------------
create table if not exists public.club_announcements (
  id            text primary key check (char_length(id) between 1 and 80),
  title         text not null default '' check (char_length(title) <= 200),
  content       text not null default '' check (char_length(content) <= 5000),
  department    text not null default 'ALL' check (char_length(department) <= 40),
  pinned        boolean not null default false,
  bg_theme      text not null default 'none' check (char_length(bg_theme) <= 40),
  image_url     text not null default '' check (char_length(image_url) <= 500),
  feeling       text not null default '' check (char_length(feeling) <= 80),
  place         text not null default '' check (char_length(place) <= 120),
  tagged_people text not null default '' check (char_length(tagged_people) <= 300),
  milestone     text not null default '' check (char_length(milestone) <= 200),
  author_name   text not null default '' check (char_length(author_name) <= 120),
  author_role   text not null default '' check (char_length(author_role) <= 120),
  author_email  text not null default '' check (char_length(author_email) <= 200),
  author_id     uuid,
  likes         jsonb not null default '[]'::jsonb
                check (jsonb_typeof(likes) = 'array' and pg_column_size(likes) <= 20000),
  legacy_comments jsonb not null default '[]'::jsonb
                check (jsonb_typeof(legacy_comments) = 'array' and pg_column_size(legacy_comments) <= 60000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists club_announcements_created_idx on public.club_announcements (created_at desc);

alter table public.club_announcements enable row level security;
revoke all on public.club_announcements from anon, authenticated;
grant select, insert, update, delete on public.club_announcements to authenticated;

drop policy if exists club_ann_read on public.club_announcements;
drop policy if exists club_ann_insert on public.club_announcements;
drop policy if exists club_ann_update on public.club_announcements;
drop policy if exists club_ann_delete on public.club_announcements;
create policy club_ann_read on public.club_announcements
  for select to authenticated using (public.is_club_member() and public.in_my_dept(department));
create policy club_ann_insert on public.club_announcements
  for insert to authenticated
  with check (public.is_club_member() and public.in_my_dept(department) and author_id = auth.uid());
create policy club_ann_update on public.club_announcements
  for update to authenticated
  using (author_id = auth.uid() or public.can_manage_dept(department))
  with check (author_id = auth.uid() or public.can_manage_dept(department));
create policy club_ann_delete on public.club_announcements
  for delete to authenticated
  using (author_id = auth.uid() or public.can_manage_dept(department));

-- Chỉ quản lý được ghim; tác giả và người thả tim không sửa được dữ liệu của người khác.
create or replace function public.club_ann_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    -- Dữ liệu chuyển từ bản cũ (chạy bằng quyền hệ thống, không có người đăng nhập) được giữ nguyên.
    if auth.uid() is not null then
      new.author_id := auth.uid();
      new.likes := '[]'::jsonb;
      if new.pinned and not public.can_manage_dept(new.department) then new.pinned := false; end if;
    end if;
  else
    new.author_id := old.author_id;
    new.created_at := old.created_at;
    -- Chỉ hàm toggle_announcement_like được đổi danh sách tim.
    if coalesce(current_setting('app.ann_like', true), '') <> '1' then new.likes := old.likes; end if;
    if new.pinned is distinct from old.pinned and not public.can_manage_dept(new.department) then
      new.pinned := old.pinned;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.club_ann_guard() from public, anon, authenticated;
drop trigger if exists club_ann_guard on public.club_announcements;
create trigger club_ann_guard before insert or update on public.club_announcements
  for each row execute function public.club_ann_guard();

create or replace function public.toggle_announcement_like(p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  a public.club_announcements;
  me text := public.current_email();
  nxt jsonb;
begin
  if auth.uid() is null or not public.is_club_member() or me = '' then raise exception 'forbidden'; end if;
  select * into a from public.club_announcements where id = p_id for update;
  if not found or not public.in_my_dept(a.department) then raise exception 'not_found'; end if;
  if a.likes ? me then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into nxt from jsonb_array_elements_text(a.likes) as x where x <> me;
  else
    nxt := a.likes || to_jsonb(me);
  end if;
  perform set_config('app.ann_like', '1', true);
  update public.club_announcements set likes = nxt where id = p_id;
  perform set_config('app.ann_like', '', true);
  return nxt;
end;
$$;
revoke all on function public.toggle_announcement_like(text) from public, anon;
grant execute on function public.toggle_announcement_like(text) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Đề xuất chờ duyệt (Trưởng/Phó ban và thành viên gửi, Ban Điều hành duyệt)
-- ---------------------------------------------------------------------
create table if not exists public.proposals (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in (
                  'campaign', 'campaign_delete', 'campaign_photo',
                  'schedule', 'schedule_delete', 'hub', 'hub_delete', 'member', 'member_delete')),
  target_id     text not null default '' check (char_length(target_id) <= 120),
  summary       text not null check (char_length(btrim(summary)) between 1 and 300),
  payload       jsonb not null default '{}'::jsonb check (pg_column_size(payload) <= 100000),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  author_id     uuid not null references auth.users(id) on delete cascade,
  author_name   text not null default '',
  author_dept   text not null default '',
  review_note   text not null default '' check (char_length(review_note) <= 500),
  reviewer_id   uuid,
  reviewer_name text not null default '',
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists proposals_status_idx on public.proposals (status, created_at desc);
create index if not exists proposals_author_idx on public.proposals (author_id, created_at desc);

alter table public.proposals enable row level security;
revoke all on public.proposals from anon, authenticated;
grant select, delete on public.proposals to authenticated;
drop policy if exists proposals_read on public.proposals;
drop policy if exists proposals_delete on public.proposals;
create policy proposals_read on public.proposals
  for select to authenticated using (author_id = auth.uid() or public.is_club_admin());
create policy proposals_delete on public.proposals
  for delete to authenticated using (public.is_club_admin() or (author_id = auth.uid() and status = 'pending'));

create or replace function public.submit_proposal(p_kind text, p_target text, p_summary text, p_payload jsonb)
returns public.proposals
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.proposals;
  lead boolean := public.is_club_lead() or public.is_club_admin();
  recent int;
begin
  if auth.uid() is null or not public.is_club_member() then raise exception 'forbidden'; end if;
  -- Thành viên thường chỉ đề xuất hoạt động mới và ảnh kỷ niệm. Trưởng/Phó ban đề xuất được mọi loại.
  if not lead and p_kind not in ('schedule', 'campaign_photo') then raise exception 'forbidden'; end if;
  if not lead and p_kind = 'schedule' and coalesce(p_target, '') <> '' and left(p_target, 4) <> 'new-' then
    raise exception 'forbidden';
  end if;
  select count(*) into recent from public.proposals where author_id = auth.uid() and created_at > now() - interval '1 day';
  if recent >= 60 then raise exception 'too_many'; end if;
  -- Cùng người, cùng loại, cùng đối tượng đang chờ thì ghi đè bản cũ.
  delete from public.proposals
   where author_id = auth.uid() and kind = p_kind and target_id = coalesce(p_target, '') and status = 'pending';
  insert into public.proposals (kind, target_id, summary, payload, author_id, author_name, author_dept)
  values (p_kind, left(coalesce(p_target, ''), 120), left(btrim(coalesce(p_summary, '')), 300),
          coalesce(p_payload, '{}'::jsonb), auth.uid(), public._my_display_name(), public.my_department())
  returning * into r;
  return r;
end;
$$;
revoke all on function public.submit_proposal(text, text, text, jsonb) from public, anon;
grant execute on function public.submit_proposal(text, text, text, jsonb) to authenticated;

create or replace function public.review_proposal(p_id uuid, p_decision text, p_note text default '')
returns public.proposals
language plpgsql
security definer
set search_path = public
as $$
declare r public.proposals;
begin
  if not public.is_club_admin() then raise exception 'forbidden'; end if;
  if p_decision not in ('approved', 'rejected') then raise exception 'invalid_decision'; end if;
  update public.proposals
     set status = p_decision, review_note = left(coalesce(p_note, ''), 500),
         reviewer_id = auth.uid(), reviewer_name = public._my_display_name(), reviewed_at = now()
   where id = p_id and status = 'pending'
   returning * into r;
  if not found then raise exception 'not_pending'; end if;
  return r;
end;
$$;
revoke all on function public.review_proposal(uuid, text, text) from public, anon;
grant execute on function public.review_proposal(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 6. "Tin từ CLB": thành viên gửi bài (chờ duyệt), Admin duyệt bằng cách đổi status = 'published'
--    (bật hướng B đã ghi trong dot-5.sql)
-- ---------------------------------------------------------------------
grant insert, delete on public.social_posts to authenticated;
drop policy if exists social_posts_member_submit on public.social_posts;
drop policy if exists social_posts_member_read_own on public.social_posts;
drop policy if exists social_posts_member_delete_own on public.social_posts;
create policy social_posts_member_submit on public.social_posts
  for insert to authenticated
  with check (public.is_club_member() and platform = 'native' and status = 'pending' and author_id = auth.uid());
create policy social_posts_member_read_own on public.social_posts
  for select to authenticated using (author_id = auth.uid());
create policy social_posts_member_delete_own on public.social_posts
  for delete to authenticated using (author_id = auth.uid() and status = 'pending');

-- ---------------------------------------------------------------------
-- 7. Nối thẻ thành viên (org_members) với tài khoản đăng nhập bằng email
--    Email KHÔNG công khai: cột mới không nằm trong danh sách grant select của trình duyệt.
-- ---------------------------------------------------------------------
alter table public.org_members add column if not exists email text;
create index if not exists org_members_email_idx on public.org_members (lower(btrim(email)));

-- Admin xem email đã nhập cho từng thẻ (để hiện trong hộp Sửa thành viên).
create or replace function public.admin_org_member_emails()
returns table (id text, email text)
language sql
stable
security definer
set search_path = public
as $$
  select m.id::text, m.email::text from public.org_members m
   where public.is_club_admin() and m.email is not null and btrim(m.email) <> ''
$$;
revoke all on function public.admin_org_member_emails() from public, anon;
grant execute on function public.admin_org_member_emails() to authenticated;

-- Trang Nhân sự hỏi: thẻ nào đã nối với tài khoản nào (chỉ trả tên người dùng + ảnh, không trả email).
create or replace function public.org_members_linked()
returns table (member_id text, username text, avatar_url text)
language sql
stable
security definer
set search_path = public, auth
as $$
  select m.id::text, p.username::text, p.avatar_url::text
    from public.org_members m
    join auth.users u on lower(u.email) = lower(btrim(m.email))
    join public.profiles p on p.user_id = u.id
   where m.email is not null and btrim(m.email) <> ''
     and (m.is_public is distinct from false or public.is_club_member())
$$;
revoke all on function public.org_members_linked() from public;
grant execute on function public.org_members_linked() to anon, authenticated;

-- Thành viên tự sửa thẻ giới thiệu của mình (chỉ bio, thành tích, link Facebook / TikTok).
create or replace function public.my_member_card()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('id', m.id::text, 'full_name', m.full_name, 'department', m.department,
                            'bio', coalesce(m.bio, ''), 'achievements', coalesce(m.achievements, ''),
                            'facebook_url', coalesce(m.facebook_url, ''), 'tiktok_url', coalesce(m.tiktok_url, ''))
    from public.org_members m
   where public.is_club_member() and public.current_email() <> ''
     and lower(btrim(coalesce(m.email, ''))) = public.current_email()
   limit 1
$$;
revoke all on function public.my_member_card() from public, anon;
grant execute on function public.my_member_card() to authenticated;

create or replace function public.update_my_member_card(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bio text := left(btrim(coalesce(p ->> 'bio', '')), 600);
  v_ach text := left(btrim(coalesce(p ->> 'achievements', '')), 800);
  v_fb  text := btrim(coalesce(p ->> 'facebook_url', ''));
  v_tt  text := btrim(coalesce(p ->> 'tiktok_url', ''));
  v_id  text;
begin
  if auth.uid() is null or not public.is_club_member() or public.current_email() = '' then
    raise exception 'forbidden';
  end if;
  if v_fb <> '' and v_fb !~* '^https://([a-z0-9-]+\.)?(facebook\.com|fb\.com|fb\.me)/' then raise exception 'invalid_link'; end if;
  if v_tt <> '' and v_tt !~* '^https://([a-z0-9-]+\.)?tiktok\.com/' then raise exception 'invalid_link'; end if;
  if char_length(v_fb) > 300 or char_length(v_tt) > 300 then raise exception 'invalid_link'; end if;
  select m.id::text into v_id from public.org_members m
   where lower(btrim(coalesce(m.email, ''))) = public.current_email() limit 1;
  if v_id is null then raise exception 'no_member_card'; end if;
  update public.org_members
     set bio = v_bio, achievements = v_ach, facebook_url = v_fb, tiktok_url = v_tt
   where id::text = v_id;
  return public.my_member_card();
end;
$$;
revoke all on function public.update_my_member_card(jsonb) from public, anon;
grant execute on function public.update_my_member_card(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 8. Huy hiệu "Thành viên CLB • Ban X" bên cạnh tên người bình luận
-- ---------------------------------------------------------------------
create or replace function public.member_badges(p_user_ids uuid[])
returns table (user_id uuid, department text, role text, is_admin boolean)
language sql
stable
security definer
set search_path = public, auth
as $$
  with ids as (select distinct x as id from unnest(p_user_ids[1:100]) as x),
       cfg as (select * from public.club_access_config where id = 'default')
  select u.id,
         upper(btrim(coalesce(m.item ->> 'department', ''))),
         btrim(coalesce(m.item ->> 'role', '')),
         exists (
           select 1 from cfg c,
                lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) a(email)
            where lower(a.email) = lower(u.email))
    from ids
    join auth.users u on u.id = ids.id
    left join lateral (
      select mm.item
        from cfg c,
             lateral jsonb_array_elements(coalesce(to_jsonb(c.member_access_list), '[]'::jsonb)) mm(item)
       where lower(coalesce(mm.item ->> 'email', '')) = lower(u.email)
       limit 1
    ) m on true
   where m.item is not null
      or exists (
           select 1 from cfg c,
                lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) a(email)
            where lower(a.email) = lower(u.email))
$$;
revoke all on function public.member_badges(uuid[]) from public;
grant execute on function public.member_badges(uuid[]) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 9. Đăng ký hỗ trợ chiến dịch / workshop và lịch sử hoạt động thiện nguyện
-- ---------------------------------------------------------------------
create table if not exists public.campaign_signups (
  id             uuid primary key default gen_random_uuid(),
  campaign_id    text not null check (char_length(campaign_id) between 1 and 80),
  campaign_title text not null default '' check (char_length(campaign_title) <= 200),
  user_id        uuid not null references auth.users(id) on delete cascade,
  display_name   text not null default '',
  note           text not null default '' check (char_length(note) <= 300),
  status         text not null default 'registered'
                 check (status in ('registered', 'confirmed', 'declined', 'cancelled')),
  points_awarded integer not null default 0,
  confirmed_by   uuid,
  confirmed_at   timestamptz,
  created_at     timestamptz not null default now(),
  unique (campaign_id, user_id)
);
create index if not exists campaign_signups_campaign_idx on public.campaign_signups (campaign_id, status);

alter table public.campaign_signups enable row level security;
revoke all on public.campaign_signups from anon, authenticated;
grant select on public.campaign_signups to authenticated;
drop policy if exists campaign_signups_read on public.campaign_signups;
create policy campaign_signups_read on public.campaign_signups
  for select to authenticated using (user_id = auth.uid() or public.is_club_admin());

create or replace function public.signup_campaign(p_campaign_id text, p_title text default '', p_note text default '')
returns public.campaign_signups
language plpgsql
security definer
set search_path = public
as $$
declare r public.campaign_signups; recent int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if char_length(btrim(coalesce(p_campaign_id, ''))) not between 1 and 80 then raise exception 'invalid_campaign'; end if;
  select count(*) into recent from public.campaign_signups where user_id = auth.uid() and created_at > now() - interval '1 day';
  if recent >= 20 then raise exception 'too_many'; end if;
  insert into public.campaign_signups (campaign_id, campaign_title, user_id, display_name, note)
  values (btrim(p_campaign_id), left(coalesce(p_title, ''), 200), auth.uid(), public._my_display_name(), left(coalesce(p_note, ''), 300))
  on conflict (campaign_id, user_id) do update
     set status = case when public.campaign_signups.status in ('cancelled', 'declined') then 'registered'
                       else public.campaign_signups.status end,
         note = excluded.note,
         campaign_title = excluded.campaign_title
  returning * into r;
  return r;
end;
$$;
revoke all on function public.signup_campaign(text, text, text) from public, anon;
grant execute on function public.signup_campaign(text, text, text) to authenticated;

create or replace function public.cancel_signup(p_campaign_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.campaign_signups set status = 'cancelled'
   where campaign_id = p_campaign_id and user_id = auth.uid() and status = 'registered';
end;
$$;
revoke all on function public.cancel_signup(text) from public, anon;
grant execute on function public.cancel_signup(text) to authenticated;

create or replace function public.campaign_signup_count(p_campaign_id text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.campaign_signups
   where campaign_id = p_campaign_id and status in ('registered', 'confirmed')
$$;
revoke all on function public.campaign_signup_count(text) from public;
grant execute on function public.campaign_signup_count(text) to anon, authenticated;

create or replace function public.admin_confirm_signup(p_id uuid, p_status text, p_points integer default 0)
returns public.campaign_signups
language plpgsql
security definer
set search_path = public
as $$
declare r public.campaign_signups; pts integer := least(greatest(coalesce(p_points, 0), 0), 20);
begin
  if not public.is_club_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('confirmed', 'declined', 'registered') then raise exception 'invalid_status'; end if;
  select * into r from public.campaign_signups where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if p_status = 'confirmed' and pts > 0 and r.points_awarded = 0 then
    insert into public.contribution_points (user_id, day, kind, points, ref, note, created_by)
    values (r.user_id, public._vn_today(), 'activity', pts, 'signup:' || r.id::text, left(r.campaign_title, 120), auth.uid())
    on conflict (ref) where kind in ('task', 'activity') do nothing;
  else
    pts := r.points_awarded;
  end if;
  update public.campaign_signups
     set status = p_status, confirmed_by = auth.uid(), confirmed_at = now(),
         points_awarded = case when p_status = 'confirmed' then greatest(points_awarded, pts) else points_awarded end
   where id = p_id returning * into r;
  return r;
end;
$$;
revoke all on function public.admin_confirm_signup(uuid, text, integer) from public, anon;
grant execute on function public.admin_confirm_signup(uuid, text, integer) to authenticated;

-- Lịch sử hoạt động đã được xác nhận của chính mình.
create or replace function public.my_volunteer_history()
returns table (campaign_id text, campaign_title text, confirmed_at timestamptz, points_awarded integer)
language sql
stable
security definer
set search_path = public
as $$
  select s.campaign_id, s.campaign_title, s.confirmed_at, s.points_awarded
    from public.campaign_signups s
   where s.user_id = auth.uid() and s.status = 'confirmed'
   order by s.confirmed_at desc nulls last
   limit 100
$$;
revoke all on function public.my_volunteer_history() from public, anon;
grant execute on function public.my_volunteer_history() to authenticated;

-- ---------------------------------------------------------------------
-- 10. Chuyển dữ liệu Nội bộ cũ (club_internal_data) sang bảng mới. Bản cũ được GIỮ NGUYÊN.
-- ---------------------------------------------------------------------
do $$
declare
  blob record;
  t jsonb;
  a jsonb;
  due date;
  created timestamptz;
  new_id text;
begin
  if to_regclass('public.club_internal_data') is null then
    raise notice 'Không có bảng club_internal_data, bỏ qua bước chuyển dữ liệu.';
    return;
  end if;
  select * into blob from public.club_internal_data where id = 'default';
  if not found then return; end if;

  for t in select * from jsonb_array_elements(case when jsonb_typeof(to_jsonb(blob.internal_tasks)) = 'array'
                                                  then to_jsonb(blob.internal_tasks) else '[]'::jsonb end)
  loop
    continue when btrim(coalesce(t ->> 'id', '')) = '' or btrim(coalesce(t ->> 'title', '')) = '';
    due := public._try_date(t ->> 'dueDate');
    insert into public.club_tasks (id, title, description, department, assignee_name, assignee_email,
                                   priority, status, due_date, doc_url, task_blocks, created_by)
    values (left(t ->> 'id', 80), left(t ->> 'title', 200), left(coalesce(t ->> 'description', ''), 4000),
            left(coalesce(nullif(t ->> 'department', ''), 'ALL'), 40),
            left(coalesce(t ->> 'assigneeName', ''), 200), left(coalesce(t ->> 'assigneeEmail', ''), 200),
            case when t ->> 'priority' in ('urgent', 'high', 'normal') then t ->> 'priority' else 'normal' end,
            case when t ->> 'status' in ('todo', 'in_progress', 'review', 'done') then t ->> 'status' else 'todo' end,
            due, left(coalesce(t ->> 'docUrl', ''), 500),
            case when jsonb_typeof(t -> 'taskBlocks') = 'array' and pg_column_size(t -> 'taskBlocks') <= 60000
                 then t -> 'taskBlocks' else '[]'::jsonb end,
            left(coalesce(t ->> 'createdBy', ''), 120))
    on conflict (id) do nothing;
    if coalesce(btrim(t ->> 'submissionUrl'), '') ~* '^https?://[^\s]+$'
       and not exists (select 1 from public.task_submissions where task_id = left(t ->> 'id', 80)) then
      insert into public.task_submissions (task_id, author_name, url, note, status)
      select left(t ->> 'id', 80), left(coalesce(t ->> 'submittedBy', ''), 80), left(btrim(t ->> 'submissionUrl'), 500),
             left(coalesce(t ->> 'submissionNote', ''), 1000),
             case when t ->> 'status' = 'done' then 'approved' else 'submitted' end
       where exists (select 1 from public.club_tasks where id = left(t ->> 'id', 80));
    end if;
  end loop;

  for a in select * from jsonb_array_elements(case when jsonb_typeof(to_jsonb(blob.internal_announcements)) = 'array'
                                                  then to_jsonb(blob.internal_announcements) else '[]'::jsonb end)
  loop
    continue when btrim(coalesce(a ->> 'id', '')) = '';
    created := coalesce(public._try_date(a ->> 'createdAt')::timestamptz, now());
    insert into public.club_announcements (id, title, content, department, pinned, bg_theme, image_url, feeling, place,
                                           tagged_people, milestone, author_name, author_role, author_email,
                                           likes, legacy_comments, created_at)
    values (left(a ->> 'id', 80), left(coalesce(a ->> 'title', ''), 200), left(coalesce(a ->> 'content', ''), 5000),
            left(coalesce(nullif(a ->> 'department', ''), 'ALL'), 40),
            coalesce((a ->> 'pinned')::boolean, false), left(coalesce(a ->> 'bgTheme', 'none'), 40),
            left(coalesce(a ->> 'imageUrl', ''), 500), left(coalesce(a ->> 'feeling', ''), 80),
            left(coalesce(a ->> 'location', ''), 120), left(coalesce(a ->> 'taggedPeople', ''), 300),
            left(coalesce(a ->> 'milestone', ''), 200),
            left(coalesce(a ->> 'author', ''), 120), left(coalesce(a ->> 'authorRole', ''), 120),
            left(lower(coalesce(a ->> 'authorEmail', '')), 200),
            case when jsonb_typeof(a -> 'likes') = 'array' and pg_column_size(a -> 'likes') <= 20000
                 then a -> 'likes' else '[]'::jsonb end,
            case when jsonb_typeof(a -> 'comments') = 'array' and pg_column_size(a -> 'comments') <= 60000
                 then a -> 'comments' else '[]'::jsonb end,
            created)
    on conflict (id) do nothing;
  end loop;
exception when others then
  -- Dữ liệu cũ có dạng lạ: không làm hỏng cả file. Báo để bạn xem lại.
  raise notice 'Chưa chuyển hết dữ liệu Nội bộ cũ: %', sqlerrm;
end;
$$;

commit;

-- ---------------------------------------------------------------------
-- KIỂM TRA NHANH (chạy riêng sau khi xong)
--   select count(*) from public.club_tasks;           -- số task đã chuyển
--   select count(*) from public.club_announcements;   -- số bài bảng tin đã chuyển
--   select proname from pg_proc where proname in ('submit_task_work','review_task_submission','submit_proposal',
--     'review_proposal','org_members_linked','member_badges','signup_campaign') order by 1;   -- đủ 7 hàm
-- ---------------------------------------------------------------------
