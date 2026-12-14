-- =====================================================================
-- IGNISIA PTNK - Đợt 14: thu hồi quyền GHI của vai trò anon (khách chưa đăng nhập) ở 11 bảng
-- Chạy lúc nào cũng được, chạy lại nhiều lần an toàn. Không xóa hay sửa dữ liệu nào.
--   * Trước đây anon còn quyền INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ở các bảng bên dưới (mặc định của Supabase).
--     Hiện chưa ai lợi dụng được vì RLS không có chính sách nào cho anon ghi, nhưng đó là lớp bảo vệ DUY NHẤT. TRUNCATE còn
--     không chịu sự kiểm soát của RLS. Tệp này thu hồi các quyền đó để có hai lớp thay vì một.
--   * KHÔNG đụng tới quyền ĐỌC (SELECT) của anon, nên mọi thứ khách đang xem vẫn xem được y như cũ.
--   * KHÔNG đụng tới ba bảng cố ý cho khách gửi dữ liệu: chat_feedback, client_errors, push_subscriptions (chỉ INSERT).
--   * Bảng nào chưa có (môi trường thử nghiệm) thì bỏ qua, không báo lỗi.
-- Hoàn tác: supabase/dot-14-rollback.sql (cấp lại đúng các quyền cũ)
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
      execute format('revoke insert, update, delete, truncate, references, trigger on table public.%I from anon', t);
    end if;
  end loop;
end
$$;

commit;
