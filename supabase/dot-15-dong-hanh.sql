-- =====================================================================
-- IGNISIA PTNK - Đợt 15 (chạy SAU dot-10b.sql; chạy lại nhiều lần an toàn)
--   1. Trang đồng hành gây quỹ của từng người (companions): mỗi trang có mã riêng DHxxxxxx để cộng tiền theo người kêu gọi
--   2. Đếm lượt quan tâm sự kiện (event_interests)
-- Cách chạy: Supabase, SQL Editor, New query, dán nguyên tệp rồi bấm Run. Nên thử trên dự án Supabase riêng trước.
-- Không đụng tới: transactions (chỉ đọc), điểm đóng góp, mã IGN, đồng bộ sao kê. Không thêm trigger nào trên transactions.
-- Riêng tư: lời kêu gọi chỉ hiện công khai sau khi Ban Điều hành duyệt; sửa lại thì phải duyệt lại.
--           Lượt quan tâm chỉ trả con số, không trả danh sách người.
-- Hoàn tác: supabase/dot-15-rollback.sql (xóa hai bảng này)
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Trang đồng hành
-- ---------------------------------------------------------------------
create table if not exists public.companions (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^DH[0-9A-F]{6}$'),
  owner       uuid not null references auth.users(id) on delete cascade,
  owner_name  text not null default '' check (char_length(owner_name) <= 60),
  campaign_id text not null default '' check (char_length(campaign_id) <= 120), -- '' là Quỹ chung
  goal        bigint check (goal is null or goal between 10000 and 999999999999),
  message     text not null check (char_length(message) between 10 and 400),
  status      text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (owner, campaign_id)
);
create index if not exists companions_status_idx on public.companions (status, created_at desc);

alter table public.companions enable row level security;
drop policy if exists companions_read   on public.companions;
drop policy if exists companions_admin  on public.companions;
drop policy if exists companions_delete on public.companions;
create policy companions_read on public.companions for select to authenticated
  using (owner = auth.uid() or public.is_club_admin());
create policy companions_admin on public.companions for update to authenticated
  using (public.is_club_admin()) with check (public.is_club_admin());
create policy companions_delete on public.companions for delete to authenticated
  using (owner = auth.uid() or public.is_club_admin());
revoke all on public.companions from anon, authenticated;
grant select, delete on public.companions to authenticated;
grant update (status) on public.companions to authenticated;
drop trigger if exists audit_row_trg on public.companions;
create trigger audit_row_trg after update or delete on public.companions for each row execute function public.audit_row('id');

