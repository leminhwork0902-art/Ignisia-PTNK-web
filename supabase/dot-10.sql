-- =====================================================================
-- IGNISIA PTNK - ĐỢT 10: web động hoàn toàn, quyền theo Ban, Bé Lửa 2 tầng, thông báo, hành trình, tổ chức tin tưởng
--
-- CÁCH CHẠY (làm đúng thứ tự):
--   1. Supabase > Database > Backups: tạo bản sao lưu (hoặc xuất các bảng quan trọng) TRƯỚC khi chạy.
--   2. SQL Editor > dán toàn bộ file này > Run. Chạy lại nhiều lần không sao (idempotent).
--   3. (Tùy chọn) chạy tiếp supabase/dot-10-seed.sql để nạp sẵn FAQ, ghi chú Bé Lửa, hành trình, logo CLB.
--   4. Nếu SAU ĐÓ bạn chạy lại dot-2-aal2.sql thì hãy chạy lại file này một lần nữa (nó tự nhận ra có bật TOTP hay không).
--
-- KHÔNG ĐỤNG: dữ liệu và cột cũ. Chỉ THÊM bảng, cột, hàm; riêng is_club_admin() được viết lại (xem mục 1).
-- WEB KHÔNG SẬP nếu chưa chạy file này: mọi chỗ đọc bảng mới đều có dự phòng bằng nội dung trong mã nguồn.
-- FILE KHÔNG CHỨA BÍ MẬT. Hoàn tác: supabase/dot-10-rollback.sql.
--
-- AI LÀM ĐƯỢC GÌ (sau file này)
--   Khách ............ đọc nội dung đã xuất bản, FAQ công khai, logo, hành trình; thả phản hồi 👍👎 cho Bé Lửa.
--   Thành viên CLB ... như khách + đọc FAQ / ghi chú Bé Lửa dành riêng cho thành viên.
--   Ban Điều hành & Ban Dev (theo ban chính HOẶC ban phụ trong org_members, khớp email đăng nhập) + email trong
--     club_access_config.admin_emails: sửa mọi nội dung. Trưởng/Phó ban của ban khác KHÔNG sửa trực tiếp (vẫn gửi đề xuất).
--   Ban Dev (WEB DEVELOPER) ... thêm: xem nhật ký lỗi trình duyệt (client_errors).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Sao lưu định nghĩa hàm sắp được viết lại (để hoàn tác chính xác)
-- ---------------------------------------------------------------------
create table if not exists public._dot10_backup (
  name     text primary key,
  def      text not null,
  saved_at timestamptz not null default now()
);
alter table public._dot10_backup enable row level security;
revoke all on public._dot10_backup from anon, authenticated;

insert into public._dot10_backup (name, def)
select 'is_club_admin', pg_get_functiondef('public.is_club_admin()'::regprocedure)
on conflict (name) do nothing;

-- ---------------------------------------------------------------------
-- 1. Quyền theo Ban
--    Ban phụ là cột MỚI; đọc công khai như cột department (ban không phải bí mật, đã hiện ở trang Giới thiệu).
--    Ghi org_members vẫn chỉ Quản trị viên (chính sách org_members_admin_write có sẵn), nên thành viên KHÔNG tự phong quyền được.
-- ---------------------------------------------------------------------
alter table public.org_members add column if not exists secondary_department text;
grant select (secondary_department) on public.org_members to anon, authenticated;

-- Email (đã đăng nhập) nằm trong danh sách email quản trị cũ.
create or replace function public.is_legacy_admin_email()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.club_access_config c,
         lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) as a(email)
    where c.id = 'default'
      and public.current_email() <> ''
      and lower(a.email) = public.current_email()
  )
$$;

-- Email khớp một thẻ nhân sự thuộc ban EXECUTIVE hoặc WEB DEVELOPER (ban chính hoặc ban phụ).
create or replace function public.is_org_editor_email()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_email() <> '' and exists (
    select 1 from public.org_members m
     where lower(btrim(coalesce(m.email, ''))) = public.current_email()
       and ( upper(btrim(coalesce(m.department, '')))           in ('EXECUTIVE', 'WEB DEVELOPER')
          or upper(btrim(coalesce(m.secondary_department, ''))) in ('EXECUTIVE', 'WEB DEVELOPER') )
  )
$$;

-- Như trên nhưng riêng Ban Dev.
create or replace function public.is_org_dev_email()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_email() <> '' and exists (
    select 1 from public.org_members m
     where lower(btrim(coalesce(m.email, ''))) = public.current_email()
       and ( upper(btrim(coalesce(m.department, '')))           = 'WEB DEVELOPER'
          or upper(btrim(coalesce(m.secondary_department, ''))) = 'WEB DEVELOPER' )
  )
