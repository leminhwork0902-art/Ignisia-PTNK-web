-- =====================================================================
-- IGNISIA PTNK - ĐỢT 7: Nhật ký làm việc của task (audit log) cho khung "Làm task / Nộp task"
--
-- CÁCH CHẠY: Supabase > SQL Editor > dán toàn bộ > Run. Chạy lại nhiều lần không sao (idempotent).
-- ĐIỀU KIỆN: đã chạy dot-6.sql (cần bảng club_tasks, task_submissions và các hàm phân quyền của đợt 6).
-- KHÔNG ĐỤNG: is_club_admin(), is_club_member() và mọi bảng cũ. Chỉ THÊM 1 bảng + vài hàm + 2 trigger.
-- FILE KHÔNG CHỨA BÍ MẬT. Hoàn tác: supabase/dot-7-rollback.sql.
--
-- AI GHI / AI XEM
--   - Trình duyệt chỉ ghi được 5 loại sự kiện thao tác (mở, bấm thoát, ở lại, xác nhận thoát, đóng tab đột ngột)
--     qua hàm log_task_event(); giờ và thời lượng do MÁY CHỦ tính, không tin giờ của trình duyệt.
--   - Các sự kiện nộp bài / duyệt / yêu cầu sửa / đổi link tài liệu do TRIGGER ghi, trình duyệt không giả được.
--   - Không ai (kể cả Admin) sửa hoặc xóa được từng dòng nhật ký từ website: bảng chỉ cho SELECT.
--   - Thành viên chỉ thấy nhật ký CỦA MÌNH. Trưởng/Phó ban đó, Ban điều hành và Web Developer
--     (can_manage_dept) thấy toàn bộ nhật ký của task.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Bảng nhật ký
-- ---------------------------------------------------------------------
create table if not exists public.task_audit_log (
  id               uuid primary key default gen_random_uuid(),
  task_id          text not null references public.club_tasks(id) on delete cascade,
  user_id          uuid,
  user_name        text not null default '' check (char_length(user_name) <= 120),
  event            text not null
                   check (event in ('open', 'exit_request', 'exit_cancel', 'exit_confirm', 'session_end',
                                    'submit', 'approved', 'changes_requested', 'rejected', 'doc_change')),
  session_id       text not null default '' check (char_length(session_id) <= 60),
  doc_label        text not null default '' check (char_length(doc_label) <= 160),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 0 and 86400),
  finished         boolean,
  note             text not null default '' check (char_length(note) <= 300),
  created_at       timestamptz not null default now()
);
create index if not exists task_audit_log_task_idx on public.task_audit_log (task_id, created_at desc);
create index if not exists task_audit_log_user_idx on public.task_audit_log (user_id, created_at desc);
create index if not exists task_audit_log_session_idx on public.task_audit_log (session_id) where session_id <> '';

alter table public.task_audit_log enable row level security;
revoke all on public.task_audit_log from anon, authenticated;
grant select on public.task_audit_log to authenticated;

drop policy if exists task_audit_log_read on public.task_audit_log;
create policy task_audit_log_read on public.task_audit_log
  for select to authenticated
  using (
    public.is_club_member()
    and (
      user_id = auth.uid()
      or exists (
        select 1 from public.club_tasks t
         where t.id = task_audit_log.task_id and public.can_manage_dept(t.department)
      )
    )
  );

