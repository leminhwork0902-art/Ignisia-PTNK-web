-- =====================================================================
-- IGNISIA PTNK - Hoàn tác Đợt 14b: tạo lại đúng các chính sách ghi cũ đã gỡ ở dot-14b-go-policy-cu.sql
-- Chỉ dùng khi một chức năng bất ngờ hỏng sau khi chạy dot-14b. Lưu ý: chạy hoàn tác nghĩa là mở lại đường ghi không cần TOTP.
-- Chạy lại nhiều lần an toàn (drop rồi tạo).
-- =====================================================================
begin;

do $$
declare
  t text;
begin
  foreach t in array array['campaigns', 'club_schedule', 'club_settings', 'org_members'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I', 'Admin manage ' || t, t);
      execute format('create policy %I on public.%I for all to public using (public.is_ignisia_admin()) with check (public.is_ignisia_admin())', 'Admin manage ' || t, t);
      execute format('drop policy if exists %I on public.%I', 'Managers write ' || t, t);
      execute format('create policy %I on public.%I for all to authenticated using (public.is_ignisia_manager()) with check (public.is_ignisia_manager())', 'Managers write ' || t, t);
    end if;
  end loop;
  if to_regclass('public.club_access_config') is not null then
    drop policy if exists "Managers write access config" on public.club_access_config;
    create policy "Managers write access config" on public.club_access_config
      for all to authenticated using (public.is_ignisia_manager()) with check (public.is_ignisia_manager());
  end if;
end
$$;

commit;
