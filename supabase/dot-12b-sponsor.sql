-- =====================================================================
-- IGNISIA PTNK - Đợt 12b: Biểu mẫu "Đồng hành cùng chúng mình" của trang Nhà tài trợ
-- Chạy SAU dot-10.sql (cần hàm public.is_club_admin). Chạy lại nhiều lần an toàn.
--   * Khách gửi biểu mẫu qua hàm sponsor_inquiry_submit. Không ai đọc trực tiếp bảng được, trừ Ban Điều hành / Ban Dev.
--   * Chặn gửi dồn dập: tối đa 20 lượt mỗi giờ cho cả web và 3 lượt mỗi ngày cho cùng một email.
--   * Web chỉ LƯU lời nhắn để Ban Điều hành liên hệ lại, không tự gửi thư.
-- Hoàn tác: supabase/dot-12b-sponsor-rollback.sql
-- =====================================================================
begin;

create table if not exists public.sponsor_inquiries (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  org          text not null check (char_length(org) between 2 and 120),
  contact_name text not null check (char_length(contact_name) between 2 and 80),
  email        text check (email is null or (char_length(email) between 5 and 254 and email = lower(btrim(email)))),
  phone        text check (phone is null or char_length(phone) between 8 and 20),
  kinds        text[] not null default '{}' check (kinds <@ array['cash', 'in_kind', 'venue', 'media', 'expertise', 'other']::text[]),
  budget       text not null default 'undecided' check (budget in ('under_5m', '5_20m', '20_50m', 'over_50m', 'undecided')),
  interest     text check (interest is null or char_length(interest) <= 200),
  timeframe    text check (timeframe is null or char_length(timeframe) <= 120),
  benefits     text check (benefits is null or char_length(benefits) <= 500),
  deck_url     text check (deck_url is null or (deck_url ~* '^https://' and char_length(deck_url) <= 300)),
  note         text check (note is null or char_length(note) <= 1500),
  lang         text not null default 'vi' check (lang in ('vi', 'en', 'zh')),
  status       text not null default 'new' check (status in ('new', 'contacted', 'done', 'spam')),
  constraint sponsor_inquiries_contact_chk check (email is not null or phone is not null)
);
create index if not exists sponsor_inquiries_created_idx on public.sponsor_inquiries (created_at desc);
create index if not exists sponsor_inquiries_email_idx on public.sponsor_inquiries (email, created_at desc);

alter table public.sponsor_inquiries enable row level security;
revoke all on public.sponsor_inquiries from anon, authenticated;
grant select, update, delete on public.sponsor_inquiries to authenticated;

drop policy if exists sponsor_inquiries_admin_read on public.sponsor_inquiries;
create policy sponsor_inquiries_admin_read on public.sponsor_inquiries for select to authenticated using (public.is_club_admin());
drop policy if exists sponsor_inquiries_admin_update on public.sponsor_inquiries;
create policy sponsor_inquiries_admin_update on public.sponsor_inquiries for update to authenticated using (public.is_club_admin()) with check (public.is_club_admin());
drop policy if exists sponsor_inquiries_admin_delete on public.sponsor_inquiries;
create policy sponsor_inquiries_admin_delete on public.sponsor_inquiries for delete to authenticated using (public.is_club_admin());

create or replace function public.sponsor_inquiry_submit(p jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org     text := btrim(coalesce(p->>'org', ''));
  v_name    text := btrim(coalesce(p->>'contact_name', ''));
  v_email   text := nullif(lower(btrim(coalesce(p->>'email', ''))), '');
  v_phone   text := nullif(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), '');
  v_kinds   text[] := '{}';
  v_budget  text := coalesce(nullif(p->>'budget', ''), 'undecided');
  v_deck    text := nullif(btrim(coalesce(p->>'deck_url', '')), '');
  v_lang    text := case when p->>'lang' in ('vi', 'en', 'zh') then p->>'lang' else 'vi' end;
begin
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'invalid_input'; end if;
  if (p->>'consent') is distinct from 'true' then raise exception 'no_consent'; end if;
  if char_length(v_org) not between 2 and 120 or char_length(v_name) not between 2 and 80 then raise exception 'invalid_input'; end if;
  if v_email is not null and (char_length(v_email) not between 5 and 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$') then raise exception 'invalid_contact'; end if;
  if v_phone is not null and char_length(v_phone) not between 8 and 20 then raise exception 'invalid_contact'; end if;
  if v_email is null and v_phone is null then raise exception 'invalid_contact'; end if;
  if v_budget not in ('under_5m', '5_20m', '20_50m', 'over_50m', 'undecided') then raise exception 'invalid_input'; end if;
  if v_deck is not null and (v_deck !~* '^https://' or char_length(v_deck) > 300) then raise exception 'invalid_input'; end if;
  if jsonb_typeof(p->'kinds') = 'array' then
    select coalesce(array_agg(distinct k), '{}') into v_kinds
    from jsonb_array_elements_text(p->'kinds') as t(k)
    where k in ('cash', 'in_kind', 'venue', 'media', 'expertise', 'other');
  end if;

  if (select count(*) from public.sponsor_inquiries where created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many';
  end if;
  if v_email is not null and (select count(*) from public.sponsor_inquiries where email = v_email and created_at > now() - interval '1 day') >= 3 then
    raise exception 'too_many';
  end if;

  insert into public.sponsor_inquiries (org, contact_name, email, phone, kinds, budget, interest, timeframe, benefits, deck_url, note, lang)
  values (
    v_org, v_name, v_email, v_phone, v_kinds, v_budget,
    left(nullif(btrim(coalesce(p->>'interest', '')), ''), 200),
    left(nullif(btrim(coalesce(p->>'timeframe', '')), ''), 120),
    left(nullif(btrim(coalesce(p->>'benefits', '')), ''), 500),
    v_deck,
    left(nullif(btrim(coalesce(p->>'note', '')), ''), 1500),
    v_lang
  );
  return 'ok';
end;
$$;
revoke all on function public.sponsor_inquiry_submit(jsonb) from public;
grant execute on function public.sponsor_inquiry_submit(jsonb) to anon, authenticated;

commit;
