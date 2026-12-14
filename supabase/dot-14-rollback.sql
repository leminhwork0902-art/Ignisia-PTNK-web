-- =====================================================================
-- IGNISIA PTNK - Hoàn tác Đợt 14: cấp lại cho anon đúng các quyền ghi đã thu hồi ở dot-14-thu-quyen-ghi-anon.sql
-- Chỉ dùng khi một chức năng bất ngờ hỏng sau khi chạy dot-14. RLS vẫn là lớp chặn chính nên cấp lại không mở thêm đường nào.
-- Chạy lại nhiều lần an toàn.
-- =====================================================================
begin;

do $$
declare
  t text;
begin
  foreach t in array array[
    'campaigns', 'club_access_config', 'club_internal_data', 'club_schedule', 'club_settings',
    'comments', 'follows', 'org_members', 'reactions', 'social_posts', 'transactions'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('grant insert, update, delete, truncate, references, trigger on table public.%I to anon', t);
    end if;
  end loop;
end
$$;

commit;
