-- Hoàn tác dữ liệu Đợt 11 về trạng thái ngay trước khi chạy dot-11.sql
begin;

update public.club_settings cs
set config = (b.payload->'config')
from public._dot11_backup b
where cs.id = 'default'
  and b.key = 'club_settings_default';

delete from public.campaigns
where id in (
  'ws-springlebell-2026', 'merch-wrapped-in-wonder-2026', 'camp-thoi-nien-khieu-2026',
  'merch-club-day-2026', 'merch-vong-tay-handmade-2026', 'camp-he-trong-nang-2026',
  'camp-goi-gon-yeu-thuong-2026', 'ws-pinocchia-2025', 'camp-nguoi-lai-do-2025',
  'camp-gui-mien-trung-2025', 'camp-tri-an-2-9-2025', 'ws-reverie-2025',
  'camp-trao-em-chu-gau-nho-2025', 'merch-set-qua-8-3-vo-2025', 'camp-500-phan-an-2025',
  'ws-solace-2024', 'camp-tri-an-lao-cong-2023', 'camp-moc-2023'
);

delete from public.bot_notes
where id in (
  md5('dot11-gen4-2026')::uuid,
  md5('dot11-gen1-to-gen3')::uuid,
  md5('dot11-orgs-network')::uuid
);

commit;