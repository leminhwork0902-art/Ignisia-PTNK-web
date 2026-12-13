-- =====================================================================
-- IGNISIA PTNK — Đợt 12: SQL gộp (chạy lại nhiều lần an toàn, không chứa dữ liệu cá nhân)
-- Chạy SAU dot-12a-schema-sync.sql. Hoàn tác: supabase/dot-12-rollback.sql
-- Mỗi mục đánh số riêng; chỉ cộng thêm hoặc cập nhật có điều kiện, không xóa dữ liệu.
-- =====================================================================

begin;

-- 1. Số liệu gây quỹ: bỏ số tiền / lượt ủng hộ không có nguồn trong bảng public.campaigns
--    Chỉ đổi dòng còn NGUYÊN số seed cũ (goal, raised, supporters khớp). Dòng Ban điều hành đã sửa tay thì giữ nguyên.
--    Số 0 = "chưa có số liệu có nguồn": web hiện "Đang cập nhật số liệu", không vẽ thanh 0%.
--    Giữ lại các số có trong booklet: Solace (hơn 30 triệu), Pinocchia (hơn 10 triệu), Miền Trung (7 triệu), Kim Chi 2 (10 triệu tiền mặt).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'campaigns') then
    with fix(id, old_goal, old_raised, old_supporters, new_goal, new_raised, new_supporters) as (
      values
    ('ws-springlebell-2026', 15000000, 0, 0, 0, 0, 0),
    ('merch-wrapped-in-wonder-2026', 8000000, 0, 0, 0, 0, 0),
    ('merch-club-day-2026', 5000000, 5000000, 30, 0, 0, 0),
    ('merch-vong-tay-handmade-2026', 6000000, 6000000, 85, 0, 0, 0),
    ('camp-he-trong-nang-2026', 12000000, 12000000, 65, 0, 0, 0),
    ('camp-goi-gon-yeu-thuong-2026', 10000000, 10000000, 72, 0, 0, 0),
    ('ws-pinocchia-2025', 10000000, 10500000, 110, 0, 10000000, 0),
    ('camp-nguoi-lai-do-2025', 8000000, 8000000, 50, 0, 0, 0),
    ('camp-gui-mien-trung-2025', 7000000, 7000000, 60, 0, 7000000, 0),
    ('camp-tri-an-2-9-2025', 10000000, 10000000, 55, 0, 0, 0),
    ('ws-reverie-2025', 12000000, 12000000, 95, 0, 0, 0),
    ('camp-trao-em-chu-gau-nho-2025', 15000000, 15000000, 80, 0, 10000000, 0),
    ('merch-set-qua-8-3-vo-2025', 6000000, 6000000, 75, 0, 0, 0),
    ('camp-500-phan-an-2025', 15000000, 15000000, 90, 0, 0, 0),
    ('ws-solace-2024', 30000000, 30000000, 200, 0, 30000000, 0),
    ('camp-tri-an-lao-cong-2023', 4000000, 4000000, 40, 0, 0, 0),
    ('camp-moc-2023', 5000000, 5000000, 35, 0, 0, 0)
    )
    update public.campaigns c
       set goal = f.new_goal,
           raised = f.new_raised,
           supporters = f.new_supporters
      from fix f
     where c.id = f.id
       and c.goal = f.old_goal
       and c.raised = f.old_raised
       and c.supporters = f.old_supporters;
  end if;
end $$;

-- 2. Springlebell: giờ vào cửa "đón khách 08:30 / 13:30" không có trong thông báo của CLB. Chỉ sửa khi chữ còn NGUYÊN như bản seed Đợt 11.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'club_settings') then
    update public.club_settings
       set config = jsonb_set(
             config,
             '{campaignDetailsById,ws-springlebell-2026,eventTime}',
             to_jsonb('Dự kiến: Ca 1 09:00–11:30 | Ca 2 14:00–16:30'::text),
             false
           )
     where id = 'default'
       and config #>> '{campaignDetailsById,ws-springlebell-2026,eventTime}'
           = 'Ca 1: 09:00–11:30 (đón khách 08:30) | Ca 2: 14:00–16:30 (đón khách 13:30)';
  end if;
end $$;

-- 3. Thành viên chưa công khai tên: khách vẫn thấy ban và chức vụ, tên chỉ hiện chữ cái đầu của hai từ cuối (ví dụ "V.A").
--    Không trả ảnh, tiểu sử, mạng xã hội, lớp hay mã số học sinh. Thành viên CLB vẫn đọc đủ thông tin qua bảng org_members như cũ.
do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'org_members' and column_name = 'is_public'
  ) then
    execute $f$
      create or replace function public.org_members_masked()
      returns table (id text, department text, role text, secondary_role text, secondary_department text, display_name text)
      language sql
      stable
      security definer
      set search_path = public
      as $body$
        select m.id::text,
               m.department,
               m.role,
               m.secondary_role,
               m.secondary_department,
               case
                 when btrim(coalesce(m.full_name, '')) = '' then '?'
                 when cardinality(w) >= 2 then upper(left(w[cardinality(w) - 1], 1)) || '.' || upper(left(w[cardinality(w)], 1))
                 when cardinality(w) = 1 then upper(left(w[1], 1)) || '.'
                 else '?'
               end as display_name
          from public.org_members m
         cross join lateral (select regexp_split_to_array(btrim(coalesce(m.full_name, '')), '\s+') as w) x
         where m.is_public is not distinct from false
      $body$
    $f$;
    revoke all on function public.org_members_masked() from public;
    grant execute on function public.org_members_masked() to anon, authenticated;
  end if;
