-- =====================================================================
-- IGNISIA PTNK — Đợt 12: hoàn tác (chỉ đưa số liệu về giá trị seed cũ cho dòng còn đúng số mới của Đợt 12)
-- Chạy lại an toàn. Không xóa dữ liệu.
-- =====================================================================

begin;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'campaigns') then
    with fix(id, cur_goal, cur_raised, cur_supporters, back_goal, back_raised, back_supporters) as (
      values
    ('ws-springlebell-2026', 0, 0, 0, 15000000, 0, 0),
    ('merch-wrapped-in-wonder-2026', 0, 0, 0, 8000000, 0, 0),
    ('merch-club-day-2026', 0, 0, 0, 5000000, 5000000, 30),
    ('merch-vong-tay-handmade-2026', 0, 0, 0, 6000000, 6000000, 85),
    ('camp-he-trong-nang-2026', 0, 0, 0, 12000000, 12000000, 65),
    ('camp-goi-gon-yeu-thuong-2026', 0, 0, 0, 10000000, 10000000, 72),
    ('ws-pinocchia-2025', 0, 10000000, 0, 10000000, 10500000, 110),
    ('camp-nguoi-lai-do-2025', 0, 0, 0, 8000000, 8000000, 50),
    ('camp-gui-mien-trung-2025', 0, 7000000, 0, 7000000, 7000000, 60),
    ('camp-tri-an-2-9-2025', 0, 0, 0, 10000000, 10000000, 55),
    ('ws-reverie-2025', 0, 0, 0, 12000000, 12000000, 95),
    ('camp-trao-em-chu-gau-nho-2025', 0, 10000000, 0, 15000000, 15000000, 80),
    ('merch-set-qua-8-3-vo-2025', 0, 0, 0, 6000000, 6000000, 75),
    ('camp-500-phan-an-2025', 0, 0, 0, 15000000, 15000000, 90),
    ('ws-solace-2024', 0, 30000000, 0, 30000000, 30000000, 200),
    ('camp-tri-an-lao-cong-2023', 0, 0, 0, 4000000, 4000000, 40),
    ('camp-moc-2023', 0, 0, 0, 5000000, 5000000, 35)
    )
    update public.campaigns c
       set goal = f.back_goal,
           raised = f.back_raised,
           supporters = f.back_supporters
      from fix f
     where c.id = f.id
       and c.goal = f.cur_goal
       and c.raised = f.cur_raised
       and c.supporters = f.cur_supporters;
  end if;
end $$;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'club_settings') then
    update public.club_settings
       set config = jsonb_set(
             config,
             '{campaignDetailsById,ws-springlebell-2026,eventTime}',
             to_jsonb('Ca 1: 09:00–11:30 (đón khách 08:30) | Ca 2: 14:00–16:30 (đón khách 13:30)'::text),
             false
           )
     where id = 'default'
       and config #>> '{campaignDetailsById,ws-springlebell-2026,eventTime}' = 'Dự kiến: Ca 1 09:00–11:30 | Ca 2 14:00–16:30';
  end if;
end $$;

-- Hàm tên rút gọn (mục 3). Hai ô ban thứ hai ở mục 4 giữ nguyên vì không thể biết ô nào do mục này điền.
drop function if exists public.org_members_masked();

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'journey_entries') then
    with fix(id, cur_amount, back_amount) as (
      values
      ('laocong-2023-11-16', 0, 4000000),
      ('meals500-2024-12-29', 0, 15000000),
      ('vo83-2025-02-15', 0, 6000000),
      ('reverie-2025-06-01', 0, 12000000),
      ('longdat-2025-09-02', 0, 10000000),
      ('nguoi-lai-do-2025-11-20', 0, 8000000),
      ('pinocchia-2025-12', 10000000, 10500000),
      ('meals300-2026-02', 0, 10000000),
      ('he-trong-nang-2026-06-20', 0, 12000000),
      ('vong-tay-handmade-2026-07-07', 0, 6000000),
      ('club-day-2026-08-26', 0, 5000000),
      ('wrapped-in-wonder-2026-11-24', 0, 8000000),
      ('springlebell-2026-12-20', 0, 15000000)
    )
    update public.journey_entries j
       set amount = f.back_amount
      from fix f
     where j.id = f.id
       and j.amount = f.cur_amount;
  end if;
