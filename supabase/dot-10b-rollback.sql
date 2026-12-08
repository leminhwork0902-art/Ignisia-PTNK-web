-- Hoàn tác dot-10b.sql (xóa Q&A và nhật ký chiến dịch; trả follows về chỉ 'user' / 'club'; trả chính sách thông báo về công khai).
begin;
drop trigger if exists notice_follow_trg on public.follows;
drop function if exists public.notice_on_follow();
drop trigger if exists notice_qna_trg on public.campaign_qna;
drop function if exists public.notice_on_qna_answer();
drop trigger if exists notice_campaign_update_trg on public.campaign_updates;
drop function if exists public.notice_on_campaign_update();
drop table if exists public.campaign_qna;
drop function if exists public.campaign_qna_guard();
drop table if exists public.campaign_updates;
delete from public.follows where target_type = 'campaign';
alter table public.follows drop constraint if exists follows_target_type_check;
alter table public.follows add constraint follows_target_type_check check (target_type in ('user', 'club'));
drop function if exists public.follow_count(text, text);
drop policy if exists site_notices_read on public.site_notices;
create policy site_notices_read on public.site_notices for select to anon, authenticated using (true);
create or replace function public.toggle_follow(p_type text, p_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_type not in ('user', 'club') then raise exception 'invalid_target'; end if;
  if p_type = 'user' and p_id = uid::text then raise exception 'cannot_follow_self'; end if;
  if exists (select 1 from public.follows where follower_id = uid and target_type = p_type and target_id = p_id) then
    delete from public.follows where follower_id = uid and target_type = p_type and target_id = p_id;
    return false;
  end if;
  insert into public.follows (follower_id, target_type, target_id) values (uid, p_type, p_id);
  return true;
end; $$;
commit;
notify pgrst, 'reload schema';
