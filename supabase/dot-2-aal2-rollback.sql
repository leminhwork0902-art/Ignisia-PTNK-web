-- =====================================================================
-- IGNISIA PTNK - Hoàn tác dot-2-aal2.sql: trả is_club_admin() về bản gốc trong security.sql
-- (Admin chỉ cần đúng email, không đòi aal2). Dùng khi bị khóa quyền Admin hoặc muốn tạm tắt chính sách.
-- =====================================================================
create or replace function public.is_club_admin()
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

revoke all on function public.is_club_admin() from public;
grant execute on function public.is_club_admin() to anon, authenticated;