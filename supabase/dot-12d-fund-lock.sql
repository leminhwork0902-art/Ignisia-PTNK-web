-- =====================================================================
-- IGNISIA PTNK - Đợt 12d: Khóa nơi nhận tiền (tài khoản quỹ + ảnh mã QR) ở tầng cơ sở dữ liệu
-- Chạy SAU dot-10.sql (cần public.current_email, bảng admin_audit, club_settings, org_members). Chạy lại nhiều lần an toàn.
--
-- Quy tắc sau khi chạy:
--   1. Chỉ 5 người được đổi tài khoản quỹ và ảnh mã QR, xét theo thẻ nhân sự (org_members) khớp email đang đăng nhập:
--        - Ban Điều hành: Chủ nhiệm (President) và 2 Phó Chủ nhiệm (Vice President);
--        - Ban Dev: Trưởng ban (Head) và Phó ban (Vice Head) của ban WEB DEVELOPER.
--      Cần thêm người tạm thời: chèn email vào bảng fund_editor_emails bằng SQL Editor.
--   2. Mọi lần đổi phải đi qua hàm set_fund_config() và kèm mã OTP gửi về email còn mới (mặc định trong 10 phút).
--      Cập nhật trực tiếp club_settings để đổi hai mục này bị chặn với MỌI người đăng nhập, kể cả quản trị viên.
--      (SQL Editor và service_role không bị chặn, dùng cho bảo trì.)
--   3. Mỗi lần đổi ghi một dòng vào admin_audit (ai, lúc nào, giá trị cũ và mới).
--   4. Gỡ khẩn cấp: update public.fund_lock_config set require_fresh_otp = false;  (chỉ tắt bước OTP, vẫn giữ quy tắc "5 người").
-- Hoàn tác: supabase/dot-12d-fund-lock-rollback.sql
-- =====================================================================
begin;

create table if not exists public.fund_lock_config (
  id                 integer primary key default 1 check (id = 1),
  require_fresh_otp  boolean not null default true,
  otp_window_minutes integer not null default 10 check (otp_window_minutes between 1 and 60)
);
insert into public.fund_lock_config (id) values (1) on conflict (id) do nothing;
alter table public.fund_lock_config enable row level security;
revoke all on public.fund_lock_config from anon, authenticated;

create table if not exists public.fund_editor_emails (
  email    text primary key check (email = lower(btrim(email))),
  note     text,
  added_at timestamptz not null default now()
);
alter table public.fund_editor_emails enable row level security;
revoke all on public.fund_editor_emails from anon, authenticated;

-- Người đang đăng nhập có được đổi nơi nhận tiền không.
create or replace function public.is_fund_editor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_email() <> '' and (
    exists (
      select 1 from public.org_members m
       where lower(btrim(coalesce(m.email, ''))) = public.current_email()
         and (
              (upper(btrim(coalesce(m.department, ''))) = 'EXECUTIVE' and btrim(coalesce(m.role, '')) in ('President', 'Vice President'))
           or (upper(btrim(coalesce(m.department, ''))) = 'WEB DEVELOPER' and btrim(coalesce(m.role, '')) in ('Head', 'Vice Head'))
         )
    )
    or exists (select 1 from public.fund_editor_emails e where e.email = public.current_email())
  )
$$;

-- Phiên đăng nhập hiện tại có mã OTP email còn mới không (đọc từ mục "amr" trong JWT của Supabase).
create or replace function public.fund_otp_fresh()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  cfg public.fund_lock_config;
  amr jsonb;
  ok boolean;
begin
  select * into cfg from public.fund_lock_config where id = 1;
  if cfg.id is null or not cfg.require_fresh_otp then return true; end if;
  amr := coalesce(auth.jwt() -> 'amr', '[]'::jsonb);
  if jsonb_typeof(amr) <> 'array' then return false; end if;
  select exists (
    select 1 from jsonb_array_elements(amr) a
     where jsonb_typeof(a) = 'object'
       and lower(coalesce(a ->> 'method', '')) in ('otp', 'magiclink', 'email')
       and (case when coalesce(a ->> 'timestamp', '') ~ '^[0-9]{1,12}$' then (a ->> 'timestamp')::bigint else 0 end)
           >= extract(epoch from now())::bigint - cfg.otp_window_minutes * 60
  ) into ok;
  return coalesce(ok, false);