end $$;

-- 4. Hai bạn giữ chức ở hai ban (Phó Chủ nhiệm + Trưởng ban): ghi ban thứ hai nếu chưa có. Chỉ điền ô đang trống, không đè dữ liệu đã nhập.
--    Ban Web Developer (Lê Minh, Huỳnh Ngọc Uy) do Ban điều hành tự đặt ở trang Tổ chức & Nhân sự.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'org_members' and column_name = 'secondary_department') then
    update public.org_members
       set secondary_department = 'CONTENT',
           secondary_role = coalesce(nullif(btrim(secondary_role), ''), 'Head')
     where lower(btrim(full_name)) = lower('Đặng Nguyễn Bảo Trân')
       and upper(btrim(coalesce(department, ''))) = 'EXECUTIVE'
       and nullif(btrim(coalesce(secondary_department, '')), '') is null;

    update public.org_members
       set secondary_department = 'LOGS',
           secondary_role = coalesce(nullif(btrim(secondary_role), ''), 'Head')
     where lower(btrim(full_name)) in (lower('Nguyễn Thùy Thu Khanh'), lower('Nguyễn Thuy Thu Khanh'))
       and upper(btrim(coalesce(department, ''))) = 'EXECUTIVE'
       and nullif(btrim(coalesce(secondary_department, '')), '') is null;
  end if;
end $$;

-- 5. Biểu đồ Hành trình: bỏ số tiền không có nguồn ở bảng public.journey_entries (chỉ đổi dòng còn nguyên số seed Đợt 10).
--    Số suất ăn giữ nguyên (có trong booklet). amount = 0: biểu đồ không vẽ cột tiền cho mốc đó.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'journey_entries') then
    with fix(id, old_amount, new_amount) as (
      values
      ('laocong-2023-11-16', 4000000, 0),
      ('meals500-2024-12-29', 15000000, 0),
      ('vo83-2025-02-15', 6000000, 0),
      ('reverie-2025-06-01', 12000000, 0),
      ('longdat-2025-09-02', 10000000, 0),
      ('nguoi-lai-do-2025-11-20', 8000000, 0),
      ('pinocchia-2025-12', 10500000, 10000000),
      ('meals300-2026-02', 10000000, 0),
      ('he-trong-nang-2026-06-20', 12000000, 0),
      ('vong-tay-handmade-2026-07-07', 6000000, 0),
      ('club-day-2026-08-26', 5000000, 0),
      ('wrapped-in-wonder-2026-11-24', 8000000, 0),
      ('springlebell-2026-12-20', 15000000, 0)
    )
    update public.journey_entries j
       set amount = f.new_amount
      from fix f
     where j.id = f.id
       and j.amount = f.old_amount;
  end if;
end $$;