$$;

-- Viết lại is_club_admin(): email quản trị cũ HOẶC thuộc Ban Điều hành / Ban Dev.
-- Nếu hàm hiện tại đang bắt TOTP (aal2, do dot-2-aal2.sql) thì giữ nguyên yêu cầu đó.
do $$
declare
  need_aal2 boolean;
  extra text;
begin
  need_aal2 := position('aal2' in pg_get_functiondef('public.is_club_admin()'::regprocedure)) > 0;
  extra := case when need_aal2 then $q$ and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'$q$ else '' end;
  execute format($f$
    create or replace function public.is_club_admin()
    returns boolean
    language sql
    stable
    security definer
    set search_path = public
    as $b$
      select (public.is_legacy_admin_email() or public.is_org_editor_email())%s
    $b$
  $f$, extra);
end $$;

-- Quyền riêng của Ban Dev (xem nhật ký lỗi).
create or replace function public.is_club_dev()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_club_admin() and (public.is_org_dev_email() or public.is_legacy_admin_email())
$$;

-- Giao diện hỏi: tôi được sửa nội dung không? (hiện nút ✏️). Khác is_club_admin() ở chỗ KHÔNG xét TOTP,
-- để người chưa nhập mã TOTP vẫn thấy nút và được báo rõ lý do khi lưu.
create or replace function public.my_edit_scope()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'org_editor',  public.is_org_editor_email(),
    'dev',         public.is_org_dev_email(),
    'legacy',      public.is_legacy_admin_email(),
    'admin_now',   public.is_club_admin(),
    'member',      public.is_club_member()
  )
$$;

revoke all on function public.is_legacy_admin_email() from public;
revoke all on function public.is_org_editor_email()   from public;
revoke all on function public.is_org_dev_email()      from public;
revoke all on function public.is_club_dev()           from public;
revoke all on function public.my_edit_scope()         from public;
grant execute on function public.is_legacy_admin_email() to anon, authenticated;
grant execute on function public.is_org_editor_email()   to anon, authenticated;
grant execute on function public.is_org_dev_email()      to anon, authenticated;
grant execute on function public.is_club_dev()           to anon, authenticated;
grant execute on function public.my_edit_scope()         to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Nhật ký thao tác (audit) và thùng rác 30 ngày
-- ---------------------------------------------------------------------
create table if not exists public.admin_audit (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  actor       uuid default auth.uid(),
  actor_email text default public.current_email(),
  tbl         text not null,
  op          text not null,
  key         text,
  old_row     jsonb,
  new_row     jsonb
);
create index if not exists admin_audit_at_idx on public.admin_audit (at desc);
alter table public.admin_audit enable row level security;
drop policy if exists admin_audit_read on public.admin_audit;
create policy admin_audit_read on public.admin_audit for select to authenticated using (public.is_club_admin());
revoke all on public.admin_audit from anon, authenticated;
grant select on public.admin_audit to authenticated;

-- Hàm ghi nhật ký dùng chung. Tham số 0 = tên cột khóa của bảng. Không bao giờ làm hỏng thao tác chính.
create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  k text;
  o jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  n jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
begin
  begin
    k := coalesce(n ->> tg_argv[0], o ->> tg_argv[0]);
    insert into public.admin_audit (tbl, op, key, old_row, new_row) values (tg_table_name, tg_op, k, o, n);
    delete from public.admin_audit where at < now() - interval '400 days' and id in (select id from public.admin_audit order by at limit 50);
  exception when others then
    null;
  end;
  return coalesce(new, old);
end;
$$;

create table if not exists public.deleted_items (
  id         uuid primary key default gen_random_uuid(),
  tbl        text not null,
  row_id     text,
  row_data   jsonb not null,
  deleted_by uuid default auth.uid(),
  deleted_at timestamptz not null default now()
);
create index if not exists deleted_items_at_idx on public.deleted_items (deleted_at desc);
alter table public.deleted_items enable row level security;
drop policy if exists deleted_items_read on public.deleted_items;
create policy deleted_items_read on public.deleted_items for select to authenticated using (public.is_club_admin());
revoke all on public.deleted_items from anon, authenticated;
grant select on public.deleted_items to authenticated;

-- Trước khi xóa một dòng, chép nó vào thùng rác (giữ 30 ngày). Lỗi ở đây KHÔNG chặn việc xóa.
create or replace function public.trash_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.deleted_items (tbl, row_id, row_data) values (tg_table_name, to_jsonb(old) ->> tg_argv[0], to_jsonb(old));
    delete from public.deleted_items where deleted_at < now() - interval '30 days';
  exception when others then
    null;
  end;
  return old;