-- Tạo hoặc sửa trang của mình. Mỗi người một trang cho mỗi chiến dịch; mã giữ nguyên khi sửa để tiền đã nhận không mất chỗ.
create or replace function public.save_companion(p_campaign text, p_goal bigint, p_message text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid  uuid := auth.uid();
  camp text := btrim(coalesce(p_campaign, ''));
  msg  text := btrim(coalesce(p_message, ''));
  nm   text;
  cd   text;
  row_ public.companions;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if char_length(msg) not between 10 and 400 then raise exception 'invalid_message'; end if;
  if p_goal is not null and p_goal not between 10000 and 999999999999 then raise exception 'invalid_goal'; end if;
  if camp <> '' and not exists (select 1 from public.campaigns c where c.id::text = camp) then raise exception 'invalid_campaign'; end if;
  perform pg_advisory_xact_lock(hashtext('companions:' || uid::text));

  select left(coalesce(nullif(btrim(p.display_name), ''), 'Người đồng hành'), 60) into nm from public.profiles p where p.user_id = uid;
  nm := coalesce(nm, 'Người đồng hành');

  update public.companions
     set goal = p_goal, message = msg, owner_name = nm, status = 'pending', updated_at = now()
   where owner = uid and campaign_id = camp
  returning * into row_;

  if row_.id is null then
    if (select count(*) from public.companions where owner = uid) >= 10 then raise exception 'too_many_companions'; end if;
    loop
      cd := 'DH' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
      exit when not exists (select 1 from public.companions where code = cd);
    end loop;
    insert into public.companions (code, owner, owner_name, campaign_id, goal, message)
    values (cd, uid, nm, camp, p_goal, msg)
    returning * into row_;
  end if;
  return jsonb_build_object('code', row_.code, 'status', row_.status);
end;
$$;
revoke all on function public.save_companion(text, bigint, text) from public, anon, authenticated;
grant execute on function public.save_companion(text, bigint, text) to authenticated;

-- Danh sách trang kèm số tiền đã nhận. Khách chỉ thấy trang đã duyệt; chủ trang thấy thêm trang của mình.
-- Một giao dịch chỉ tính cho mã DH đầu tiên có thật trong nội dung chuyển khoản.
create or replace function public.companion_list(
  p_code text default null,
  p_campaign text default null,
  p_mine boolean default false,
  p_limit integer default 12
)
returns table (id uuid, code text, owner_name text, campaign_id text, goal bigint, message text, status text, raised numeric, gifts integer, mine boolean)
language sql
stable
security definer
set search_path = public
as $$
  with tx as (
    select t.amount, upper(regexp_replace(coalesce(t.note, ''), '[^A-Za-z0-9]', '', 'g')) as glued
      from public.transactions t
     where upper(coalesce(t.tx_type, '')) = 'IN' and t.amount > 0
  ), hits as (
    select tx.amount,
           (select c.code
              from regexp_matches(tx.glued, 'DH[0-9A-F]{6}', 'g') with ordinality as m(found, pos)
              join public.companions c on c.code = m.found[1]
             order by m.pos
             limit 1) as hit
      from tx
     where tx.glued ~ 'DH[0-9A-F]{6}'
  ), sums as (
    select hit, sum(amount) as raised, count(*)::int as gifts from hits where hit is not null group by hit
  )
  select c.id, c.code, c.owner_name, c.campaign_id, c.goal, c.message, c.status,
         coalesce(s.raised, 0)::numeric, coalesce(s.gifts, 0), coalesce(c.owner = auth.uid(), false)
    from public.companions c
    left join sums s on s.hit = c.code
   where (c.status = 'published' or c.owner = auth.uid())
     and (p_code is null or c.code = upper(p_code))
     and (p_campaign is null or c.campaign_id = p_campaign)
     and (case when coalesce(p_mine, false) then coalesce(c.owner = auth.uid(), false) else (p_code is not null or c.status = 'published') end)
   order by coalesce(s.raised, 0) desc, c.created_at desc
   limit least(greatest(coalesce(p_limit, 12), 1), 50)
$$;
revoke all on function public.companion_list(text, text, boolean, integer) from public, anon, authenticated;
grant execute on function public.companion_list(text, text, boolean, integer) to anon, authenticated;

-- Duyệt xong thì báo riêng cho chủ trang. Lỗi thông báo không bao giờ chặn việc duyệt.
create or replace function public.notice_on_companion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.status = 'published' and old.status is distinct from 'published' then
      insert into public.site_notices (kind, title, link, target_type, target_id)
      values ('update', jsonb_build_object('vi', 'Trang đồng hành của bạn đã được duyệt', 'en', 'Your fundraising page is approved', 'zh', '您的同行筹款页面已通过审核'),
              '/dong-hanh?ma=' || new.code, 'user', new.owner::text);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
drop trigger if exists notice_companion_trg on public.companions;
create trigger notice_companion_trg after update on public.companions for each row execute function public.notice_on_companion();

-- ---------------------------------------------------------------------
-- 2. Quan tâm sự kiện
-- ---------------------------------------------------------------------
create table if not exists public.event_interests (
  user_id    uuid not null references auth.users(id) on delete cascade,
  event_key  text not null check (event_key ~ '^[cs]-' and char_length(event_key) between 3 and 130),
  created_at timestamptz not null default now(),
  primary key (user_id, event_key)
);
create index if not exists event_interests_key_idx on public.event_interests (event_key);
alter table public.event_interests enable row level security;
-- Không có chính sách và không cấp quyền: bảng chỉ đi qua hai hàm dưới đây.
revoke all on public.event_interests from anon, authenticated;

create or replace function public.toggle_event_interest(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if coalesce(p_key, '') !~ '^[cs]-' or char_length(p_key) not between 3 and 130 then raise exception 'invalid_event'; end if;
  delete from public.event_interests where user_id = uid and event_key = p_key;
  if found then return false; end if;
  if (select count(*) from public.event_interests where user_id = uid) >= 300 then raise exception 'too_many_events'; end if;
  insert into public.event_interests (user_id, event_key) values (uid, p_key) on conflict do nothing;
  return true;
end;
$$;
revoke all on function public.toggle_event_interest(text) from public, anon, authenticated;
grant execute on function public.toggle_event_interest(text) to authenticated;

create or replace function public.event_interest_state()
returns table (event_key text, total integer, mine boolean)
language sql
stable
security definer
set search_path = public
as $$
  select e.event_key, count(*)::int, coalesce(bool_or(e.user_id = auth.uid()), false)
    from public.event_interests e
   group by e.event_key
   order by count(*) desc
   limit 1000
$$;
revoke all on function public.event_interest_state() from public, anon, authenticated;
grant execute on function public.event_interest_state() to anon, authenticated;

commit;

-- Báo cho API của Supabase đọc lại cấu trúc.
notify pgrst, 'reload schema';
