-- =====================================================================
-- IGNISIA PTNK: dọn email quản trị GIỮ CHỖ (ADMIN_EMAIL_1@example.com) khỏi CSDL
--
-- Vì sao: file security.sql tạo sẵn một dòng quản trị có email giả để bạn thay bằng email thật.
-- Nếu email giả còn nằm trong danh sách thì (1) kiểm tra TOTP ở dot-2-aal2-check.sql sẽ luôn báo
-- has_totp = false cho nó, khiến bạn không thể chạy dot-2-aal2.sql; (2) danh sách quản trị có
-- một địa chỉ không ai dùng được, dễ gây nhầm lẫn.
--
-- An toàn:
--   - Chỉ xóa email có dạng ADMIN_EMAIL_<số>@example.com (không phân biệt hoa thường).
--   - KHÔNG xóa nếu sau khi xóa sẽ không còn quản trị viên nào (tránh tự khóa mình ra ngoài).
--     Khi đó hãy thêm email thật của bạn vào danh sách trước rồi chạy lại.
--   - Không đụng tới danh sách thành viên hay bất kỳ bảng nào khác. Chạy lại nhiều lần vẫn an toàn.
--   - Chạy được cả khi cột admin_emails là jsonb hoặc text[].
--
-- Cách chạy: Supabase > SQL Editor > New query > dán toàn bộ > Run. Đọc dòng thông báo ở tab Results/Messages.
-- Sau đó chạy lại dot-2-aal2-check.sql để xem còn ai chưa bật TOTP.
-- =====================================================================
do $$
declare
  col_type text;
  v_ph     int;
  v_other  int;
  pat      constant text := '^admin_email_[0-9]+@example\.com$';
begin
  select data_type into col_type
    from information_schema.columns
   where table_schema = 'public' and table_name = 'club_access_config' and column_name = 'admin_emails';

  if col_type is null then
    raise notice 'Không thấy cột admin_emails trong public.club_access_config. Không làm gì.';
    return;
  end if;

  select count(*) filter (where lower(btrim(e)) ~ pat),
         count(*) filter (where lower(btrim(e)) !~ pat and btrim(e) <> '')
    into v_ph, v_other
    from public.club_access_config c,
         lateral jsonb_array_elements_text(coalesce(to_jsonb(c.admin_emails), '[]'::jsonb)) as t(e)
   where c.id = 'default';

  if v_ph = 0 then
    raise notice 'Không có email giữ chỗ trong danh sách quản trị. Không cần dọn.';
    return;
  end if;

  if v_other = 0 then
    raise notice 'CHƯA XÓA: danh sách quản trị chỉ có email giữ chỗ. Hãy thêm email thật của bạn vào club_access_config.admin_emails trước, rồi chạy lại file này.';
    return;
  end if;

  if col_type = 'jsonb' then
    update public.club_access_config c
       set admin_emails = (
             select coalesce(jsonb_agg(t.e), '[]'::jsonb)
               from jsonb_array_elements_text(coalesce(c.admin_emails, '[]'::jsonb)) as t(e)
              where lower(btrim(t.e)) !~ pat
           )
     where c.id = 'default';
  else
    update public.club_access_config c
       set admin_emails = array(
             select t.e
               from unnest(c.admin_emails) as t(e)
              where lower(btrim(t.e)) !~ pat
           )
     where c.id = 'default';
  end if;

  raise notice 'Đã xóa % email giữ chỗ. Còn % quản trị viên thật.', v_ph, v_other;
end $$;

-- KIỂM TRA (tùy chọn): xem danh sách quản trị hiện tại
--   select admin_emails from public.club_access_config where id = 'default';