-- =====================================================================
-- IGNISIA PTNK - Đợt 2 / BƯỚC B: bắt Quản trị viên phải xác thực 2 yếu tố (TOTP, mức aal2)
-- =====================================================================
-- CHỈ CHẠY SAU KHI mọi Quản trị viên đã:
--   1) bật xác thực bằng ứng dụng (Hồ sơ > Cài đặt tài khoản > Xác thực bằng ứng dụng),
--   2) đăng xuất rồi đăng nhập thử lại thành công bằng mã 6 số,
--   3) chạy dot-2-aal2-check.sql và thấy has_totp = true ở TẤT CẢ các dòng.
--
-- Tác dụng: hàm is_club_admin() (mọi chính sách quyền Admin đều dùng hàm này) chỉ trả true khi token đăng nhập
-- có claim aal = 'aal2', tức là người đó đã nhập mã TOTP trong phiên này. Admin chưa bật TOTP vẫn đăng nhập
-- và vẫn bật được TOTP, nhưng chưa sửa được nội dung quản trị cho tới khi bật.
--
-- Khẩn cấp (bị khóa quyền Admin): chạy dot-2-aal2-rollback.sql để trả lại như cũ.
--
-- LƯU Ý ĐỢT 10: file này viết lại is_club_admin() chỉ theo danh sách email. Nếu bạn đã chạy hoặc sẽ chạy dot-10.sql
-- (quyền theo Ban Điều hành / Ban Dev) thì SAU file này hãy chạy lại dot-10.sql một lần: nó tự nhận ra TOTP đang bật và giữ nguyên.
-- File không chứa bí mật nào. Danh sách email Admin vẫn nằm trong bảng club_access_config.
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
  and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;

revoke all on function public.is_club_admin() from public;
grant execute on function public.is_club_admin() to anon, authenticated;