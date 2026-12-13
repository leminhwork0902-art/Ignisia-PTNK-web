-- ============================================================================
-- IGNISIA PTNK - ĐỢT 11: ĐỒNG BỘ 4 THẾ HỆ CHIẾN DỊCH, WORKSHOP & ẤN PHẨM
-- Điều kiện: Đã chạy security.sql, dot-10.sql, dot-10-seed.sql, dot-10b.sql, dot-10c.sql.
-- Chạy lại nhiều lần an toàn (idempotent). Hoàn tác bằng supabase/dot-11-rollback.sql.
-- ============================================================================

begin;

create table if not exists public._dot11_backup (
  key text primary key,
  payload jsonb not null,
  backed_up_at timestamptz not null default now()
);

alter table public._dot11_backup enable row level security;
revoke all on public._dot11_backup from public, anon, authenticated;

insert into public._dot11_backup (key, payload)
select 'club_settings_default', to_jsonb(c.*)
from public.club_settings c
where c.id = 'default'
on conflict (key) do update set payload = excluded.payload, backed_up_at = now();

insert into public.campaigns (
  id, title, code, category, location, goal, raised, supporters, days_left, image, summary
)
values
  -- ================= GEN 4.0 (2026 - NAY | IGNISIA PTNK) =================
  (
    'ws-springlebell-2026',
    'Workshop Giáng sinh "Springlebell"',
    'SPRINGLEBELL26',
    'Workshop',
    'Hội trường lầu 5, Trường Phổ thông Năng khiếu – Cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5, TP.HCM)',
    15000000, 0, 0, 9,
    '/images/campaigns/ws-springlebell-2026.jpg',
    'Workshop trải nghiệm làm nến thơm cát, tô tượng và giao lưu âm nhạc mùa Giáng sinh 2026 tại Hội trường lầu 5, Trường Phổ thông Năng khiếu – Cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5, TP.HCM).'
  ),
  (
    'merch-wrapped-in-wonder-2026',
    'Ấn phẩm gây quỹ Giáng sinh "Wrapped in Wonder"',
    'WRAPPED26',
    'Ấn phẩm & Merch',
    'Trường Phổ thông Năng khiếu, ĐHQG-HCM',
    8000000, 0, 0, 0,
    '/images/campaigns/merch-wrapped-in-wonder-2026.jpg',
    'Bộ sưu tập ấn phẩm Giáng sinh tự thiết kế gồm sticker, móc khóa ngọn lửa, móc khóa cây thông và vòng tay gây quỹ cho các dự án cộng đồng cuối năm 2026.'
  ),
  (
    'camp-thoi-nien-khieu-2026',
    'Đồng hành truyền thông Chiến dịch "Thời Niên Khiếu" (30 năm PTNK)',
    'THOINIENKHIEU',
    'Hỗ trợ truyền thông',
    'Trường Phổ thông Năng khiếu, ĐHQG-HCM',
    0, 0, 0, 0,
    '/images/campaigns/camp-thoi-nien-khieu-2026.jpg',
    'Hoạt động hỗ trợ truyền thông nhân dịp kỷ niệm 30 năm thành lập Trường Phổ thông Năng khiếu (11/2026), lan tỏa tinh thần gắn kết các thế hệ học sinh Năng khiếu.'
  ),
  (
    'merch-club-day-2026',
    'Ignisia Merch Collection – Club Day 2026 (Gian hàng 19)',
    'CLUBDAY26',
    'Ấn phẩm & Merch',
    'Gian hàng 19, Trường PTNK – Cơ sở Đông Hòa (ĐHQG-HCM)',
    5000000, 5000000, 30, 0,
    '/images/campaigns/merch-club-day-2026.jpg',
    'Gian hàng mở đầu năm học mới tại PTNK CS Đông Hòa (26/08/2026) với các trò chơi tương tác và bộ sưu tập áo, túi tote, phụ kiện Ignisia giới hạn 30 chiếc.'
  ),
  (
    'merch-vong-tay-handmade-2026',
    'Vòng tay thủ công "Từ những đôi bàn tay nhỏ" (@ignisia.handmade)',
    'HANDMADE26',
    'Ấn phẩm & Merch',
    'TP. Hồ Chí Minh',
    6000000, 6000000, 85, 0,
    '/images/campaigns/merch-vong-tay-handmade-2026.jpg',
    'Dự án vòng tay thủ công do thành viên Ignisia tự tay thực hiện từ 07/07/2026, dành toàn bộ lợi nhuận tiếp tục hỗ trợ các em nhỏ tại Mái ấm Truyền Tin.'
  ),
  (
    'camp-he-trong-nang-2026',
    'Hè trong nắng – Ấm trong tim (Mái ấm Truyền Tin)',
    'HETRONGNANG26',
    'Thiện nguyện',
    'Mái ấm Truyền Tin, TP. Hồ Chí Minh',
    12000000, 12000000, 65, 0,
    '/images/campaigns/camp-he-trong-nang-2026.jpg',
    'Chuyến đi thiện nguyện đầu tiên sau chuyển giao nhiệm kỳ và ra mắt tên gọi Ignisia (20/06/2026), tổ chức vui chơi và trao nhu yếu phẩm cho các em nhỏ tại Mái ấm Truyền Tin.'
  ),

  -- ================= GEN 3.0 (2025 - ĐẦU 2026) =================
  (
    'camp-goi-gon-yeu-thuong-2026',
    'Gói gọn yêu thương – 300 suất ăn Tết',
    'GOIGONYEUTHUONG',
    'Thiện nguyện',
    'TP. Hồ Chí Minh',
    10000000, 10000000, 72, 0,
    '/images/campaigns/camp-goi-gon-yeu-thuong-2026.jpg',
    'Hoạt động nấu và trao tận tay hơn 300 suất ăn ấm nóng cùng hơn 30 thành viên điều phối cho các hoàn cảnh khó khăn tại TP.HCM dịp cận Tết (06/02/2026).'
  ),
  (
    'ws-pinocchia-2025',
    'Workshop Giáng sinh "Pinocchia"',
    'PINOCCHIA25',
    'Workshop',
    'Tòa nhà PNE Building, 357 Lê Hồng Phong, Q.10',
    10000000, 10500000, 110, 0,
    '/images/campaigns/ws-pinocchia-2025.jpg',
    'Workshop làm đèn trang trí Noel và chocobomb ngày 27/12/2025 tại PNE Building (357 Lê Hồng Phong, Q.10), thu hút hơn 100 người tham dự và gây quỹ hơn 10.000.000đ.'
  ),
  (
    'camp-nguoi-lai-do-2025',
    'Người lái đò thầm lặng 20/11',
    'NGUOILAIDO25',
    'Thiện nguyện',
    'Mái ấm Ánh Sáng & Ga Sài Gòn, TP.HCM',
    8000000, 8000000, 50, 0,
    '/images/campaigns/camp-nguoi-lai-do-2025.jpg',
    'Hành trình tri ân và sẻ chia nhân ngày 20/11/2025 tại Mái ấm Ánh Sáng và khu vực Ga Sài Gòn.'
  ),
  (
    'camp-gui-mien-trung-2025',
    'Gửi miền Trung – Hỗ trợ đồng bào vùng bão lũ',
    'GUIMIENTRUNG25',
    'Cứu trợ khẩn cấp',
    'Miền Trung',
    7000000, 7000000, 60, 0,
    '/images/campaigns/camp-gui-mien-trung-2025.jpg',
    'Chiến dịch quyên góp khẩn cấp ngày 28/10/2025, trao gửi 7.000.000đ hỗ trợ đồng bào miền Trung khắc phục thiệt hại sau bão lũ.'
  ),
  (
    'camp-tri-an-2-9-2025',
    'Tri ân 80 năm Quốc khánh 2/9',
    'TRIAN2925',
    'Thiện nguyện',
    'Trung tâm Điều dưỡng Thương binh và Người có công Long Đất',
    10000000, 10000000, 55, 0,
    '/images/campaigns/camp-tri-an-2-9-2025.jpg',
    'Chuyến thăm hỏi, giao lưu văn nghệ và tri ân các thương bệnh binh, người có công tại Trung tâm Điều dưỡng Long Đất nhân dịp 02/09/2025.'
  ),

  -- ================= GEN 2.0 (CUỐI 2024 - GIỮA 2025) =================
  (
    'ws-reverie-2025',
    'Workshop "Reverie"',
    'REVERIE25',
    'Workshop',
    'Tòa nhà SOMO Tower, 29 Nguyễn Khắc Nhu, Q.1',
    12000000, 12000000, 95, 0,
    '/images/campaigns/ws-reverie-2025.jpg',
    'Workshop thủ công sáng tạo tổ chức ngày 01/06/2025 tại Tòa nhà SOMO Tower (29 Nguyễn Khắc Nhu, Q.1), gây quỹ cho các dự án cộng đồng mùa hè.'
  ),
  (
    'camp-trao-em-chu-gau-nho-2025',
    'Trao em chú gấu nhỏ – Mái ấm Kim Chi lần 2',
    'MAIAMKIMCHI2',
    'Thiện nguyện',
    'Mái ấm Kim Chi (Chùa Long Thạnh, Thủ Thừa, Long An)',
    15000000, 15000000, 80, 0,
    '/images/campaigns/camp-trao-em-chu-gau-nho-2025.jpg',
    'Chuyến đi lần 2 tại Mái ấm Kim Chi (29/03/2025) với gần 40 thành viên, trao tặng 10.000.000đ tiền mặt, gần 70 gấu bông, 25 bộ cờ, 5 thùng sữa, 50 phần bánh và hơn 100 món đồ chơi.'
  ),
  (
    'merch-set-qua-8-3-vo-2025',
    'Set quà 8/3 & Ấn phẩm Vở học sinh Benignity',
    'VO83BENIGNITY',
    'Ấn phẩm & Merch',
    'Trường Phổ thông Năng khiếu, ĐHQG-HCM',
    6000000, 6000000, 75, 0,
    '/images/campaigns/merch-set-qua-8-3-vo-2025.jpg',
    'Đợt phát hành vở học sinh Benignity và set quà 8/3 (01–02/2025) nhằm gây quỹ mua nhu yếu phẩm, đồ chơi tặng các em nhỏ Mái ấm Kim Chi.'
  ),
  (
    'camp-500-phan-an-2025',
    '500 phần ăn – Yêu thương lan tỏa',
    '500PHANAN',
    'Thiện nguyện',
    'Quán cơm từ thiện 98 Lê Quốc Hưng, Q.4 & các quận TP.HCM',
    15000000, 15000000, 90, 0,
    '/images/campaigns/camp-500-phan-an-2025.jpg',
    'Hơn 30 thành viên chuẩn bị và trao tận tay 500 phần ăn, 500 áo mưa và 500 chai nước suối cho người vô gia cư và cô chú lao công tại Quận 1, 3, 4, 5, 10, Bình Thạnh, Tân Bình.'
  ),
  (
    'ws-solace-2024',
    'Workshop Giáng sinh "Solace"',
    'SOLACE24',
    'Workshop',
    'Tầng 4, Tòa nhà BIDV, 24 Lê Thánh Tôn, Q.1',
    30000000, 30000000, 200, 0,
    '/images/campaigns/ws-solace-2024.jpg',
    'Workshop làm cây thông Noel thủ công ngày 07/12/2024 tại Tầng 4 Tòa nhà BIDV (24 Lê Thánh Tôn, Q.1), tiếp cận hơn 200 người tham dự và gây quỹ hơn 30.000.000đ.'
  ),

  -- ================= GEN 1.0 (08/2023 - GIỮA 2024 | BENIGNITY PTNK) =================
  (
    'camp-tri-an-lao-cong-2023',
    'Tri ân cô chú lao công PTNK',
    'TRIANLAOCONG23',
    'Thiện nguyện',
    'Trường Phổ thông Năng khiếu, ĐHQG-HCM',
    4000000, 4000000, 40, 0,
    '/images/campaigns/camp-tri-an-lao-cong-2023.jpg',
    'Hoạt động trao quà và lời cảm ơn gửi đến các cô chú lao công đang chăm lo từng góc lớp tại Trường Phổ thông Năng khiếu (16/11/2023).'
  ),
  (
    'camp-moc-2023',
    'Chuyến đi thiện nguyện đầu tiên "MỘC"',
    'CHUYENDIMOC23',
    'Thiện nguyện',
    'TP. Hồ Chí Minh',
    5000000, 5000000, 35, 0,
    '/images/campaigns/camp-moc-2023.jpg',
    'Chuyến đi thiện nguyện đầu tiên vào giữa tháng 08/2023, đặt viên gạch khởi đầu cho hành trình của Benignity PTNK (tiền thân Ignisia PTNK).'
  )