end;
$$;

-- Đổi tài khoản quỹ và/hoặc ảnh mã QR. p = { "fundAccount": {owner, bank, accountNumber, defaultSyntax}, "qrImage": "https://..." } (có mục nào đổi mục đó).
create or replace function public.set_fund_config(p jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  cur   jsonb;
  nxt   jsonb;
  fund  jsonb;
  qr    text;
  k     text;
  v     text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not public.is_fund_editor() then raise exception 'fund_forbidden'; end if;
  if not public.fund_otp_fresh() then raise exception 'fund_need_otp'; end if;
  if p is null or jsonb_typeof(p) <> 'object' or not (p ? 'fundAccount' or p ? 'qrImage') then raise exception 'invalid_input'; end if;

  select config into cur from public.club_settings where id = 'default' for update;
  nxt := coalesce(cur, '{}'::jsonb);

  if p ? 'fundAccount' then
    fund := p -> 'fundAccount';
    if jsonb_typeof(fund) <> 'object' then raise exception 'invalid_input'; end if;
    for k in select jsonb_object_keys(fund) loop
      if k not in ('owner', 'bank', 'accountNumber', 'defaultSyntax') then raise exception 'invalid_input'; end if;
      if jsonb_typeof(fund -> k) <> 'string' then raise exception 'invalid_input'; end if;
      v := btrim(fund ->> k);
      if char_length(v) > 120 or (k = 'accountNumber' and char_length(v) not between 4 and 60) or (k = 'defaultSyntax' and char_length(v) > 60) then
        raise exception 'invalid_input';
      end if;
    end loop;
    nxt := jsonb_set(nxt, '{fundAccount}', coalesce(nxt -> 'fundAccount', '{}'::jsonb) || fund, true);
  end if;

  if p ? 'qrImage' then
    qr := btrim(coalesce(p ->> 'qrImage', ''));
    if char_length(qr) > 400 or (qr <> '' and qr !~ '^(https://|/images/)') then raise exception 'invalid_input'; end if;
    nxt := jsonb_set(nxt, '{qrImage}', to_jsonb(qr), true);
  end if;

  perform set_config('ignisia.fund_rpc', 'on', true);
  insert into public.club_settings (id, config, updated_at) values ('default', nxt, now())
    on conflict (id) do update set config = excluded.config, updated_at = excluded.updated_at;
  perform set_config('ignisia.fund_rpc', 'off', true);

  insert into public.admin_audit (tbl, op, key, old_row, new_row)
  values ('fund_config', 'UPDATE', 'default',
          jsonb_build_object('fundAccount', cur -> 'fundAccount', 'qrImage', cur -> 'qrImage'),
          jsonb_build_object('fundAccount', nxt -> 'fundAccount', 'qrImage', nxt -> 'qrImage'));
  return 'ok';
end;
$$;

-- Chặn sửa trực tiếp hai mục này trong club_settings (trừ khi đi qua set_fund_config hoặc chạy bằng SQL Editor / service_role).
create or replace function public.guard_fund_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  o jsonb;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  if current_setting('ignisia.fund_rpc', true) = 'on' then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    if public.is_fund_editor() then return old; end if;
    raise exception 'fund_locked' using errcode = '42501';
  end if;
  o := case when tg_op = 'UPDATE' then old.config else (select s.config from public.club_settings s where s.id = new.id) end;
  if o is null then return new; end if;
  if ((o ? 'fundAccount') and (new.config -> 'fundAccount') is distinct from (o -> 'fundAccount'))
     or ((o ? 'qrImage') and (new.config -> 'qrImage') is distinct from (o -> 'qrImage')) then
    raise exception 'fund_locked' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
begin
  if to_regclass('public.club_settings') is not null then
    drop trigger if exists guard_fund_settings_trg on public.club_settings;
    create trigger guard_fund_settings_trg before insert or update or delete on public.club_settings
      for each row execute function public.guard_fund_settings();
  end if;
end $$;

revoke all on function public.is_fund_editor() from public;
revoke all on function public.fund_otp_fresh() from public;
revoke all on function public.set_fund_config(jsonb) from public;
revoke all on function public.guard_fund_settings() from public;
grant execute on function public.is_fund_editor() to authenticated;
grant execute on function public.fund_otp_fresh() to authenticated;
grant execute on function public.set_fund_config(jsonb) to authenticated;

commit;
