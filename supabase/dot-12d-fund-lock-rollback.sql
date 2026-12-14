-- Hoàn tác dot-12d-fund-lock.sql: gỡ khóa nơi nhận tiền (ai là quản trị viên lại sửa được như trước).
begin;
do $$
begin
  if to_regclass('public.club_settings') is not null then
    drop trigger if exists guard_fund_settings_trg on public.club_settings;
  end if;
end $$;
drop function if exists public.guard_fund_settings();
drop function if exists public.set_fund_config(jsonb);
drop function if exists public.fund_otp_fresh();
drop function if exists public.is_fund_editor();
drop table if exists public.fund_editor_emails;
drop table if exists public.fund_lock_config;
commit;
