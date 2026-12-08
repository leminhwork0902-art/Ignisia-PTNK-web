-- =====================================================================
-- IGNISIA PTNK - HOÀN TÁC ĐỢT 10 (supabase/dot-10.sql)
--
-- CẢNH BÁO: file này XÓA các bảng mới của Đợt 10 cùng dữ liệu trong đó (nội dung đã sửa trên web, FAQ, hành trình, logo CLB,
-- phản hồi, nhật ký lỗi...). Nếu chỉ muốn tạm quay lại cách phân quyền cũ, chạy riêng PHẦN 1 (đến dấu "-- HẾT PHẦN 1").
-- Dữ liệu cũ của bạn (campaigns, transactions, social_posts, org_members, club_*...) KHÔNG bị đụng, trừ việc bỏ các trigger bổ sung.
-- Web vẫn chạy bình thường sau khi hoàn tác: các chỗ đọc bảng mới tự dùng nội dung gốc trong mã nguồn.
-- THỨ TỰ HOÀN TÁC: ngược với thứ tự chạy. Chạy dot-10c-rollback.sql, rồi dot-10b-rollback.sql, cuối cùng mới đến file này
-- (các bảng của 10b/10c còn dùng hàm stamp_updated() của Đợt 10 nên không thể bỏ hàm đó trước).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- PHẦN 1: trả is_club_admin() về định nghĩa trước khi chạy dot-10 (đã lưu trong _dot10_backup)
-- ---------------------------------------------------------------------
do $$
declare
  d text;
begin
  select def into d from public._dot10_backup where name = 'is_club_admin';
  if d is null then
    raise exception 'Không có bản sao lưu is_club_admin() trong _dot10_backup. Chạy lại supabase/security.sql (và dot-2-aal2.sql nếu đã bật TOTP) để dựng lại hàm.';
  end if;
  execute d;
end $$;
-- HẾT PHẦN 1

-- ---------------------------------------------------------------------
-- PHẦN 2: bỏ trigger bổ sung trên bảng cũ
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['campaigns', 'social_posts', 'org_members', 'club_schedule', 'transactions'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists trash_row_trg on public.%I', t);
    end if;
  end loop;
  foreach t in array array['org_members', 'club_settings', 'club_access_config'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists audit_sensitive_trg on public.%I', t);
    end if;
  end loop;
  if to_regclass('public.campaigns')    is not null then drop trigger if exists notice_campaign_trg on public.campaigns;    end if;
  if to_regclass('public.social_posts') is not null then drop trigger if exists notice_post_trg     on public.social_posts; end if;
end $$;

-- ---------------------------------------------------------------------
-- PHẦN 3: bỏ bảng và hàm mới
-- ---------------------------------------------------------------------
drop table if exists public.site_stats;
drop table if exists public.client_errors;
drop table if exists public.push_subscriptions;
drop table if exists public.site_notices;
drop table if exists public.journey_entries;
drop table if exists public.trusted_orgs;
drop table if exists public.chat_usage;
drop table if exists public.chat_feedback;
drop table if exists public.bot_notes;
drop table if exists public.faq;
drop table if exists public.site_content_history;
drop table if exists public.site_content_drafts;
drop table if exists public.site_content;
drop table if exists public.deleted_items;
drop table if exists public.admin_audit;


drop function if exists public.donor_board(text, integer);
drop function if exists public._mask_name(text);
drop function if exists public.assign_transaction_campaign(text, text);
drop function if exists public.stat_bump(text, text);
drop function if exists public.push_unsubscribe(text);
drop function if exists public.chat_quota_take(text, integer, integer);
drop function if exists public.restore_deleted_item(uuid);
drop function if exists public.my_edit_scope();
drop function if exists public.is_club_dev();
drop function if exists public.is_org_dev_email();
drop function if exists public.is_org_editor_email();
drop function if exists public.is_legacy_admin_email();

drop function if exists public.notice_on_campaign();
drop function if exists public.notice_on_post();
drop function if exists public.client_errors_guard();
drop function if exists public.chat_feedback_purge();
drop function if exists public.site_content_stamp();
drop function if exists public.stamp_updated();
drop function if exists public.audit_sensitive();
drop function if exists public.audit_row();
drop function if exists public.trash_row();

-- Cột ban phụ: giữ lại (chỉ là dữ liệu, vô hại). Muốn bỏ hẳn, bỏ dấu "--" ở dòng dưới:
-- alter table public.org_members drop column if exists secondary_department;

drop table if exists public._dot10_backup;

commit;

notify pgrst, 'reload schema';
