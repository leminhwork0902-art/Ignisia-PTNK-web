-- =====================================================================
-- IGNISIA PTNK - Đợt 12e: giới hạn tốc độ dùng chung cho api/chat.js và api/translate.js
-- Chạy SAU dot-10.sql. Chạy lại nhiều lần an toàn.
--   * Trước đây mỗi bản chạy serverless tự đếm trong bộ nhớ nên người dùng bị đếm lại từ đầu khi Vercel mở bản chạy mới.
--     Bảng này đếm chung cho mọi bản chạy: cửa sổ cố định (mặc định 60 giây) theo từng "bucket".
--   * KHÔNG dùng khóa service_role (api/chat.js không bao giờ được cầm khóa này). Máy chủ gọi bằng khóa anon như hàm chat_quota_take.
--   * bucket chỉ nhận dạng  chat:<mã băm ẩn danh>  (ai cũng gọi được, giống chat_quota_take)  hoặc  translate:<mã tài khoản>
--     (bắt buộc đã đăng nhập và đúng mã của chính mình, nên không ai khóa nhầm được người khác).
--   * Số lượt tối đa 600, cửa sổ tối đa 600 giây. Mỗi lần gọi dọn tối đa 100 dòng cũ hơn 15 phút nên bảng không phình ra.
--   * Nếu hàm chưa cài hoặc Supabase lỗi, máy chủ web tự quay về bộ đếm trong bộ nhớ như cũ (không làm chat ngừng chạy).
-- Hoàn tác: supabase/dot-12e-rate-limit-rollback.sql
-- =====================================================================
begin;

create table if not exists public.rate_limit_hits (
  bucket       text        not null check (char_length(bucket) between 3 and 100),
  window_start timestamptz not null,
  n            integer     not null default 0,
  primary key (bucket, window_start)
);
create index if not exists rate_limit_hits_window_idx on public.rate_limit_hits (window_start);
alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from anon, authenticated;

create or replace function public.rate_limit_hit(p_bucket text, p_limit integer default 15, p_window_seconds integer default 60)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit  integer := least(greatest(coalesce(p_limit, 15), 1), 600);
  v_window integer := least(greatest(coalesce(p_window_seconds, 60), 1), 600);
  v_start  timestamptz;
  v_n      integer;
begin
  if p_bucket is null or p_bucket !~ '^(chat|translate):[A-Za-z0-9_.:-]{1,80}$' then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_bucket like 'translate:%' and (auth.uid() is null or p_bucket <> 'translate:' || auth.uid()::text) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  v_start := to_timestamp(floor(extract(epoch from now()) / v_window) * v_window);

  insert into public.rate_limit_hits as h (bucket, window_start, n) values (p_bucket, v_start, 1)
    on conflict (bucket, window_start) do update set n = h.n + 1
    returning h.n into v_n;

  delete from public.rate_limit_hits
   where ctid in (select ctid from public.rate_limit_hits where window_start < now() - interval '15 minutes' limit 100);

  return jsonb_build_object(
    'allowed', v_n <= v_limit,
    'count', v_n,
    'limit', v_limit,
    'retry_after', greatest(1, ceil(extract(epoch from (v_start + make_interval(secs => v_window) - now())))::integer)
  );
end;
$$;
revoke all on function public.rate_limit_hit(text, integer, integer) from public;
grant execute on function public.rate_limit_hit(text, integer, integer) to anon, authenticated;

commit;
