-- Hoàn tác dot-15-dong-hanh.sql. CẢNH BÁO: xóa luôn mọi trang đồng hành và lượt quan tâm đã lưu.
-- Sao kê, điểm và tài khoản người dùng không bị đụng tới. Web tự lùi về cách cũ khi thiếu các hàm này.
begin;
drop function if exists public.event_interest_state();
drop function if exists public.toggle_event_interest(text);
drop table if exists public.event_interests;
drop function if exists public.companion_list(text, text, boolean, integer);
drop function if exists public.save_companion(text, bigint, text);
drop table if exists public.companions;
drop function if exists public.notice_on_companion();
commit;
notify pgrst, 'reload schema';
