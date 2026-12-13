-- =====================================================================
-- IGNISIA PTNK - Đợt 12c: Bé Lửa gửi câu hỏi về cho CLB + xem hạn mức hỏi AI
-- Chạy SAU dot-10.sql (cần public.is_club_admin, public.is_club_member, bảng chat_usage). Chạy lại nhiều lần an toàn.
--   * Khi Bé Lửa chưa trả lời được, người dùng bấm "Gửi câu hỏi cho CLB". Câu hỏi lưu vào bảng club_questions.
--   * Chỉ Ban Điều hành / Ban Dev đọc được. Không ai khác đọc trực tiếp bảng được.
--   * Cách liên hệ (email hoặc số điện thoại) là tùy chọn, và chỉ được lưu khi người gửi tích đồng ý.
--   * Chặn gửi dồn dập: tối đa 30 câu mỗi giờ cho cả web và 5 câu mỗi ngày cho cùng một cách liên hệ.
--   * chat_quota_peek: xem còn bao nhiêu lượt hỏi AI hôm nay mà KHÔNG trừ lượt.
-- Hoàn tác: supabase/dot-12c-bot-questions-rollback.sql
-- =====================================================================
begin;

create table if not exists public.club_questions (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  question    text not null check (char_length(question) between 3 and 500),
  contact     text check (contact is null or char_length(contact) between 5 and 254),
  lang        text not null default 'vi' check (lang in ('vi', 'en', 'zh')),
  status      text not null default 'new' check (status in ('new', 'answered', 'added_to_faq', 'spam')),
  note        text check (note is null or char_length(note) <= 500)
);
create index if not exists club_questions_created_idx on public.club_questions (created_at desc);
create index if not exists club_questions_contact_idx on public.club_questions (contact, created_at desc);

alter table public.club_questions enable row level security;
revoke all on public.club_questions from anon, authenticated;
grant select, update, delete on public.club_questions to authenticated;

drop policy if exists club_questions_admin_read on public.club_questions;
create policy club_questions_admin_read on public.club_questions for select to authenticated using (public.is_club_admin());
drop policy if exists club_questions_admin_update on public.club_questions;
create policy club_questions_admin_update on public.club_questions for update to authenticated using (public.is_club_admin()) with check (public.is_club_admin());
drop policy if exists club_questions_admin_delete on public.club_questions;
create policy club_questions_admin_delete on public.club_questions for delete to authenticated using (public.is_club_admin());

-- Xóa câu hỏi cũ hơn 180 ngày để không giữ thông tin liên hệ lâu hơn cần thiết (mỗi lần có câu mới thì dọn tối đa 50 dòng).
create or replace function public.club_questions_purge()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.club_questions where id in
    (select id from public.club_questions where created_at < now() - interval '180 days' order by created_at limit 50);
  return null;
end;
$$;
drop trigger if exists club_questions_purge_trg on public.club_questions;
create trigger club_questions_purge_trg after insert on public.club_questions for each statement execute function public.club_questions_purge();

create or replace function public.club_question_submit(p jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_q       text := btrim(coalesce(p->>'question', ''));
  v_contact text := nullif(lower(btrim(coalesce(p->>'contact', ''))), '');
  v_lang    text := case when p->>'lang' in ('vi', 'en', 'zh') then p->>'lang' else 'vi' end;
begin
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'invalid_input'; end if;
  if char_length(v_q) not between 3 and 500 then raise exception 'invalid_input'; end if;
  -- Ô "bẫy" ẩn: người thật không điền.
  if nullif(btrim(coalesce(p->>'website', '')), '') is not null then raise exception 'invalid_input'; end if;
  if v_contact is not null then
    if (p->>'consent') is distinct from 'true' then raise exception 'no_consent'; end if;
    if v_contact ~ '@' then
      if v_contact !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then raise exception 'invalid_contact'; end if;
    else
      v_contact := regexp_replace(v_contact, '[^0-9+]', '', 'g');
      if char_length(v_contact) not between 8 and 15 then raise exception 'invalid_contact'; end if;
    end if;
  end if;

  if (select count(*) from public.club_questions where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too_many';
  end if;
  if v_contact is not null and (select count(*) from public.club_questions where contact = v_contact and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too_many';
  end if;

  insert into public.club_questions (question, contact, lang) values (left(v_q, 500), v_contact, v_lang);
  return 'ok';
end;
$$;
revoke all on function public.club_question_submit(jsonb) from public;
grant execute on function public.club_question_submit(jsonb) to anon, authenticated;

-- Xem hạn mức hôm nay mà không trừ lượt. Cùng cách tính với chat_quota_take.
create or replace function public.chat_quota_peek(p_guest_key text default '', p_guest_limit integer default 15, p_member_limit integer default 40)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  uid uuid := auth.uid();
  is_mem boolean := public.is_club_member();
  who text;
  lim integer;
  used integer;
begin
  lim := case when uid is not null and is_mem then least(greatest(coalesce(p_member_limit, 40), 1), 300)
              else least(greatest(coalesce(p_guest_limit, 15), 1), 100) end;
  who := case when uid is not null then 'u:' || uid::text else 'g:' || left(coalesce(nullif(p_guest_key, ''), 'unknown'), 64) end;
  select n into used from public.chat_usage where day = d and actor = who;
  return jsonb_build_object('used', coalesce(used, 0), 'limit', lim, 'member', (uid is not null and is_mem));
end;
$$;
revoke all on function public.chat_quota_peek(text, integer, integer) from public;
grant execute on function public.chat_quota_peek(text, integer, integer) to anon, authenticated;

commit;
