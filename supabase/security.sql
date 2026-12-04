-- =====================================================================
-- IGNISIA PTNK: chính sách phân quyền cấp hàng (Row Level Security)
--
-- ĐỌC TRƯỚC KHI CHẠY
--  1. Đây là bản mẫu chưa được chạy thử trên CSDL thật của câu lạc bộ. Hãy chạy trên một
--     project Supabase thử nghiệm trước, kiểm tra trang web vẫn tải được dữ liệu, rồi mới áp
--     dụng cho project chính.
--  2. Khóa anon nằm trong mã JavaScript công khai của website, nên mọi quyền ở trình duyệt
--     (ẩn nút, kiểm tra email quản trị trong React) đều chỉ là giao diện. Bảo vệ thật sự là
--     các chính sách RLS trong file này.
--  3. Thay ADMIN_EMAIL_1@example.com bằng email quản trị thật TRỰC TIẾP trong SQL Editor của
--     Supabase. Đừng đưa email thật vào file này nếu bạn commit nó lên GitHub.
--  4. Dữ liệu của bảng club_access_config.admin_emails là nguồn quyền quản trị duy nhất ở
--     phía CSDL. Biến VITE_ADMIN_EMAILS (nếu còn dùng) bị đóng gói vào JavaScript công khai,
--     nên chỉ nên để trống hoặc chỉ giữ một email dự phòng.
--  5. Hoàn tác nhanh khi gặp lỗi: tắt RLS bằng `alter table public.<ten_bang> disable row
--     level security;` và trả quyền đọc cột bằng `grant select on public.org_members to anon,
--     authenticated;`.
--
-- Giả định về cấu trúc bảng (khớp với mã nguồn hiện tại):
--   club_settings(id text pk, config jsonb, updated_at timestamptz)
--   club_access_config(id text pk, admin_emails jsonb | text[], member_access_list jsonb, updated_at)
--   club_internal_data(id text pk, internal_tasks jsonb, internal_announcements jsonb, updated_at)
--   campaigns, club_schedule, org_members, transactions
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Hàm hỗ trợ
-- ---------------------------------------------------------------------

-- Email của người đang đăng nhập (đã chuẩn hóa chữ thường), chuỗi rỗng nếu chưa đăng nhập.
create or replace function public.current_email()
returns text
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- Người dùng có nằm trong danh sách quản trị viên không.
-- to_jsonb() giúp hàm chạy được cả khi cột admin_emails là jsonb lẫn text[].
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

-- Người dùng là quản trị viên hoặc có tên trong danh sách cấp quyền thành viên.
create or replace function public.is_club_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_club_admin()
      or exists (
        select 1
        from public.club_access_config c,
             lateral jsonb_array_elements(coalesce(to_jsonb(c.member_access_list), '[]'::jsonb)) as m(item)
        where c.id = 'default'
          and public.current_email() <> ''
          and lower(coalesce(m.item ->> 'email', '')) = public.current_email()
      )
$$;

revoke all on function public.is_club_admin() from public;
revoke all on function public.is_club_member() from public;
grant execute on function public.is_club_admin() to anon, authenticated;
grant execute on function public.is_club_member() to anon, authenticated;


-- ---------------------------------------------------------------------
-- 2. Tạo bản ghi quản trị ban đầu (chạy một lần, sửa email trong SQL Editor)
--    Nếu cột admin_emails là text[], đổi thành: array['ADMIN_EMAIL_1@example.com']
-- ---------------------------------------------------------------------
insert into public.club_access_config (id, admin_emails, member_access_list)
values ('default', '["ADMIN_EMAIL_1@example.com"]'::jsonb, '[]'::jsonb)
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
-- 3. Dữ liệu công khai: ai cũng đọc được, chỉ quản trị viên được ghi
-- ---------------------------------------------------------------------
alter table public.club_settings enable row level security;
drop policy if exists club_settings_read on public.club_settings;
drop policy if exists club_settings_admin_write on public.club_settings;
create policy club_settings_read on public.club_settings
  for select to anon, authenticated using (true);
create policy club_settings_admin_write on public.club_settings
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

alter table public.campaigns enable row level security;
drop policy if exists campaigns_read on public.campaigns;
drop policy if exists campaigns_admin_write on public.campaigns;
create policy campaigns_read on public.campaigns
  for select to anon, authenticated using (true);
