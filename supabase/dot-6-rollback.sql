-- =====================================================================
-- IGNISIA PTNK - HOÀN TÁC ĐỢT 6 (chỉ chạy khi cần quay lại trước đợt 6)
-- CẢNH BÁO: xóa các bảng mới (task, bài nộp, bảng tin Nội bộ MỚI, đề xuất, đăng ký hỗ trợ).
-- Dữ liệu Nội bộ cũ vẫn còn nguyên trong club_internal_data nên bản web cũ chạy lại bình thường.
-- Chạy xong, hãy đưa web về bản code trước đợt 6 (git checkout nhánh cũ).
-- =====================================================================
begin;

drop function if exists public.my_volunteer_history();
drop function if exists public.admin_confirm_signup(uuid, text, integer);
drop function if exists public.campaign_signup_count(text);
drop function if exists public.cancel_signup(text);
drop function if exists public.signup_campaign(text, text, text);
drop table if exists public.campaign_signups;

drop function if exists public.member_badges(uuid[]);
drop function if exists public.update_my_member_card(jsonb);
drop function if exists public.my_member_card();
drop function if exists public.org_members_linked();
drop function if exists public.admin_org_member_emails();
drop index if exists public.org_members_email_idx;
alter table public.org_members drop column if exists email;

drop policy if exists social_posts_member_submit on public.social_posts;
drop policy if exists social_posts_member_read_own on public.social_posts;
drop policy if exists social_posts_member_delete_own on public.social_posts;
delete from public.social_posts where status = 'pending';

drop function if exists public.review_proposal(uuid, text, text);
drop function if exists public.submit_proposal(text, text, text, jsonb);
drop table if exists public.proposals;

drop function if exists public.toggle_announcement_like(text);
drop trigger if exists club_ann_guard on public.club_announcements;
drop function if exists public.club_ann_guard();
drop table if exists public.club_announcements;

drop function if exists public.review_task_submission(uuid, text, text, integer);
drop function if exists public.submit_task_work(text, text, text);
drop function if exists public._my_display_name();
drop table if exists public.task_submissions;
drop function if exists public.set_task_progress(text, text, jsonb);
drop trigger if exists club_tasks_stamp on public.club_tasks;
drop function if exists public.club_tasks_stamp();
drop table if exists public.club_tasks;

-- Điểm 'task' và 'activity' đã cộng thì xóa trước khi thu hẹp danh sách loại điểm.
delete from public.contribution_points where kind in ('task', 'activity');
drop index if exists public.contribution_points_ref_once;
alter table public.contribution_points drop constraint if exists contribution_points_kind_check;
alter table public.contribution_points
  add constraint contribution_points_kind_check check (kind in ('login', 'donation', 'manual'));

delete from public.comments where target_type = 'task';
alter table public.comments drop constraint if exists comments_target_type_check;
alter table public.comments
  add constraint comments_target_type_check check (target_type in ('campaign', 'social_post', 'internal_post'));

drop function if exists public.in_my_dept(text);
drop function if exists public.can_manage_dept(text);
drop function if exists public.is_club_lead();
drop function if exists public.my_department();
drop function if exists public._my_member_item();
drop function if exists public._try_date(text);

commit;
