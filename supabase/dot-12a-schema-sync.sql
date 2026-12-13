-- Đợt 12A (Phần 2): Mở rộng cột metadata cho Nhà tài trợ & Chiến dịch đồng hành
-- Quy ước: cộng thêm (additive), chạy lại nhiều lần an toàn, không chứa PII.

begin;

-- 1. Thêm cột sponsors (jsonb) cho bảng public.campaigns (khớp CampaignDetailModal.jsx)
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'campaigns'
  ) then
    alter table public.campaigns
      add column if not exists sponsors jsonb not null default '[]'::jsonb;
  end if;
end $$;

-- 2. Thêm cột tier_badge (jsonb) và campaigns (jsonb) cho bảng public.trusted_orgs (khớp TrustedOrgsStrip/Page)
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'trusted_orgs'
  ) then
    alter table public.trusted_orgs
      add column if not exists tier_badge jsonb,
      add column if not exists campaigns jsonb not null default '[]'::jsonb;
  end if;
end $$;

commit;