on conflict (id) do update set
  title = excluded.title,
  code = excluded.code,
  category = excluded.category,
  location = excluded.location,
  goal = excluded.goal,
  raised = excluded.raised,
  supporters = excluded.supporters,
  days_left = excluded.days_left,
  image = excluded.image,
  summary = excluded.summary;

update public.club_settings
set config = jsonb_set(
  jsonb_set(
    coalesce(config, '{}'::jsonb),
    '{contactEmail}',
    '"ignisia@ptnk.edu.vn"'::jsonb,
    true
  ),
  '{campaignDetailsById}',
  coalesce(config->'campaignDetailsById', '{}'::jsonb) || $details$
  {
    "ws-springlebell-2026": {
      "itemType": "merch_workshop",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "endDate": "2026-12-20",
      "eventDate": "2026-12-20",
      "eventTime": "Ca 1: 09:00–11:30 (đón khách 08:30) | Ca 2: 14:00–16:30 (đón khách 13:30)",
      "eventAddress": "Hội trường lầu 5, Trường Phổ thông Năng khiếu – Cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5, TP.HCM)",
      "placeSlug": "ptnk-an-dong",
      "registrationUrl": "https://forms.gle/tpZYop5dLNQSYuje9",
      "bookletUrl": "https://drive.google.com/file/d/1jslNnr1IGxA-uruUWdKUshTxegWRGcJ6/view",
      "storyTitle": "Thắp sáng mùa Giáng sinh qua từng hũ nến thơm cát và nét cọ tô tượng",
      "storyContent": "Workshop Giáng sinh Springlebell mở ra không gian thủ công ấm áp ngày 20/12/2026 tại Hội trường lầu 5, Trường Phổ thông Năng khiếu – Cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5). Người tham dự tự tay pha màu nến cát thơm, trang trí tượng lễ hội và thưởng thức âm nhạc acoustic. Toàn bộ lợi nhuận đóng góp trực tiếp vào quỹ thiện nguyện cuối năm của Ignisia PTNK.",
      "activities": [
        { "date": "2026-12-20", "title": "Vé Regular đơn: 129.000đ/vé", "desc": "Đã bao gồm nguyên vật liệu + 1 teabreak." },
        { "date": "2026-12-20", "title": "Vé Regular đôi: 229.000đ/2 vé", "desc": "Đã bao gồm nguyên vật liệu + 2 teabreak." },
        { "date": "2026-12-20", "title": "Trải nghiệm thủ công lễ hội", "desc": "Tự tay làm nến thơm cát nghệ thuật & tô tượng chủ đề Giáng sinh." },
        { "date": "2026-12-20", "title": "Giao lưu âm nhạc acoustic", "desc": "Biểu diễn và giao lưu âm nhạc cùng học sinh PTNK." }
      ],
      "imageDescription": "Poster và không gian Workshop Giáng sinh Springlebell với nhân vật ngọn lửa Ignisia, ông già Noel, cây thông kẹo ngọt và khu vực làm nến thơm cát, tô tượng."
    },
    "merch-wrapped-in-wonder-2026": {
      "itemType": "merch_workshop",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "endDate": "2026-12-12",
      "eventDate": "2026-11-24",
      "eventTime": "24/11/2026 – 12/12/2026",
      "eventAddress": "Trường Phổ thông Năng khiếu, ĐHQG-HCM",
      "placeSlug": "ptnk-an-dong",
      "storyTitle": "Wrapped in Wonder – Gói trọn yêu thương trong từng món phụ kiện nhỏ",
      "storyContent": "Bộ sưu tập ấn phẩm gây quỹ mùa lễ hội 2026 của Ignisia PTNK gồm sticker, móc khóa ngọn lửa, móc khóa cây thông và vòng tay thiết kế riêng. Toàn bộ lợi nhuận sau chi phí sản xuất được chuyển vào quỹ thiện nguyện Gen 4.0.",
      "activities": [
        { "date": "24/11 – 12/12/2026", "title": "Sticker Giáng sinh", "desc": "10.000đ" },
        { "date": "24/11 – 12/12/2026", "title": "Keychain minh họa", "desc": "25.000đ – 30.000đ" },
        { "date": "24/11 – 12/12/2026", "title": "Vòng tay lễ hội", "desc": "30.000đ/chiếc – 55.000đ/cặp" },
        { "date": "24/11 – 12/12/2026", "title": "Móc khóa ngọn lửa Ignisia", "desc": "35.000đ/chiếc – 65.000đ/cặp" },
        { "date": "24/11 – 12/12/2026", "title": "Móc khóa cây thông Noel", "desc": "45.000đ/chiếc – 85.000đ/cặp" }
      ],
      "imageDescription": "Bộ ấn phẩm gây quỹ Wrapped in Wonder gồm sticker, móc khóa ngọn lửa, móc khóa cây thông và vòng tay Giáng sinh do thành viên Ignisia thiết kế."
    },
    "camp-thoi-nien-khieu-2026": {
      "itemType": "project",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "eventDate": "2026-11-10",
      "eventAddress": "Trường Phổ thông Năng khiếu, ĐHQG-HCM",
      "placeSlug": "ptnk-an-dong",
      "storyTitle": "Đồng hành truyền thông Chiến dịch Thời Niên Khiếu – Kỷ niệm 30 năm PTNK",
      "storyContent": "Nhân dịp kỷ niệm 30 năm thành lập Trường Phổ thông Năng khiếu (1996–2026), Ignisia PTNK đồng hành truyền thông cùng chiến dịch Thời Niên Khiếu, lan tỏa tinh thần sẻ chia của các thế hệ học sinh Năng khiếu.",
      "imageDescription": "Ấn phẩm truyền thông của Ignisia PTNK đồng hành cùng chiến dịch Thời Niên Khiếu nhân dịp 30 năm thành lập Trường Phổ thông Năng khiếu."
    },
    "merch-club-day-2026": {
      "itemType": "merch_workshop",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "eventDate": "2026-08-26",
      "eventAddress": "Gian hàng 19, Trường PTNK – Cơ sở Đông Hòa (Khu đô thị ĐHQG-HCM)",
      "placeSlug": "ptnk-dong-hoa",
      "storyTitle": "Ignisia Merch Collection tại Club Day 2026 – Gian hàng 19",
      "storyContent": "Mở đầu năm học 2026–2027 tại Cơ sở Đông Hòa, gian hàng số 19 của Ignisia PTNK giới thiệu bộ sưu tập Ignisia Merch Collection giới hạn 30 chiếc cùng các hoạt động tương tác gây quỹ.",
      "imageDescription": "Gian hàng 19 của Ignisia PTNK tại Club Day 2026 ở Cơ sở Đông Hòa với bộ sưu tập áo, túi tote và phụ kiện giới hạn 30 chiếc."
    },
    "merch-vong-tay-handmade-2026": {
      "itemType": "merch_workshop",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "eventDate": "2026-07-07",
      "eventAddress": "Kênh @ignisia.handmade & Trường PTNK",
      "placeSlug": "mai-am-truyen-tin",
      "recipientOrg": "Mái ấm Truyền Tin",
      "storyTitle": "Từ những đôi bàn tay nhỏ – Gây quỹ bền bỉ cho Mái ấm Truyền Tin",
      "storyContent": "Tiếp nối chuyến thăm Mái ấm Truyền Tin ngày 20/06/2026, các thành viên tự tay xâu từng chiếc vòng tay hạt cườm qua kênh @ignisia.handmade để duy trì nguồn quỹ hỗ trợ các em nhỏ.",
      "imageDescription": "Những chiếc vòng tay hạt cườm thủ công của dự án Từ những đôi bàn tay nhỏ (@ignisia.handmade) gây quỹ cho Mái ấm Truyền Tin."
    },
    "camp-he-trong-nang-2026": {
      "itemType": "project",
      "gen": "gen4",
      "genLabel": "Gen 4.0",
      "eventDate": "2026-06-20",
      "eventAddress": "Mái ấm Truyền Tin, TP. Hồ Chí Minh",
      "placeSlug": "mai-am-truyen-tin",
      "recipientOrg": "Mái ấm Truyền Tin",
      "storyTitle": "Hè trong nắng – Ấm trong tim: Dấu mốc đầu tiên của thế hệ Ignisia",
      "storyContent": "Chuyến đi thiện nguyện đầu tiên sau chuyển giao nhiệm kỳ và ra mắt tên gọi Ignisia PTNK ngày 20/06/2026 tại Mái ấm Truyền Tin, mang đến ngày hội vui chơi và nhu yếu phẩm cho các em nhỏ.",
      "imageDescription": "Thành viên Ignisia PTNK vui chơi, giao lưu và trao tặng nhu yếu phẩm cho các em nhỏ tại Mái ấm Truyền Tin ngày 20/06/2026."
    },
    "camp-goi-gon-yeu-thuong-2026": {
      "itemType": "project",
      "gen": "gen3",
      "genLabel": "Gen 3.0",
      "eventDate": "2026-02-06",
      "eventAddress": "TP. Hồ Chí Minh",
      "placeSlug": "quan-com-le-quoc-hung",
      "storyTitle": "Gói gọn yêu thương – Hơn 300 suất ăn ấm nóng ngày cận Tết",
      "storyContent": "Dịp cận Tết Nguyên đán ngày 06/02/2026, hơn 30 thành viên Ignisia PTNK trực tiếp chuẩn bị, đóng hộp và trao tận tay hơn 300 phần cơm nóng cho người lao động và người vô gia cư tại TP.HCM.",
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2026-02-06",
        "summary": "Hơn 300 suất ăn nóng hổi được trao tận tay người lao động và người vô gia cư tại TP.HCM với sự tham gia của hơn 30 thành viên.",
        "highlights": ["Hơn 300 suất ăn trao tận tay", "Hơn 30 thành viên trực tiếp nấu và phát quà"],
        "impactStats": [
          { "id": "stat-meals300-1", "value": "300+", "label": "Suất ăn trao tận tay" },
          { "id": "stat-meals300-2", "value": "30+", "label": "Thành viên trực tiếp nấu và phát quà" }
        ]
      },
      "imageDescription": "Đội hình hơn 30 thành viên Ignisia PTNK cùng hơn 300 phần cơm đóng hộp chuẩn bị trao tận tay người dân khó khăn dịp cận Tết."
    },
    "ws-pinocchia-2025": {
      "itemType": "merch_workshop",
      "gen": "gen3",
      "genLabel": "Gen 3.0",
      "eventDate": "2025-12-27",
      "eventTime": "Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30",
      "eventAddress": "Tòa nhà PNE Building (Phương Nam Education), 357 Lê Hồng Phong, Q.10, TP.HCM",
      "placeSlug": "pne-building-q10",
      "bookletUrl": "https://tinyurl.com/3wnwv4ej",
      "storyTitle": "Workshop Giáng sinh Pinocchia – Tự tay làm đèn Noel và Chocobomb",
      "storyContent": "Diễn ra ngày 27/12/2025 tại Tòa nhà PNE Building (357 Lê Hồng Phong, Q.10), Workshop Pinocchia mang đến trải nghiệm làm hộp đèn Giáng sinh và viên socola nóng Chocobomb, quy tụ hơn 100 khách tham dự và 40 thành viên ban tổ chức.",
      "expenseBreakdown": [
        { "label": "Polaroid sự kiện (2 đợt)", "amount": 2260000, "note": "1.245.000đ + 1.015.000đ" },
        { "label": "Dán góc trang trí (560 chiếc + 2 combo test)", "amount": 728600, "note": "700.000đ + 28.600đ" },
        { "label": "Mica làm đèn Noel (2 đợt)", "amount": 470000, "note": "235.000đ x 2" },
        { "label": "Bột Matcha Cozy 200g (3 gói)", "amount": 417000, "note": "278.000đ + 139.000đ" },
        { "label": "Socola nguyên liệu & test", "amount": 377000, "note": "215.000đ + 162.000đ" },
        { "label": "Kẹo Marshmallow (2 đợt)", "amount": 283810, "note": "135.810đ + 148.000đ" },
        { "label": "Khuôn Silicon làm Chocobomb (10 khuôn)", "amount": 278000, "note": "" },
        { "label": "Combo 20 đèn LED 1m (4 combo)", "amount": 260000, "note": "" },
        { "label": "Combo 50 keo 502 5ml", "amount": 195000, "note": "" },
        { "label": "Hộp đèn test", "amount": 165000, "note": "" },
        { "label": "Bông gòn trang trí (2 kg)", "amount": 160000, "note": "" },
        { "label": "Túi đá khô bảo quản (2 túi)", "amount": 148000, "note": "" },
        { "label": "Hộp đựng & cốm màu trang trí", "amount": 271620, "note": "135.810đ x 2" },
        { "label": "Màu acrylic trắng, cọ vẽ, thẻ staff, đế cupcake, băng keo, dây đai, charm", "amount": 367500, "note": "Tổng hợp vật tư phụ trợ workshop" }
      ],
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2025-12-27",
        "summary": "Hơn 100 người tham dự, 40 staff điều hành, gây quỹ hơn 10.000.000 VNĐ cho chiến dịch Tết 2026.",
        "highlights": ["Hơn 100 khách tham gia 2 ca sáng – chiều", "40 thành viên ban tổ chức điều hành", "Gây quỹ hơn 10.000.000 VNĐ"],
        "impactStats": [
          { "id": "stat-pin-1", "value": "100+", "label": "Khách tham gia 2 ca sáng – chiều" },
          { "id": "stat-pin-2", "value": "40", "label": "Thành viên ban tổ chức" },
          { "id": "stat-pin-3", "value": "10.000.000+ đ", "label": "Quỹ gây dựng cho chiến dịch Tết 2026" }
        ]
      },
      "imageDescription": "Không gian Workshop Pinocchia tại PNE Building 357 Lê Hồng Phong với các mẫu đèn Noel mica, viên chocobomb socola và thành viên hỗ trợ khách tham gia."
    },
    "camp-nguoi-lai-do-2025": {
      "itemType": "project",
      "gen": "gen3",
      "genLabel": "Gen 3.0",
      "eventDate": "2025-11-20",
      "eventAddress": "Mái ấm Ánh Sáng & Ga Sài Gòn, TP.HCM",
      "placeSlug": "mai-am-anh-sang",
      "recipientOrg": "Mái ấm Ánh Sáng",
      "storyTitle": "Người lái đò thầm lặng 20/11",
      "storyContent": "Nhân dịp 20/11/2025, câu lạc bộ tổ chức thăm hỏi, tặng quà tại Mái ấm Ánh Sáng và gửi những phần quà tri ân đến người lao động quanh khu vực Ga Sài Gòn.",
      "imageDescription": "Thành viên câu lạc bộ trao quà và thăm hỏi tại Mái ấm Ánh Sáng cùng khu vực Ga Sài Gòn dịp 20/11/2025."
    },
    "camp-gui-mien-trung-2025": {
      "itemType": "project",
      "gen": "gen3",
      "genLabel": "Gen 3.0",
      "eventDate": "2025-10-28",
      "eventAddress": "Miền Trung (chuyển khoản cứu trợ)",
      "storyTitle": "Gửi miền Trung – Chung tay cùng đồng bào vượt qua bão lũ",
      "storyContent": "Trước những thiệt hại nặng nề do mưa bão tại miền Trung cuối tháng 10/2025, Ignisia PTNK đã phát động lời kêu gọi ủng hộ khẩn cấp và trao gửi 7.000.000 VNĐ hỗ trợ đồng bào khắc phục hậu quả thiên tai.",
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2025-10-28",
        "summary": "Trao gửi 7.000.000 VNĐ tiền mặt hỗ trợ đồng bào miền Trung khắc phục hậu quả bão lũ.",
        "highlights": ["7.000.000 VNĐ chuyển trực tiếp tới quỹ cứu trợ miền Trung"],
        "impactStats": [
          { "id": "stat-mt-1", "value": "7.000.000 đ", "label": "Chuyển trực tiếp quỹ cứu trợ miền Trung" }
        ]
      },
      "imageDescription": "Ấn phẩm phát động chiến dịch Gửi miền Trung và chứng từ chuyển khoản 7.000.000 VNĐ hỗ trợ đồng bào vùng bão lũ."
    },
    "camp-tri-an-2-9-2025": {
      "itemType": "project",
      "gen": "gen3",
      "genLabel": "Gen 3.0",
      "eventDate": "2025-09-02",
      "eventAddress": "Trung tâm Điều dưỡng Thương binh và Người có công Long Đất, Bà Rịa – Vũng Tàu",
      "placeSlug": "trung-tam-long-dat",
      "recipientOrg": "Trung tâm Điều dưỡng Thương binh và Người có công Long Đất",
      "storyTitle": "Tri ân 80 năm Quốc khánh 2/9 tại Trung tâm Điều dưỡng Long Đất",
      "storyContent": "Nhân kỷ niệm 80 năm Quốc khánh 2/9 (02/09/2025), đoàn học sinh PTNK đã đến thăm hỏi, giao lưu văn nghệ và tri ân các thương bệnh binh, người có công tại Trung tâm Điều dưỡng Long Đất.",
      "imageDescription": "Đoàn học sinh PTNK chụp ảnh lưu niệm cùng các cô chú thương bệnh binh tại Trung tâm Điều dưỡng Long Đất ngày 02/09/2025."
    },
    "ws-reverie-2025": {
      "itemType": "merch_workshop",
      "gen": "gen2",
      "genLabel": "Gen 2.0",
      "eventDate": "2025-06-01",
      "eventTime": "Ca sáng & Ca chiều (01/06/2025)",
      "eventAddress": "Tòa nhà SOMO Tower, 29 Nguyễn Khắc Nhu, Q.1, TP.HCM",
      "placeSlug": "somo-tower-q1",
      "bookletUrl": "https://tinyurl.com/BN-BookletREVERIE",
      "storyTitle": "Workshop Reverie – Không gian thủ công mùa hè",
      "storyContent": "Tổ chức chính thức ngày 01/06/2025 tại Tòa nhà SOMO Tower (29 Nguyễn Khắc Nhu, Q.1), Workshop Reverie quy tụ đông đảo bạn trẻ trải nghiệm thêu nổi và móc len gây quỹ cho mùa hè thiện nguyện.",
      "imageDescription": "Poster và khoảnh khắc trải nghiệm thủ công của khách tham dự tại Workshop Reverie, Tòa nhà SOMO Tower 29 Nguyễn Khắc Nhu, Q.1."
    },
    "camp-trao-em-chu-gau-nho-2025": {
      "itemType": "project",
      "gen": "gen2",
      "genLabel": "Gen 2.0",
      "eventDate": "2025-03-29",
      "eventAddress": "Mái ấm Kim Chi (Chùa Long Thạnh, Thị trấn Thủ Thừa, Long An)",
      "placeSlug": "mai-am-kim-chi",
      "recipientOrg": "Mái ấm Kim Chi – Chùa Long Thạnh",
      "storyTitle": "Trao em chú gấu nhỏ – Hành trình trở lại Mái ấm Kim Chi lần 2",
      "storyContent": "Chuyến đi lần 2 tại Mái ấm Kim Chi (29/03/2025) quy tụ gần 40 thành viên, trao tặng 10.000.000đ tiền mặt, gần 70 gấu bông, 25 bộ cờ, 5 thùng sữa, 50 phần bánh và hơn 100 món đồ chơi cho các em nhỏ.",
      "expenseBreakdown": [
        { "label": "Sữa Vinamilk (40 thùng)", "amount": 15000000, "note": "375.000đ/thùng" },
        { "label": "Gấu bông tặng các em (25 con)", "amount": 590000, "note": "22.000đ–25.000đ/con" },
        { "label": "Gạo 5kg (4 bịch)", "amount": 320000, "note": "80.000đ/bịch" },
        { "label": "Màu sáp (20 bộ)", "amount": 212400, "note": "115.000đ/10 bộ" }
      ],
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2025-03-29",
        "summary": "Gần 40 thành viên tham gia; trao tặng 10.000.000 VNĐ tiền mặt cùng hàng trăm phần quà học tập, đồ chơi và nhu yếu phẩm.",
        "highlights": [
          "10.000.000 VNĐ tiền mặt hỗ trợ mái ấm",
          "Gần 70 gấu bông các loại & 50 phần bánh",
          "25 bộ cờ vua, cờ tướng, cờ tỷ phú & hơn 100 món đồ chơi",
          "5 thùng sữa cùng nhu yếu phẩm thiết thực"
        ],
        "impactStats": [
          { "id": "stat-kc-1", "value": "10.000.000 đ", "label": "Tiền mặt trao trực tiếp" },
          { "id": "stat-kc-2", "value": "~70", "label": "Gấu bông & 100+ đồ chơi" },
          { "id": "stat-kc-3", "value": "~40", "label": "Thành viên tham gia chuyến đi" }
        ]
      },
      "imageDescription": "Gần 40 thành viên Benignity PTNK cùng các em nhỏ tại Mái ấm Kim Chi (Chùa Long Thạnh, Long An) bên các phần quà gấu bông, bộ cờ và sữa."
    },
    "merch-set-qua-8-3-vo-2025": {
      "itemType": "merch_workshop",
      "gen": "gen2",
      "genLabel": "Gen 2.0",
      "eventDate": "2025-02-20",
      "eventAddress": "Trường Phổ thông Năng khiếu, ĐHQG-HCM",
      "placeSlug": "ptnk-an-dong",
      "storyTitle": "Set quà 8/3 & Ấn phẩm Vở học sinh Benignity",
      "storyContent": "Đợt phát hành vở học sinh thiết kế riêng và set quà Quốc tế Phụ nữ 8/3 (tháng 01–02/2025), toàn bộ lợi nhuận đóng góp trực tiếp cho chuyến đi Mái ấm Kim Chi lần 2.",
      "imageDescription": "Mẫu vở học sinh Benignity PTNK và set quà 8/3 gây quỹ cho Mái ấm Kim Chi đầu năm 2025."
    },
    "camp-500-phan-an-2025": {
      "itemType": "project",
      "gen": "gen2",
      "genLabel": "Gen 2.0",
      "eventDate": "2024-12-29",
      "eventAddress": "Quán cơm từ thiện 98 Lê Quốc Hưng, Q.4 & các quận 1, 3, 4, 5, 10, Bình Thạnh, Tân Bình",
      "placeSlug": "quan-com-le-quoc-hung",
      "storyTitle": "500 phần ăn – Yêu thương lan tỏa khắp 7 quận TP.HCM",
      "storyContent": "Hơn 30 thành viên Benignity PTNK tự tay chuẩn bị và trao tận tay 500 phần ăn, 500 áo mưa cùng 500 chai nước suối cho người vô gia cư và cô chú lao công tại 7 quận TP.HCM.",
      "expenseBreakdown": [
        { "label": "Bún gạo nguyên liệu", "amount": 1100000, "note": "" },
        { "label": "Rau cải tươi", "amount": 300000, "note": "Mua chợ" },
        { "label": "Đậu hũ (5 phần)", "amount": 200000, "note": "Mua chợ" },
        { "label": "Hộp và bao đóng gói", "amount": 140000, "note": "" },
        { "label": "Dầu ăn nấu bếp", "amount": 80000, "note": "" },
        { "label": "Nước tương & gia vị", "amount": 56000, "note": "" }
      ],
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2024-12-29",
        "summary": "Trao tận tay 500 phần ăn, 500 áo mưa và 500 chai nước suối trên địa bàn 7 quận TP.HCM với hơn 30 thành viên tham gia.",
        "highlights": ["500 phần ăn nóng hổi", "500 áo mưa & 500 chai nước suối", "Hơn 30 thành viên trực tiếp chế biến và trao quà"],
        "impactStats": [
          { "id": "stat-500-1", "value": "500", "label": "Phần ăn nóng hổi" },
          { "id": "stat-500-2", "value": "500", "label": "Áo mưa & chai nước suối" },
          { "id": "stat-500-3", "value": "7 quận", "label": "Phạm vi trao tặng tại TP.HCM" }
        ]
      },
      "imageDescription": "Đội ngũ hơn 30 thành viên Benignity PTNK tập kết 500 phần ăn, áo mưa và thùng nước suối tại Quán cơm từ thiện 98 Lê Quốc Hưng, Q.4."
    },
    "ws-solace-2024": {
      "itemType": "merch_workshop",
      "gen": "gen2",
      "genLabel": "Gen 2.0",
      "eventDate": "2024-12-07",
      "eventTime": "Ca sáng & Ca chiều (07/12/2024)",
      "eventAddress": "Tầng 4, Tòa nhà BIDV, 24 Lê Thánh Tôn, Quận 1, TP.HCM",
      "placeSlug": "bidv-tower-q1",
      "storyTitle": "Workshop Giáng sinh Solace – Dấu mốc gây quỹ hơn 30 triệu đồng",
      "storyContent": "Diễn ra ngày 07/12/2024 tại Tầng 4 Tòa nhà BIDV (24 Lê Thánh Tôn, Q.1) với sự tài trợ địa điểm từ BIDV MetLife, Workshop Solace thu hút hơn 200 người tham dự và gây quỹ hơn 30.000.000 VNĐ.",
      "postReport": {
        "enabled": true,
        "isVerified": true,
        "completedDate": "2024-12-07",
        "summary": "Tiếp cận hơn 200 người tham dự, gần 50 thành viên chuẩn bị và gây quỹ hơn 30.000.000 VNĐ.",
        "highlights": ["Hơn 200 người tham dự", "Gây quỹ hơn 30.000.000 VNĐ", "Gần 50 thành viên tham gia tổ chức", "Tài trợ địa điểm bởi BIDV MetLife"],
        "impactStats": [
          { "id": "stat-sol-1", "value": "200+", "label": "Người tham dự" },
          { "id": "stat-sol-2", "value": "30.000.000+ đ", "label": "Số tiền gây quỹ" },
          { "id": "stat-sol-3", "value": "~50", "label": "Thành viên tổ chức" }
        ]
      },
      "imageDescription": "Khách tham dự tự tay trang trí cây thông Noel thủ công tại Workshop Solace ở Tầng 4 Tòa nhà BIDV, 24 Lê Thánh Tôn, Q.1."
    },
    "camp-tri-an-lao-cong-2023": {
      "itemType": "project",
      "gen": "gen1",
      "genLabel": "Gen 1.0",
      "eventDate": "2023-11-16",
      "eventAddress": "Trường Phổ thông Năng khiếu, ĐHQG-HCM",
      "placeSlug": "ptnk-an-dong",
      "storyTitle": "Tri ân cô chú lao công Trường Phổ thông Năng khiếu",
      "storyContent": "Hoạt động tri ân ngày 16/11/2023 của Gen 1.0 Benignity PTNK nhằm gửi lời cảm ơn chân thành đến các cô chú lao công đã thầm lặng giữ gìn trường lớp sạch đẹp mỗi ngày.",
      "imageDescription": "Thành viên Gen 1.0 Benignity PTNK trao quà tri ân các cô chú lao công tại sân Trường Phổ thông Năng khiếu ngày 16/11/2023."
    },
    "camp-moc-2023": {
      "itemType": "project",
      "gen": "gen1",
      "genLabel": "Gen 1.0",
      "eventDate": "2023-08-15",
      "eventAddress": "TP. Hồ Chí Minh",
      "placeSlug": "ptnk-an-dong",
      "storyTitle": "Chuyến đi thiện nguyện đầu tiên \"MỘC\" – Khởi nguồn Benignity PTNK",
      "storyContent": "Chuyến đi thiện nguyện đầu tiên vào giữa tháng 08/2023, đặt viên gạch khởi đầu cho hành trình của Benignity PTNK (tiền thân Ignisia PTNK).",
      "imageDescription": "Khoảnh khắc đáng nhớ của nhóm học sinh sáng lập Benignity PTNK trong chuyến đi thiện nguyện đầu tiên mang tên MỘC tháng 08/2023."
    }
  }
  $details$::jsonb,
  true
)
where id = 'default';

commit;