end $$;

-- Hoàn tác mục 6: trả ảnh bìa về đường dẫn cũ (chỉ khi ảnh hiện tại vẫn đúng là ảnh do dot-12.sql đặt).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'campaigns') then
    update public.campaigns c
       set image = p.old_image
      from (values
      ('ws-springlebell-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052426/ignisia-ptnk/social/fb_939674078_1000070983174091_4539944812261399381_n.jpg', '/images/campaigns/ws-springlebell-2026.jpg'),
      ('merch-wrapped-in-wonder-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_924920799_988508017663721_2059011784749693157_n.jpg', '/images/campaigns/merch-wrapped-in-wonder-2026.jpg'),
      ('camp-thoi-nien-khieu-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_925641950_987451881102668_5181673448146560508_n.jpg', '/images/campaigns/camp-thoi-nien-khieu-2026.jpg'),
      ('merch-club-day-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052443/ignisia-ptnk/social/fb_785363005_908665615647962_8220129254707198612_n.jpg', '/images/campaigns/merch-club-day-2026.jpg'),
      ('merch-vong-tay-handmade-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052446/ignisia-ptnk/social/fb_739175452_865223876658803_4894160197965031718_n.jpg', '/images/campaigns/merch-vong-tay-handmade-2026.jpg'),
      ('camp-he-trong-nang-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052447/ignisia-ptnk/social/fb_726295049_850538421460682_6163287490120731489_n.jpg', '/images/campaigns/camp-he-trong-nang-2026.jpg'),
      ('camp-goi-gon-yeu-thuong-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052452/ignisia-ptnk/social/fb_627998950_742659128915279_4622537750871352218_n.jpg', '/images/campaigns/camp-goi-gon-yeu-thuong-2026.jpg'),
      ('ws-pinocchia-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052465/ignisia-ptnk/social/fb_608975173_716184474896078_7220736162069921786_n.jpg', '/images/campaigns/ws-pinocchia-2025.jpg'),
      ('camp-nguoi-lai-do-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052476/ignisia-ptnk/social/fb_584538321_685625427951983_8976316387518311191_n.jpg', '/images/campaigns/camp-nguoi-lai-do-2025.jpg'),
      ('camp-gui-mien-trung-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052484/ignisia-ptnk/social/fb_571814529_667117416469451_7099145036307321484_n.jpg', '/images/campaigns/camp-gui-mien-trung-2025.jpg'),
      ('camp-tri-an-2-9-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052488/ignisia-ptnk/social/fb_542755892_621347291046464_2885316063262938586_n.jpg', '/images/campaigns/camp-tri-an-2-9-2025.jpg'),
      ('ws-reverie-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052493/ignisia-ptnk/social/fb_504433912_556065750907952_7345372142855392127_n.jpg', '/images/campaigns/ws-reverie-2025.jpg'),
      ('camp-trao-em-chu-gau-nho-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052507/ignisia-ptnk/social/fb_488801576_509460268901834_3744068634995943541_n.jpg', '/images/campaigns/camp-trao-em-chu-gau-nho-2025.jpg'),
      ('merch-set-qua-8-3-vo-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052516/ignisia-ptnk/social/fb_481988870_484086921439169_6951096787081490572_n.jpg', '/images/campaigns/merch-set-qua-8-3-vo-2025.jpg'),
      ('camp-500-phan-an-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052527/ignisia-ptnk/social/fb_480241186_473088582539003_4004274032462168725_n.jpg', '/images/campaigns/camp-500-phan-an-2025.jpg'),
      ('ws-solace-2024', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052542/ignisia-ptnk/social/fb_480255065_473075735873621_8607797455656448683_n.jpg', '/images/campaigns/ws-solace-2024.jpg'),
      ('camp-tri-an-lao-cong-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052629/ignisia-ptnk/social/fb_472047674_440217309159464_4331400114400480709_n.jpg', '/images/campaigns/camp-tri-an-lao-cong-2023.jpg'),
      ('camp-moc-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052647/ignisia-ptnk/social/fb_470228356_429915643522964_3688546349433918918_n.jpg', '/images/campaigns/camp-moc-2023.jpg')
    ) as p(id, cover, old_image)
     where c.id = p.id
       and c.image = p.cover;
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'club_settings') then
    update public.club_settings s
       set config = jsonb_set(s.config, array['campaignDetailsById', p.id, 'image'], to_jsonb(p.old_image::text), false)
      from (values
      ('ws-springlebell-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052426/ignisia-ptnk/social/fb_939674078_1000070983174091_4539944812261399381_n.jpg', '/images/campaigns/ws-springlebell-2026.jpg'),
      ('merch-wrapped-in-wonder-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_924920799_988508017663721_2059011784749693157_n.jpg', '/images/campaigns/merch-wrapped-in-wonder-2026.jpg'),
      ('camp-thoi-nien-khieu-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_925641950_987451881102668_5181673448146560508_n.jpg', '/images/campaigns/camp-thoi-nien-khieu-2026.jpg'),
      ('merch-club-day-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052443/ignisia-ptnk/social/fb_785363005_908665615647962_8220129254707198612_n.jpg', '/images/campaigns/merch-club-day-2026.jpg'),
      ('merch-vong-tay-handmade-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052446/ignisia-ptnk/social/fb_739175452_865223876658803_4894160197965031718_n.jpg', '/images/campaigns/merch-vong-tay-handmade-2026.jpg'),
      ('camp-he-trong-nang-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052447/ignisia-ptnk/social/fb_726295049_850538421460682_6163287490120731489_n.jpg', '/images/campaigns/camp-he-trong-nang-2026.jpg'),
      ('camp-goi-gon-yeu-thuong-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052452/ignisia-ptnk/social/fb_627998950_742659128915279_4622537750871352218_n.jpg', '/images/campaigns/camp-goi-gon-yeu-thuong-2026.jpg'),
      ('ws-pinocchia-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052465/ignisia-ptnk/social/fb_608975173_716184474896078_7220736162069921786_n.jpg', '/images/campaigns/ws-pinocchia-2025.jpg'),
      ('camp-nguoi-lai-do-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052476/ignisia-ptnk/social/fb_584538321_685625427951983_8976316387518311191_n.jpg', '/images/campaigns/camp-nguoi-lai-do-2025.jpg'),
      ('camp-gui-mien-trung-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052484/ignisia-ptnk/social/fb_571814529_667117416469451_7099145036307321484_n.jpg', '/images/campaigns/camp-gui-mien-trung-2025.jpg'),
      ('camp-tri-an-2-9-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052488/ignisia-ptnk/social/fb_542755892_621347291046464_2885316063262938586_n.jpg', '/images/campaigns/camp-tri-an-2-9-2025.jpg'),
      ('ws-reverie-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052493/ignisia-ptnk/social/fb_504433912_556065750907952_7345372142855392127_n.jpg', '/images/campaigns/ws-reverie-2025.jpg'),
      ('camp-trao-em-chu-gau-nho-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052507/ignisia-ptnk/social/fb_488801576_509460268901834_3744068634995943541_n.jpg', '/images/campaigns/camp-trao-em-chu-gau-nho-2025.jpg'),
      ('merch-set-qua-8-3-vo-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052516/ignisia-ptnk/social/fb_481988870_484086921439169_6951096787081490572_n.jpg', '/images/campaigns/merch-set-qua-8-3-vo-2025.jpg'),
      ('camp-500-phan-an-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052527/ignisia-ptnk/social/fb_480241186_473088582539003_4004274032462168725_n.jpg', '/images/campaigns/camp-500-phan-an-2025.jpg'),
      ('ws-solace-2024', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052542/ignisia-ptnk/social/fb_480255065_473075735873621_8607797455656448683_n.jpg', '/images/campaigns/ws-solace-2024.jpg'),
      ('camp-tri-an-lao-cong-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052629/ignisia-ptnk/social/fb_472047674_440217309159464_4331400114400480709_n.jpg', '/images/campaigns/camp-tri-an-lao-cong-2023.jpg'),
      ('camp-moc-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052647/ignisia-ptnk/social/fb_470228356_429915643522964_3688546349433918918_n.jpg', '/images/campaigns/camp-moc-2023.jpg')
    ) as p(id, cover, old_image)
     where s.id = 'default'
       and (s.config #>> array['campaignDetailsById', p.id, 'image']) = p.cover;
  end if;
end $$;

commit;
