-- =====================================================================
-- IGNISIA PTNK - Đợt 14b: gỡ các chính sách ghi CŨ không kiểm tra TOTP (aal2) ở 5 bảng
-- Chạy lại nhiều lần an toàn. Không xóa hay sửa dòng dữ liệu nào, chỉ gỡ chính sách.
--   * Trên dự án thật còn các chính sách ghi từ trước khi có TOTP, không nằm trong supabase/*.sql:
--       "Admin manage <bảng>"   (ALL, mọi vai trò, gọi is_ignisia_admin())   ở campaigns, club_schedule, club_settings, org_members
--       "Managers write <bảng>" (ALL, authenticated, gọi is_ignisia_manager()) ở campaigns, club_schedule, club_settings, org_members,
--                                club_access_config (tên: "Managers write access config")
--     Hai hàm đó chỉ so email, KHÔNG kiểm tra phiên đã nhập mã TOTP. Chính sách ghi chuẩn (is_club_admin(), có kiểm tra aal2)
--     vẫn còn ở cả 5 bảng, nên một tài khoản chỉ có mật khẩu và OTP email vẫn ghi được cấu hình, chiến dịch, nhân sự và
--     danh sách quản trị, lách chốt chặn TOTP. Đồng thời trái mô hình "Trưởng, Phó ban chỉ gửi đề xuất".
--   * CHỐT CHẶN: với mỗi bảng, chỉ gỡ khi chính sách chuẩn thay thế đang tồn tại; thiếu thì dừng và báo lỗi, không gỡ gì cả.
--   * KHÔNG đụng tới: chính sách đọc, hai hàm is_ignisia_admin/is_ignisia_manager/is_ignisia_member (is_ignisia_member vẫn dùng chúng),
--     và các chính sách của club_internal_data (thành viên vẫn ghi được phần nội bộ của họ).
-- Điều kiện nên có: mọi quản trị viên đã có tài khoản đều bật TOTP (xem dot-2-aal2-check.sql).
-- Hoàn tác: supabase/dot-14b-rollback.sql (tạo lại đúng các chính sách cũ)
-- =====================================================================
begin;

do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('campaigns',           'campaigns_admin_write'),
      ('club_schedule',       'club_schedule_admin_write'),
      ('club_settings',       'club_settings_admin_write'),
      ('org_members',         'org_members_admin_write'),
      ('club_access_config',  'club_access_admin_write')
    ) as v(tbl, std_policy)
  loop
    if to_regclass('public.' || r.tbl) is null then
      continue;
    end if;
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = r.tbl and policyname = r.std_policy
    ) then
      raise exception 'Dừng: bảng % chưa có chính sách chuẩn "%", không gỡ chính sách cũ để tránh khóa ngoài quản trị viên.', r.tbl, r.std_policy;
    end if;
  end loop;
end
$$;

drop policy if exists "Admin manage campaigns"     on public.campaigns;
drop policy if exists "Managers write campaigns"   on public.campaigns;
drop policy if exists "Admin manage club_schedule"   on public.club_schedule;
drop policy if exists "Managers write club_schedule" on public.club_schedule;
drop policy if exists "Admin manage club_settings"   on public.club_settings;
drop policy if exists "Managers write club_settings" on public.club_settings;
drop policy if exists "Admin manage org_members"   on public.org_members;
drop policy if exists "Managers write org_members" on public.org_members;
drop policy if exists "Managers write access config" on public.club_access_config;

commit;
