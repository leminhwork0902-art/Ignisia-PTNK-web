-- Hoàn tác đợt 10c (xóa danh sách đăng ký bản tin). Chạy cẩn thận: dữ liệu email đã thu sẽ mất.
begin;
drop function if exists public.newsletter_subscribe(text, text);
drop function if exists public.newsletter_unsubscribe(uuid);
drop table if exists public.newsletter_subscribers;
commit;