-- 6. Ảnh bìa thật cho các chiến dịch: dữ liệu cũ trỏ vào /images/campaigns/*.jpg (thư mục này không có trong dự án) nên mọi thẻ bị lỗi ảnh.
--    Chỉ thay khi ảnh hiện tại đang trống hoặc còn là đường dẫn cũ đó. Ảnh Ban điều hành đã tự đặt thì giữ nguyên.
--    Ảnh lấy từ bài recap / poster trên fanpage đã sao lưu lên Cloudinary (xem src/data/campaignPhotos.js).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'campaigns') then
    update public.campaigns c
       set image = p.cover
      from (values
      ('ws-springlebell-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052426/ignisia-ptnk/social/fb_939674078_1000070983174091_4539944812261399381_n.jpg'),
      ('merch-wrapped-in-wonder-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_924920799_988508017663721_2059011784749693157_n.jpg'),
      ('camp-thoi-nien-khieu-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_925641950_987451881102668_5181673448146560508_n.jpg'),
      ('merch-club-day-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052443/ignisia-ptnk/social/fb_785363005_908665615647962_8220129254707198612_n.jpg'),
      ('merch-vong-tay-handmade-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052446/ignisia-ptnk/social/fb_739175452_865223876658803_4894160197965031718_n.jpg'),
      ('camp-he-trong-nang-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052447/ignisia-ptnk/social/fb_726295049_850538421460682_6163287490120731489_n.jpg'),
      ('camp-goi-gon-yeu-thuong-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052452/ignisia-ptnk/social/fb_627998950_742659128915279_4622537750871352218_n.jpg'),
      ('ws-pinocchia-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052465/ignisia-ptnk/social/fb_608975173_716184474896078_7220736162069921786_n.jpg'),
      ('camp-nguoi-lai-do-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052476/ignisia-ptnk/social/fb_584538321_685625427951983_8976316387518311191_n.jpg'),
      ('camp-gui-mien-trung-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052484/ignisia-ptnk/social/fb_571814529_667117416469451_7099145036307321484_n.jpg'),
      ('camp-tri-an-2-9-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052488/ignisia-ptnk/social/fb_542755892_621347291046464_2885316063262938586_n.jpg'),
      ('ws-reverie-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052493/ignisia-ptnk/social/fb_504433912_556065750907952_7345372142855392127_n.jpg'),
      ('camp-trao-em-chu-gau-nho-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052507/ignisia-ptnk/social/fb_488801576_509460268901834_3744068634995943541_n.jpg'),
      ('merch-set-qua-8-3-vo-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052516/ignisia-ptnk/social/fb_481988870_484086921439169_6951096787081490572_n.jpg'),
      ('camp-500-phan-an-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052527/ignisia-ptnk/social/fb_480241186_473088582539003_4004274032462168725_n.jpg'),
      ('ws-solace-2024', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052542/ignisia-ptnk/social/fb_480255065_473075735873621_8607797455656448683_n.jpg'),
      ('camp-tri-an-lao-cong-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052629/ignisia-ptnk/social/fb_472047674_440217309159464_4331400114400480709_n.jpg'),
      ('camp-moc-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052647/ignisia-ptnk/social/fb_470228356_429915643522964_3688546349433918918_n.jpg')
    ) as p(id, cover)
     where c.id = p.id
       and (c.image is null or btrim(c.image) = '' or c.image like '/images/campaigns/%');
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'club_settings') then
    update public.club_settings s
       set config = jsonb_set(s.config, array['campaignDetailsById', p.id, 'image'], to_jsonb(p.cover::text), false)
      from (values
      ('ws-springlebell-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052426/ignisia-ptnk/social/fb_939674078_1000070983174091_4539944812261399381_n.jpg'),
      ('merch-wrapped-in-wonder-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_924920799_988508017663721_2059011784749693157_n.jpg'),
      ('camp-thoi-nien-khieu-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052433/ignisia-ptnk/social/fb_925641950_987451881102668_5181673448146560508_n.jpg'),
      ('merch-club-day-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052443/ignisia-ptnk/social/fb_785363005_908665615647962_8220129254707198612_n.jpg'),
      ('merch-vong-tay-handmade-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052446/ignisia-ptnk/social/fb_739175452_865223876658803_4894160197965031718_n.jpg'),
      ('camp-he-trong-nang-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052447/ignisia-ptnk/social/fb_726295049_850538421460682_6163287490120731489_n.jpg'),
      ('camp-goi-gon-yeu-thuong-2026', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052452/ignisia-ptnk/social/fb_627998950_742659128915279_4622537750871352218_n.jpg'),
      ('ws-pinocchia-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052465/ignisia-ptnk/social/fb_608975173_716184474896078_7220736162069921786_n.jpg'),
      ('camp-nguoi-lai-do-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052476/ignisia-ptnk/social/fb_584538321_685625427951983_8976316387518311191_n.jpg'),
      ('camp-gui-mien-trung-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052484/ignisia-ptnk/social/fb_571814529_667117416469451_7099145036307321484_n.jpg'),
      ('camp-tri-an-2-9-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052488/ignisia-ptnk/social/fb_542755892_621347291046464_2885316063262938586_n.jpg'),
      ('ws-reverie-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052493/ignisia-ptnk/social/fb_504433912_556065750907952_7345372142855392127_n.jpg'),
      ('camp-trao-em-chu-gau-nho-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052507/ignisia-ptnk/social/fb_488801576_509460268901834_3744068634995943541_n.jpg'),
      ('merch-set-qua-8-3-vo-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052516/ignisia-ptnk/social/fb_481988870_484086921439169_6951096787081490572_n.jpg'),
      ('camp-500-phan-an-2025', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052527/ignisia-ptnk/social/fb_480241186_473088582539003_4004274032462168725_n.jpg'),
      ('ws-solace-2024', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052542/ignisia-ptnk/social/fb_480255065_473075735873621_8607797455656448683_n.jpg'),
      ('camp-tri-an-lao-cong-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052629/ignisia-ptnk/social/fb_472047674_440217309159464_4331400114400480709_n.jpg'),
      ('camp-moc-2023', 'https://res.cloudinary.com/fmo6pfwj/image/upload/v1797052647/ignisia-ptnk/social/fb_470228356_429915643522964_3688546349433918918_n.jpg')
    ) as p(id, cover)
     where s.id = 'default'
       and (s.config #>> array['campaignDetailsById', p.id, 'image']) like '/images/campaigns/%';
  end if;
end $$;

commit;

-- Kiểm tra sau khi chạy: dòng nào còn goal = raised > 0 thì Ban điều hành cần đối chiếu chứng từ.
-- select id, title, goal, raised, supporters from public.campaigns order by created_at desc;
