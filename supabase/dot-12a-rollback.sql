-- Đợt 12A: Hoàn tác dữ liệu seed của supabase/dot-12a-bot-knowledge.sql
-- Lưu ý: Không drop cột sponsors / tier_badge / campaigns để tránh mất dữ liệu đã lưu trên production.

begin;

delete from public.bot_notes
where id in (
  md5('dot12a-sponsors-partners-verified')::uuid,
  md5('dot12a-springlebell-wrapped-details')::uuid,
  md5('dot12a-thoi-nien-khieu-30-nam')::uuid
);

commit;