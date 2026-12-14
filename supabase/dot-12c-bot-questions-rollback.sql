-- Hoàn tác dot-12c-bot-questions.sql: xóa hàm, bộ dọn và bảng câu hỏi gửi CLB (dữ liệu trong bảng mất theo, hãy xuất CSV trước nếu cần).
begin;
drop function if exists public.club_question_submit(jsonb);
drop function if exists public.chat_quota_peek(text, integer, integer);
drop trigger if exists club_questions_purge_trg on public.club_questions;
drop function if exists public.club_questions_purge();
drop table if exists public.club_questions;
commit;
