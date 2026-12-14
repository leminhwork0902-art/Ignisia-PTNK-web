-- Hoàn tác dot-12e-rate-limit.sql: máy chủ web tự quay về bộ đếm trong bộ nhớ như trước.
begin;
drop function if exists public.rate_limit_hit(text, integer, integer);
drop table if exists public.rate_limit_hits;
commit;