create policy campaigns_admin_write on public.campaigns
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

alter table public.club_schedule enable row level security;
drop policy if exists club_schedule_read on public.club_schedule;
drop policy if exists club_schedule_admin_write on public.club_schedule;
create policy club_schedule_read on public.club_schedule
  for select to anon, authenticated using (true);
create policy club_schedule_admin_write on public.club_schedule
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

-- Bảng giao dịch: công khai để đọc. Việc ghi do hàm /api/sync-statement thực hiện bằng
-- service role (bỏ qua RLS), vì vậy không cần cấp quyền ghi cho trình duyệt.
alter table public.transactions enable row level security;
drop policy if exists transactions_read on public.transactions;
create policy transactions_read on public.transactions
  for select to anon, authenticated using (true);


-- ---------------------------------------------------------------------
-- 4. Danh sách nhân sự: công khai các cột hồ sơ, khóa mã số học sinh
-- ---------------------------------------------------------------------
alter table public.org_members enable row level security;
drop policy if exists org_members_read on public.org_members;
drop policy if exists org_members_admin_write on public.org_members;

-- Hồ sơ được đặt ở chế độ công khai (is_public khác false) thì ai cũng xem được.
-- Thành viên câu lạc bộ xem được tất cả. Cần cột is_public:
--   alter table public.org_members add column if not exists is_public boolean default true;
create policy org_members_read on public.org_members
  for select to anon, authenticated
  using (is_public is distinct from false or public.is_club_member());
create policy org_members_admin_write on public.org_members
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

-- Khóa quyền đọc cột student_id với trình duyệt. Các cột còn lại vẫn đọc được như cũ.
-- Nếu bảng của bạn có thêm cột khác cần hiển thị, hãy thêm tên cột vào danh sách grant.
revoke select on public.org_members from anon, authenticated;
grant select (
  id, department, role, secondary_role, full_name, grade_school,
  avatar_url, bio, achievements, facebook_url, tiktok_url, is_public
) on public.org_members to anon, authenticated;

-- Thành viên đã đăng nhập lấy mã số học sinh qua hàm này (khớp với App.jsx).
create or replace function public.org_member_student_ids()
returns table (id text, student_id text)
language sql
stable
security definer
set search_path = public
as $$
  select m.id::text, m.student_id::text
  from public.org_members m
  where public.is_club_member()
$$;

revoke all on function public.org_member_student_ids() from public;
grant execute on function public.org_member_student_ids() to authenticated;


-- ---------------------------------------------------------------------
-- 5. Dữ liệu nội bộ: chỉ thành viên đọc, chỉ quản trị viên ghi cấu hình quyền
-- ---------------------------------------------------------------------
alter table public.club_access_config enable row level security;
drop policy if exists club_access_read on public.club_access_config;
drop policy if exists club_access_admin_write on public.club_access_config;
create policy club_access_read on public.club_access_config
  for select to authenticated using (public.is_club_member());
create policy club_access_admin_write on public.club_access_config
  for all to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());

alter table public.club_internal_data enable row level security;
drop policy if exists club_internal_read on public.club_internal_data;
drop policy if exists club_internal_write on public.club_internal_data;
create policy club_internal_read on public.club_internal_data
  for select to authenticated using (public.is_club_member());
-- Trưởng ban và thành viên cập nhật công việc từ giao diện nên cho phép mọi thành viên ghi.
-- Muốn chặt hơn, đổi is_club_member() thành is_club_admin() ở hai dòng dưới.
create policy club_internal_write on public.club_internal_data
  for all to authenticated
  using (public.is_club_member()) with check (public.is_club_member());


-- ---------------------------------------------------------------------
-- 6. Việc cần làm trong bảng điều khiển Supabase (không viết được bằng SQL)
--  - Authentication > Providers > Email: bật "Confirm email".
--  - Cân nhắc tắt "Allow new users to sign up" rồi mời thành viên qua email. Nếu để mở đăng ký,
--    người lạ vẫn tạo được tài khoản nhưng sẽ không đọc được dữ liệu nội bộ nhờ các chính
--    sách ở trên.
--  - Authentication > URL Configuration: chỉ để đúng tên miền website trong Site URL và Redirect URLs.
--  - Settings > API: giữ service_role chỉ ở biến môi trường của Vercel, không dùng tiền tố VITE_.
-- ---------------------------------------------------------------------
