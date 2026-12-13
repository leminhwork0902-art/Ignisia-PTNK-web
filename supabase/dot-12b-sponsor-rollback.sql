-- Hoàn tác dot-12b-sponsor.sql: xóa hàm và bảng lời nhắn của nhà tài trợ (dữ liệu trong bảng mất theo, hãy xuất CSV trước).
begin;
drop function if exists public.sponsor_inquiry_submit(jsonb);
drop table if exists public.sponsor_inquiries;
commit;
