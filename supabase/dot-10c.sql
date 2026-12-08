-- =====================================================================
-- IGNISIA PTNK — Đợt 10c: Đăng ký nhận bản tin (chạy SAU dot-10.sql; chạy lại nhiều lần an toàn)
--   * Khách và thành viên đăng ký bằng email (RPC newsletter_subscribe), hủy bằng mã riêng (newsletter_unsubscribe).
--   * Danh sách email CHỈ Ban Điều hành / Ban Dev đọc, xuất và xóa được. Không ai khác đọc được (kể cả đã đăng nhập).
--   * Web KHÔNG tự gửi thư: Ban Điều hành tự gửi (BCC) và gắn liên kết hủy dạng  https://<tên miền>/?huy-ban-tin=<mã>.
-- Hoàn tác: supabase/dot-10c-rollback.sql
-- =====================================================================
begin;

create table if not exists public.newsletter_subscribers (
  id              uuid primary key default gen_random_uuid(),
  email           text not null check (char_length(email) between 5 and 254 and email = lower(btrim(email))),
  lang            text not null default 'vi' check (lang in ('vi', 'en', 'zh')),
  unsub_token     uuid not null default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  unsubscribed_at timestamptz
);
create unique index if not exists newsletter_email_uidx on public.newsletter_subscribers (email);
create unique index if not exists newsletter_token_uidx on public.newsletter_subscribers (unsub_token);
create index if not exists newsletter_created_idx on public.newsletter_subscribers (created_at desc);

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;

drop policy if exists newsletter_admin_read on public.newsletter_subscribers;
create policy newsletter_admin_read on public.newsletter_subscribers for select to authenticated using (public.is_club_admin());
drop policy if exists newsletter_admin_delete on public.newsletter_subscribers;
create policy newsletter_admin_delete on public.newsletter_subscribers for delete to authenticated using (public.is_club_admin());

-- Đăng ký: kiểm tra định dạng email, chặn gửi dồn dập (tối đa 120 lượt mỗi giờ cho cả web), đăng ký lại sau khi đã hủy thì bật lại.
-- Luôn trả về 'ok' dù email đã có, để không ai dò được email nào đã đăng ký.
create or replace function public.newsletter_subscribe(p_email text, p_lang text default 'vi')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  l text := case when p_lang in ('vi', 'en', 'zh') then p_lang else 'vi' end;
begin
  if char_length(e) not between 5 and 254 or e !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'invalid_email';
  end if;
  if (select count(*) from public.newsletter_subscribers where created_at > now() - interval '1 hour') >= 120 then
    raise exception 'too_many';
  end if;
  insert into public.newsletter_subscribers (email, lang) values (e, l)
  on conflict (email) do update set unsubscribed_at = null, lang = excluded.lang
  where public.newsletter_subscribers.unsubscribed_at is not null;
  return 'ok';
end;
$$;
revoke all on function public.newsletter_subscribe(text, text) from public;
grant execute on function public.newsletter_subscribe(text, text) to anon, authenticated;

-- Hủy: cần đúng mã riêng trong liên kết của thư, nên không ai hủy hộ người khác được.
create or replace function public.newsletter_unsubscribe(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.newsletter_subscribers set unsubscribed_at = now() where unsub_token = p_token and unsubscribed_at is null;
  return found;
end;
$$;
revoke all on function public.newsletter_unsubscribe(uuid) from public;
grant execute on function public.newsletter_unsubscribe(uuid) to anon, authenticated;

commit;
