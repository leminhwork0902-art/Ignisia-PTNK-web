-- =====================================================================
-- IGNISIA PTNK - HOÀN TÁC ĐỢT 7 (chỉ chạy khi cần quay lại trước đợt 7)
-- CẢNH BÁO: xóa toàn bộ NHẬT KÝ làm việc của task (bảng task_audit_log). Task, bài nộp và điểm không bị ảnh hưởng.
-- Web bản mới vẫn chạy bình thường sau khi hoàn tác: khung "Làm task / Nộp task" tự ẩn phần nhật ký.
-- =====================================================================
begin;

drop trigger if exists task_audit_on_docs on public.club_tasks;
drop trigger if exists task_audit_on_submission on public.task_submissions;
drop function if exists public.task_audit_on_docs();
drop function if exists public.task_audit_on_submission();
drop function if exists public._task_doc_links(text, jsonb);
drop function if exists public.log_task_event(text, text, text, text, integer, boolean, text);
drop table if exists public.task_audit_log;

commit;
