-- =====================================================================
-- IGNISIA PTNK - Đợt 2 / BƯỚC A (chỉ đọc, không đổi gì): mỗi Quản trị viên đã bật TOTP chưa?
-- Chạy file này TRƯỚC. Chỉ khi cột has_totp của TẤT CẢ dòng là true mới chạy dot-2-aal2.sql.
-- =====================================================================
select
  lower(a.email) as admin_email,
  exists (
    select 1
    from auth.users u
    join auth.mfa_factors f on f.user_id = u.id
    where lower(u.email) = lower(a.email)
      and f.factor_type = 'totp'
      and f.status = 'verified'
  ) as has_totp
from public.club_access_config c,
     lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) as a(email)
where c.id = 'default'
order by 1;