end;
$$;

do $$
declare
  t record;
begin
  for t in select * from (values
      ('campaigns', 'id'), ('social_posts', 'id'), ('org_members', 'id'),
      ('club_schedule', 'id'), ('transactions', 'transaction_id')
    ) as v(tbl, keycol)
  loop
    if to_regclass('public.' || t.tbl) is not null then
      execute format('drop trigger if exists trash_row_trg on public.%I', t.tbl);
      execute format('create trigger trash_row_trg before delete on public.%I for each row execute function public.trash_row(%L)', t.tbl, t.keycol);
    end if;
  end loop;
end $$;

-- Khôi phục một mục từ thùng rác (chỉ quản trị). Nếu id đã tồn tại lại thì báo lỗi, không ghi đè.
create or replace function public.restore_deleted_item(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.deleted_items;
begin
  if not public.is_club_admin() then raise exception 'forbidden'; end if;
  select * into d from public.deleted_items where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if d.tbl not in ('campaigns', 'social_posts', 'org_members', 'club_schedule', 'transactions') then raise exception 'unsupported'; end if;
  execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', d.tbl, d.tbl) using d.row_data;
  delete from public.deleted_items where id = p_id;
  return d.tbl;
end;
$$;
revoke all on function public.restore_deleted_item(uuid) from public, anon;
grant execute on function public.restore_deleted_item(uuid) to authenticated;

-- Ghi nhật ký khi đổi ban / email / vai trò của thẻ nhân sự (đây là "chìa khóa quyền") và khi đổi cấu hình quỹ, danh sách quản trị.
create or replace function public.audit_sensitive()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  changed boolean := false;
begin
  begin
    if tg_table_name = 'org_members' then
      changed := tg_op <> 'UPDATE'
        or (o ->> 'department') is distinct from (n ->> 'department')
        or (o ->> 'secondary_department') is distinct from (n ->> 'secondary_department')
        or (o ->> 'email') is distinct from (n ->> 'email')
        or (o ->> 'role') is distinct from (n ->> 'role');
    elsif tg_table_name = 'club_settings' then
      changed := tg_op <> 'UPDATE'
        or (o -> 'config' -> 'fundAccount') is distinct from (n -> 'config' -> 'fundAccount')
        or (o -> 'config' -> 'adminEmails') is distinct from (n -> 'config' -> 'adminEmails');
    elsif tg_table_name = 'club_access_config' then
      changed := tg_op <> 'UPDATE'
        or (o -> 'admin_emails') is distinct from (n -> 'admin_emails')
        or (o -> 'member_access_list') is distinct from (n -> 'member_access_list');
    end if;
    if changed then
      insert into public.admin_audit (tbl, op, key, old_row, new_row)
      values (tg_table_name, tg_op, coalesce(n ->> 'id', o ->> 'id'),
              case when tg_table_name = 'org_members' then jsonb_build_object('department', o ->> 'department', 'secondary_department', o ->> 'secondary_department', 'role', o ->> 'role', 'email', o ->> 'email') else o end,
              case when tg_table_name = 'org_members' then jsonb_build_object('department', n ->> 'department', 'secondary_department', n ->> 'secondary_department', 'role', n ->> 'role', 'email', n ->> 'email') else n end);
    end if;
  exception when others then
    null;
  end;
  return coalesce(new, old);
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['org_members', 'club_settings', 'club_access_config'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists audit_sensitive_trg on public.%I', t);
      execute format('create trigger audit_sensitive_trg after insert or update or delete on public.%I for each row execute function public.audit_sensitive()', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. Nội dung động: site_content (+ lịch sử 20 bản, + bản nháp)
--    Khóa kiểu 'intro.lead', 'ui.<chuỗi>', 'recruit', 'site.banner'... Giá trị là JSON tùy ý ({vi,en,zh} hoặc cả cây).
--    Không có dòng = web dùng nội dung gốc trong mã nguồn. Xóa dòng = "đặt lại về mặc định".
-- ---------------------------------------------------------------------
create table if not exists public.site_content (
  key        text primary key check (char_length(key) between 1 and 200),
  value      jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create table if not exists public.site_content_drafts (
  key        text primary key check (char_length(key) between 1 and 200),
  value      jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create table if not exists public.site_content_history (
  id       bigserial primary key,
  key      text not null,
  value    jsonb,
  saved_at timestamptz not null default now(),
  saved_by uuid default auth.uid()
);
create index if not exists site_content_history_key_idx on public.site_content_history (key, id desc);

create or replace function public.site_content_stamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    new.updated_at := now();
    new.updated_by := auth.uid();
  end if;
  if tg_op = 'UPDATE' and old.value is distinct from new.value then
    insert into public.site_content_history (key, value, saved_by) values (old.key, old.value, old.updated_by);
    delete from public.site_content_history
     where key = old.key
       and id not in (select id from public.site_content_history where key = old.key order by id desc limit 20);
  end if;
  if tg_op = 'DELETE' then
    insert into public.site_content_history (key, value, saved_by) values (old.key, old.value, old.updated_by);
    delete from public.site_content_history
     where key = old.key
       and id not in (select id from public.site_content_history where key = old.key order by id desc limit 20);
    return old;
  end if;
  return new;
end;
$$;
drop trigger if exists site_content_stamp_trg on public.site_content;
create trigger site_content_stamp_trg before insert or update or delete on public.site_content
  for each row execute function public.site_content_stamp();

alter table public.site_content          enable row level security;
alter table public.site_content_drafts   enable row level security;
alter table public.site_content_history  enable row level security;

drop policy if exists site_content_read  on public.site_content;
drop policy if exists site_content_write on public.site_content;
create policy site_content_read  on public.site_content for select to anon, authenticated using (true);
create policy site_content_write on public.site_content for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

drop policy if exists site_content_drafts_all on public.site_content_drafts;
create policy site_content_drafts_all on public.site_content_drafts for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

drop policy if exists site_content_history_read on public.site_content_history;
create policy site_content_history_read on public.site_content_history for select to authenticated using (public.is_club_admin());

revoke all on public.site_content, public.site_content_drafts, public.site_content_history from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant select, insert, update, delete on public.site_content_drafts to authenticated;
grant select on public.site_content_history to authenticated;

drop trigger if exists audit_row_trg on public.site_content;
create trigger audit_row_trg after insert or update or delete on public.site_content
  for each row execute function public.audit_row('key');

-- ---------------------------------------------------------------------
-- 4. Bé Lửa: FAQ (3 ngôn ngữ), ghi chú kiến thức, phản hồi 👍👎, hạn mức hỏi mỗi ngày
-- ---------------------------------------------------------------------
create table if not exists public.faq (
  id         text primary key check (char_length(id) between 1 and 80),
  category   text not null default 'general',
  q          jsonb not null,                       -- {"vi":"...","en":"...","zh":"..."}
  a          jsonb not null,
  kw         jsonb not null default '{}'::jsonb,   -- từ khóa phụ: {"vi":["..."],"en":["..."],"zh":["..."]}
  link       text,                                 -- đường dẫn trong web để nhảy tới, ví dụ '/gioi-thieu'
  audience   text not null default 'public' check (audience in ('public', 'member')),
  status     text not null default 'published' check (status in ('published', 'draft', 'hidden')),
  sort       integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists faq_category_idx on public.faq (category, sort);

create table if not exists public.bot_notes (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 160),
  body       text not null check (char_length(body) between 1 and 4000),
  audience   text not null default 'public' check (audience in ('public', 'member')),
  status     text not null default 'published' check (status in ('published', 'draft', 'hidden')),
  sort       integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

create or replace function public.stamp_updated()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;
drop trigger if exists faq_stamp_trg on public.faq;
create trigger faq_stamp_trg before insert or update on public.faq for each row execute function public.stamp_updated();
drop trigger if exists bot_notes_stamp_trg on public.bot_notes;
create trigger bot_notes_stamp_trg before insert or update on public.bot_notes for each row execute function public.stamp_updated();

alter table public.faq       enable row level security;
alter table public.bot_notes enable row level security;
drop policy if exists faq_read  on public.faq;
drop policy if exists faq_write on public.faq;
create policy faq_read on public.faq for select to anon, authenticated
  using ((status = 'published' and (audience = 'public' or public.is_club_member())) or public.is_club_admin());
create policy faq_write on public.faq for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
drop policy if exists bot_notes_read  on public.bot_notes;
drop policy if exists bot_notes_write on public.bot_notes;
create policy bot_notes_read on public.bot_notes for select to anon, authenticated
  using ((status = 'published' and (audience = 'public' or public.is_club_member())) or public.is_club_admin());
create policy bot_notes_write on public.bot_notes for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
revoke all on public.faq, public.bot_notes from anon, authenticated;
grant select on public.faq, public.bot_notes to anon, authenticated;
grant insert, update, delete on public.faq, public.bot_notes to authenticated;

drop trigger if exists audit_row_trg on public.faq;
create trigger audit_row_trg after insert or update or delete on public.faq for each row execute function public.audit_row('id');
drop trigger if exists audit_row_trg on public.bot_notes;
create trigger audit_row_trg after insert or update or delete on public.bot_notes for each row execute function public.audit_row('id');

-- Phản hồi 👍👎: ẩn danh, chỉ Ban Điều hành và Dev đọc, tự xóa sau 90 ngày.
create table if not exists public.chat_feedback (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  rating     smallint not null check (rating in (-1, 1)),
  question   text not null check (char_length(question) <= 300),
  answer     text not null check (char_length(answer) <= 900),
  lang       text not null default 'vi' check (lang in ('vi', 'en', 'zh')),
  tier       text not null default 'guest' check (tier in ('guest', 'member')),
  source     text not null default 'ai' check (source in ('ai', 'faq'))
);
create index if not exists chat_feedback_at_idx on public.chat_feedback (at desc);
alter table public.chat_feedback enable row level security;
drop policy if exists chat_feedback_insert on public.chat_feedback;
drop policy if exists chat_feedback_read   on public.chat_feedback;
drop policy if exists chat_feedback_delete on public.chat_feedback;
create policy chat_feedback_insert on public.chat_feedback for insert to anon, authenticated with check (true);
create policy chat_feedback_read   on public.chat_feedback for select to authenticated using (public.is_club_admin());
create policy chat_feedback_delete on public.chat_feedback for delete to authenticated using (public.is_club_admin());
revoke all on public.chat_feedback from anon, authenticated;
grant insert on public.chat_feedback to anon, authenticated;
grant select, delete on public.chat_feedback to authenticated;
grant usage, select on sequence public.chat_feedback_id_seq to anon, authenticated;

create or replace function public.chat_feedback_purge()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.chat_feedback where at < now() - interval '90 days' and id in
    (select id from public.chat_feedback where at < now() - interval '90 days' order by at limit 50);
  return null;
end;
$$;
drop trigger if exists chat_feedback_purge_trg on public.chat_feedback;
create trigger chat_feedback_purge_trg after insert on public.chat_feedback for each statement execute function public.chat_feedback_purge();

-- Hạn mức hỏi AI mỗi ngày (giờ Việt Nam). Máy chủ gọi hàm này TRƯỚC khi gọi mô hình.
-- Người đã đăng nhập: tính theo tài khoản (auth.uid()); khách: theo mã băm do máy chủ gửi lên.
create table if not exists public.chat_usage (
  day   date not null,
  actor text not null,
  n     integer not null default 0,
  primary key (day, actor)
);
alter table public.chat_usage enable row level security;
revoke all on public.chat_usage from anon, authenticated;

create or replace function public.chat_quota_take(p_guest_key text default '', p_guest_limit integer default 15, p_member_limit integer default 40)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  uid uuid := auth.uid();
  is_mem boolean := public.is_club_member();
  who text;
  lim integer;
  used integer;
begin
  lim := case when uid is not null and is_mem then least(greatest(coalesce(p_member_limit, 40), 1), 300)
              else least(greatest(coalesce(p_guest_limit, 15), 1), 100) end;
  who := case when uid is not null then 'u:' || uid::text else 'g:' || left(coalesce(nullif(p_guest_key, ''), 'unknown'), 64) end;
  insert into public.chat_usage as u (day, actor, n) values (d, who, 1)
    on conflict (day, actor) do update set n = u.n + 1 where u.n < lim
    returning u.n into used;
  delete from public.chat_usage where day < d - 3;
  if used is null then
    select n into used from public.chat_usage where day = d and actor = who;
    return jsonb_build_object('allowed', false, 'used', coalesce(used, lim), 'limit', lim, 'member', (uid is not null and is_mem));
  end if;
  return jsonb_build_object('allowed', true, 'used', used, 'limit', lim, 'member', (uid is not null and is_mem));
end;
$$;
revoke all on function public.chat_quota_take(text, integer, integer) from public;
grant execute on function public.chat_quota_take(text, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Tổ chức tin tưởng (logo CLB), hành trình (biểu đồ cột theo tháng)
-- ---------------------------------------------------------------------
create table if not exists public.trusted_orgs (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 160),
  field         text,
  logo_url      text,
  href          text,
  description   text,
  recruiting    boolean not null default false,
  visible       boolean not null default true,
  permission_ok boolean not null default false,   -- ghi chú nội bộ: CLB đó đã đồng ý được hiển thị chưa
  source        text not null default 'ScholarBridge ClubList',
  sort          integer not null default 0,
  updated_at    timestamptz not null default now(),
  updated_by    uuid default auth.uid()
);
drop trigger if exists trusted_orgs_stamp_trg on public.trusted_orgs;
create trigger trusted_orgs_stamp_trg before insert or update on public.trusted_orgs for each row execute function public.stamp_updated();
alter table public.trusted_orgs enable row level security;
drop policy if exists trusted_orgs_read  on public.trusted_orgs;
drop policy if exists trusted_orgs_write on public.trusted_orgs;
create policy trusted_orgs_read  on public.trusted_orgs for select to anon, authenticated using (visible or public.is_club_admin());
create policy trusted_orgs_write on public.trusted_orgs for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
revoke all on public.trusted_orgs from anon, authenticated;
grant select on public.trusted_orgs to anon, authenticated;
grant insert, update, delete on public.trusted_orgs to authenticated;
drop trigger if exists audit_row_trg on public.trusted_orgs;
create trigger audit_row_trg after insert or update or delete on public.trusted_orgs for each row execute function public.audit_row('name');

create table if not exists public.journey_entries (
  id          text primary key check (char_length(id) between 1 and 80),
  happened_on date not null,
  approx      boolean not null default false,           -- true: ngày ước lượng, hiển thị "khoảng" + cột nét đứt
  title       jsonb not null,                           -- {vi,en,zh}
  kind        text not null default 'other' check (kind in ('workshop', 'meals', 'visit', 'support', 'publication', 'milestone', 'other')),
  amount      numeric not null default 0 check (amount >= 0),   -- VNĐ gây quỹ / hỗ trợ
  meals       integer not null default 0 check (meals >= 0),
  gifts       jsonb,                                    -- {vi,en,zh} mô tả quà
  note        jsonb,
  campaign_id text,
  visible     boolean not null default true,
  sort        integer not null default 0,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);
create index if not exists journey_entries_date_idx on public.journey_entries (happened_on);
drop trigger if exists journey_stamp_trg on public.journey_entries;
create trigger journey_stamp_trg before insert or update on public.journey_entries for each row execute function public.stamp_updated();
alter table public.journey_entries enable row level security;
drop policy if exists journey_read  on public.journey_entries;
drop policy if exists journey_write on public.journey_entries;
create policy journey_read  on public.journey_entries for select to anon, authenticated using (visible or public.is_club_admin());
create policy journey_write on public.journey_entries for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
revoke all on public.journey_entries from anon, authenticated;
grant select on public.journey_entries to anon, authenticated;
grant insert, update, delete on public.journey_entries to authenticated;
drop trigger if exists audit_row_trg on public.journey_entries;
create trigger audit_row_trg after insert or update or delete on public.journey_entries for each row execute function public.audit_row('id');

-- ---------------------------------------------------------------------
-- 6. Thông báo chung, đăng ký nhận thông báo đẩy, nhật ký lỗi, thống kê ẩn danh
-- ---------------------------------------------------------------------
create table if not exists public.site_notices (
  id          uuid primary key default gen_random_uuid(),
  at          timestamptz not null default now(),
  kind        text not null default 'info' check (kind in ('info', 'campaign', 'post', 'transaction', 'update')),
  title       jsonb not null,                           -- {vi,en,zh}
  body        jsonb,
  link        text,
  target_type text,                                     -- 'campaign' | 'user' | null (gửi cho tất cả)
  target_id   text,
  created_by  uuid default auth.uid()
);
create index if not exists site_notices_at_idx on public.site_notices (at desc);
alter table public.site_notices enable row level security;
drop policy if exists site_notices_read  on public.site_notices;
drop policy if exists site_notices_write on public.site_notices;
create policy site_notices_read  on public.site_notices for select to anon, authenticated using (true);
create policy site_notices_write on public.site_notices for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
revoke all on public.site_notices from anon, authenticated;
grant select on public.site_notices to anon, authenticated;
grant insert, update, delete on public.site_notices to authenticated;

-- Tự tạo thông báo khi có chiến dịch mới hoặc bài mới được xuất bản. Lỗi ở đây KHÔNG làm hỏng việc lưu chiến dịch / bài.
create or replace function public.notice_on_campaign()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if tg_op = 'INSERT' and coalesce(new.title, '') <> '' then
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('campaign', jsonb_build_object('vi', 'Chiến dịch mới: ' || new.title, 'en', 'New campaign: ' || new.title, 'zh', '新项目：' || new.title),
              '/chien-dich', 'campaign', new.id::text);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
do $$
begin
  if to_regclass('public.campaigns') is not null then
    drop trigger if exists notice_campaign_trg on public.campaigns;
    create trigger notice_campaign_trg after insert on public.campaigns for each row execute function public.notice_on_campaign();
  end if;
end $$;

create or replace function public.notice_on_post()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  head text;
begin
  begin
    if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
      head := left(coalesce(nullif(btrim(new.title), ''), nullif(btrim(new.content), ''), 'Bài mới trên bảng tin'), 90);
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('post', jsonb_build_object('vi', 'Bài mới: ' || head, 'en', 'New post: ' || head, 'zh', '新帖子：' || head), '/bang-tin', null, null);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
do $$
begin
  if to_regclass('public.social_posts') is not null then
    drop trigger if exists notice_post_trg on public.social_posts;
    create trigger notice_post_trg after insert or update of status on public.social_posts for each row execute function public.notice_on_post();
  end if;
end $$;

create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 800),
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth_key   text not null check (char_length(auth_key) <= 100),
  user_id    uuid default auth.uid(),
  topics     text[] not null default array['all'],
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists push_sub_insert on public.push_subscriptions;
drop policy if exists push_sub_own    on public.push_subscriptions;
create policy push_sub_insert on public.push_subscriptions for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
create policy push_sub_own    on public.push_subscriptions for select to authenticated using (user_id = auth.uid() or public.is_club_admin());
revoke all on public.push_subscriptions from anon, authenticated;
grant insert on public.push_subscriptions to anon, authenticated;
grant select on public.push_subscriptions to authenticated;

-- Hủy đăng ký bằng endpoint (người dùng biết endpoint của chính trình duyệt mình).
create or replace function public.push_unsubscribe(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;
revoke all on function public.push_unsubscribe(text) from public;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;

create table if not exists public.client_errors (
  id      bigserial primary key,
  at      timestamptz not null default now(),
  message text not null check (char_length(message) <= 400),
  stack   text check (char_length(stack) <= 2000),
  url     text check (char_length(url) <= 300),
  ua      text check (char_length(ua) <= 240),
  release text check (char_length(release) <= 40)
);
create index if not exists client_errors_at_idx on public.client_errors (at desc);
alter table public.client_errors enable row level security;
drop policy if exists client_errors_insert on public.client_errors;
drop policy if exists client_errors_read   on public.client_errors;
drop policy if exists client_errors_delete on public.client_errors;
create policy client_errors_insert on public.client_errors for insert to anon, authenticated with check (true);
create policy client_errors_read   on public.client_errors for select to authenticated using (public.is_club_dev());
create policy client_errors_delete on public.client_errors for delete to authenticated using (public.is_club_dev());
revoke all on public.client_errors from anon, authenticated;
grant insert on public.client_errors to anon, authenticated;
grant select, delete on public.client_errors to authenticated;
grant usage, select on sequence public.client_errors_id_seq to anon, authenticated;

-- Chống tràn: nếu một phút đã có quá 60 lỗi thì bỏ qua lỗi mới; tự xóa lỗi cũ hơn 60 ngày.
create or replace function public.client_errors_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.client_errors where at > now() - interval '1 minute') > 60 then
    return null;
  end if;
  delete from public.client_errors where at < now() - interval '60 days' and id in
    (select id from public.client_errors where at < now() - interval '60 days' order by at limit 50);
  return new;
end;
$$;
drop trigger if exists client_errors_guard_trg on public.client_errors;
create trigger client_errors_guard_trg before insert on public.client_errors for each row execute function public.client_errors_guard();

-- Thống kê ẩn danh: chỉ đếm theo ngày, không lưu IP, không lưu định danh.
create table if not exists public.site_stats (
  day  date not null,
  kind text not null,
  key  text not null default '',
  n    integer not null default 0,
  primary key (day, kind, key)
);
alter table public.site_stats enable row level security;
drop policy if exists site_stats_read on public.site_stats;
create policy site_stats_read on public.site_stats for select to authenticated using (public.is_club_admin());
revoke all on public.site_stats from anon, authenticated;
grant select on public.site_stats to authenticated;

create or replace function public.stat_bump(p_kind text, p_key text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  k text := left(lower(btrim(coalesce(p_key, ''))), 60);
begin
  if p_kind not in ('visit', 'search_miss', 'faq_miss', 'chat_ai', 'chat_faq', 'chat_limit', 'push_on') then return; end if;
  if p_kind not in ('search_miss', 'faq_miss') then k := ''; end if;
  -- Chống phình bảng: mỗi ngày mỗi loại chỉ giữ tối đa 300 cụm từ khác nhau, cụm mới hơn gộp vào "(khác)".
  if k <> '' and not exists (select 1 from public.site_stats where day = d and kind = p_kind and key = k)
     and (select count(*) from public.site_stats where day = d and kind = p_kind) >= 300 then
    k := '(khác)';
  end if;
  insert into public.site_stats as s (day, kind, key, n) values (d, p_kind, k, 1)
    on conflict (day, kind, key) do update set n = s.n + 1;
  delete from public.site_stats where day < d - 400;
end;
$$;
revoke all on function public.stat_bump(text, text) from public;
grant execute on function public.stat_bump(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 7. Sao kê: Ban Điều hành gán lại chiến dịch cho giao dịch đang nằm ở "Quỹ chung" (hàm /api/sync-statement KHÔNG đổi)
--    Đồng bộ chỉ thêm giao dịch mới (theo transaction_id) nên lựa chọn này không bị ghi đè ở lần đồng bộ sau.
-- ---------------------------------------------------------------------
create or replace function public.assign_transaction_campaign(p_tx text, p_campaign text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_club_admin() then raise exception 'forbidden'; end if;
  if char_length(coalesce(p_campaign, '')) not between 1 and 160 then raise exception 'invalid_campaign'; end if;
  update public.transactions set campaign = p_campaign where transaction_id = p_tx;
  if not found then raise exception 'not_found'; end if;
  insert into public.admin_audit (tbl, op, key, new_row)
  values ('transactions', 'ASSIGN', p_tx, jsonb_build_object('campaign', p_campaign));
end;
$$;
revoke all on function public.assign_transaction_campaign(text, text) from public, anon;
grant execute on function public.assign_transaction_campaign(text, text) to authenticated;

-- Bảng người ủng hộ của một chiến dịch: tên bị che theo mặc định (Nguyễn V** A).
-- Chỉ hiện tên đầy đủ khi chính người đó bật "Công khai điểm" ở hồ sơ (mã ủng hộ cá nhân nằm trong nội dung chuyển khoản).
create or replace function public._mask_name(p text)
returns text
language plpgsql
immutable
as $$
declare
  parts text[] := regexp_split_to_array(btrim(coalesce(p, '')), '\s+');
  n int := coalesce(array_length(parts, 1), 0);
  i int;
  out text := '';
begin
  if n = 0 or parts[1] = '' then return 'Ẩn danh'; end if;
  if n = 1 then return left(parts[1], 1) || '**'; end if;
  for i in 1 .. n loop
    if i = 1 then out := parts[i];
    elsif i = n then out := out || ' ' || left(parts[i], 1);
    else out := out || ' ' || left(parts[i], 1) || '**';
    end if;
  end loop;
  return out;
end;
$$;

create or replace function public.donor_board(p_campaign text default null, p_limit integer default 20)
returns table (display_name text, total numeric, gifts integer, last_at text, is_public boolean)
language sql
stable
security definer
set search_path = public
as $$
  with tx as (
    select t.sender, t.amount, t.tx_date, t.note
      from public.transactions t
     where t.tx_type = 'IN'
       and (p_campaign is null or t.campaign = p_campaign)
  ), joined as (
    select tx.*,
           (select p.points_public
              from public.profiles p
             where p.donor_code is not null
               and position(upper(p.donor_code) in upper(coalesce(tx.note, ''))) > 0
             limit 1) as pub
      from tx
  )
  select case when coalesce(bool_or(pub), false) then (array_agg(sender order by (sender <> lower(sender)) desc, tx_date desc))[1]
              else public._mask_name((array_agg(sender order by (sender <> lower(sender)) desc, tx_date desc))[1]) end as display_name,
         sum(amount) as total,
         count(*)::int as gifts,
         max(tx_date) as last_at,
         coalesce(bool_or(pub), false) as is_public
    from joined
   group by lower(btrim(sender))
   order by sum(amount) desc
   limit least(greatest(coalesce(p_limit, 20), 1), 100)
$$;
revoke all on function public.donor_board(text, integer) from public;
grant execute on function public.donor_board(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. Real-time: thêm các bảng vào publication của Supabase (bỏ qua nếu publication chưa có / đã thêm rồi)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['site_content', 'site_notices', 'transactions', 'social_posts', 'campaigns', 'journey_entries', 'trusted_orgs', 'faq'] loop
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

-- Báo cho API của Supabase đọc lại cấu trúc bảng.
notify pgrst, 'reload schema';

-- KIỂM TRA SAU KHI CHẠY (tùy chọn): trả về 16 bảng/hàm mới
-- select count(*) from information_schema.tables where table_schema = 'public' and table_name in
--   ('site_content','site_content_drafts','site_content_history','faq','bot_notes','chat_feedback','chat_usage','trusted_orgs',
--    'journey_entries','site_notices','push_subscriptions','client_errors','site_stats','admin_audit','deleted_items','_dot10_backup');