-- ---------------------------------------------------------------------
-- 2. Hàm ghi sự kiện thao tác từ trình duyệt
-- ---------------------------------------------------------------------
create or replace function public.log_task_event(
  p_task_id  text,
  p_event    text,
  p_session  text default '',
  p_doc      text default '',
  p_seconds  integer default null,
  p_finished boolean default null,
  p_note     text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.club_tasks;
  mine boolean;
  v_session text := left(btrim(coalesce(p_session, '')), 60);
  v_opened timestamptz;
  v_seconds integer := p_seconds;
  recent integer;
begin
  if auth.uid() is null or not public.is_club_member() then raise exception 'forbidden'; end if;
  if p_event not in ('open', 'exit_request', 'exit_cancel', 'exit_confirm', 'session_end') then
    raise exception 'invalid_event';
  end if;
  select * into t from public.club_tasks where id = p_task_id;
  if not found then raise exception 'not_found'; end if;
  mine := (t.assignee_email <> '' and lower(t.assignee_email) = public.current_email())
          or public.my_department() = upper(btrim(t.department));
  if not (mine or public.can_manage_dept(t.department)) then raise exception 'forbidden'; end if;

  select count(*) into recent from public.task_audit_log
   where user_id = auth.uid() and created_at > now() - interval '1 hour';
  if recent >= 400 then raise exception 'too_many'; end if;

  if p_event in ('exit_confirm', 'session_end') then
    -- Một phiên chỉ kết thúc một lần (tránh ghi trùng khi vừa xác nhận thoát vừa đóng tab).
    if v_session <> '' and exists (
      select 1 from public.task_audit_log
       where user_id = auth.uid() and session_id = v_session and event in ('exit_confirm', 'session_end')
    ) then
      return;
    end if;
    -- Thời lượng tính từ giờ máy chủ ghi lúc mở; chỉ dùng số trình duyệt gửi khi không tìm thấy lúc mở.
    select min(created_at) into v_opened from public.task_audit_log
     where user_id = auth.uid() and session_id = v_session and event = 'open' and v_session <> '';
    if v_opened is not null then
      v_seconds := floor(extract(epoch from (now() - v_opened)))::integer;
    end if;
    if v_seconds is not null then v_seconds := least(greatest(v_seconds, 0), 86400); end if;
  else
    v_seconds := null;
  end if;

  insert into public.task_audit_log (task_id, user_id, user_name, event, session_id, doc_label,
                                     duration_seconds, finished, note)
  values (p_task_id, auth.uid(), public._my_display_name(), p_event, v_session,
          left(btrim(coalesce(p_doc, '')), 160), v_seconds,
          case when p_event = 'exit_confirm' then p_finished else null end,
          case when p_event = 'exit_confirm' then left(btrim(coalesce(p_note, '')), 300) else '' end);
end;
$$;
revoke all on function public.log_task_event(text, text, text, text, integer, boolean, text) from public, anon;
grant execute on function public.log_task_event(text, text, text, text, integer, boolean, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Trigger tự ghi: nộp bài, duyệt / yêu cầu sửa / không đạt
-- ---------------------------------------------------------------------
create or replace function public.task_audit_on_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.task_audit_log (task_id, user_id, user_name, event, doc_label, note)
    values (new.task_id, new.user_id, left(coalesce(new.author_name, ''), 120), 'submit',
            left(new.url, 160), left(coalesce(new.note, ''), 300));
  elsif tg_op = 'UPDATE'
        and old.status = 'submitted'
        and new.status in ('approved', 'changes_requested', 'rejected')
        and new.reviewer_id is not null then
    -- Bài bị thay bằng bài nộp mới (không có người duyệt) thì không ghi là "không đạt".
    insert into public.task_audit_log (task_id, user_id, user_name, event, doc_label, note)
    values (new.task_id, new.reviewer_id, left(coalesce(new.reviewer_name, ''), 120), new.status,
            left(new.url, 160), left(coalesce(new.review_note, ''), 300));
  end if;
  return null;
end;
$$;
revoke all on function public.task_audit_on_submission() from public, anon, authenticated;
drop trigger if exists task_audit_on_submission on public.task_submissions;
create trigger task_audit_on_submission after insert or update of status on public.task_submissions
  for each row execute function public.task_audit_on_submission();

-- ---------------------------------------------------------------------
-- 4. Trigger tự ghi: đổi link tài liệu của task (Tài liệu chính + các khối "link" trong task_blocks)
-- ---------------------------------------------------------------------
create or replace function public._task_doc_links(p_doc_url text, p_blocks jsonb)
returns text[]
language sql
immutable
as $$
  select coalesce(array_agg(distinct u) filter (where u <> ''), '{}'::text[])
    from (
      select btrim(coalesce(p_doc_url, '')) as u
      union all
      select btrim(coalesce(b ->> 'url', ''))
        from jsonb_array_elements(case when jsonb_typeof(p_blocks) = 'array' then p_blocks else '[]'::jsonb end) as b
       where b ->> 'type' = 'link'
    ) s
$$;
revoke all on function public._task_doc_links(text, jsonb) from public, anon, authenticated;

create or replace function public.task_audit_on_docs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  before_set text[] := public._task_doc_links(old.doc_url, old.task_blocks);
  after_set  text[] := public._task_doc_links(new.doc_url, new.task_blocks);
  added      text[];
  removed    integer;
begin
  select coalesce(array_agg(x), '{}'::text[]) into added from unnest(after_set) x where not (x = any (before_set));
  select count(*) into removed from unnest(before_set) x where not (x = any (after_set));
  if coalesce(array_length(added, 1), 0) = 0 and removed = 0 then return null; end if;
  insert into public.task_audit_log (task_id, user_id, user_name, event, doc_label, note)
  values (new.id, auth.uid(),
          case when auth.uid() is null then '' else public._my_display_name() end,
          'doc_change', left(coalesce(added[1], ''), 160),
          'add=' || coalesce(array_length(added, 1), 0) || ';remove=' || removed);
  return null;
end;
$$;
revoke all on function public.task_audit_on_docs() from public, anon, authenticated;
drop trigger if exists task_audit_on_docs on public.club_tasks;
create trigger task_audit_on_docs after update of doc_url, task_blocks on public.club_tasks
  for each row execute function public.task_audit_on_docs();

commit;

-- KIỂM TRA SAU KHI CHẠY (không bắt buộc): phải thấy 1 bảng, 1 hàm log_task_event và 2 trigger.
-- select count(*) from public.task_audit_log;
-- select tgname from pg_trigger where tgname in ('task_audit_on_submission', 'task_audit_on_docs');
