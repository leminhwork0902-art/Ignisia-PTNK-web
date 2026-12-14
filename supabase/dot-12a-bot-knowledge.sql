begin;

-- 1. Cập nhật tri thức công khai mới cho Trợ lý Bé Lửa (Đợt 12A)
insert into public.bot_notes (id, title, body, audience, status, sort)
values
  (
    md5('dot12a-sponsors-partners-verified')::uuid,
    'Danh sách Nhà tài trợ & Đối tác đồng hành qua 4 nhiệm kỳ',
    'Qua 4 nhiệm kỳ (từ Benignity PTNK đến Ignisia PTNK), CLB đã nhận được sự đồng hành từ nhiều đơn vị uy tín: Workshop Solace (12/2024) có NTT Kim Cương American Study và YOLA, NTT Bạc USaS (Du Học & Học Bổng Châu Âu), NTT Vàng King Car / Mr. Brown, NTT Địa điểm BIDV MetLife (Tòa nhà BIDV Q.1) và NTT đồng phục Potato Clothing; Workshop Reverie (06/2025 tại SOMO Tower Q.1) có các NTT Vàng TTE, American Study, EduBao Việt Nam, Tổng Công ty Xây dựng Thủy Lợi 4, USNC Education và NTT Hiện vật Mr. Brown; Workshop Pinocchia (27/12/2025) có NTT Địa điểm Phương Nam Education (357 Lê Hồng Phong, Q.10), NTT eTeacher và Potato Clothing; Chuyến đi thăm Mái ấm Truyền Tin được USAS Global tài trợ hiện kim. Ngoài ra, CLB còn hợp tác địa điểm cùng Beemart (Workshop Bittersweet 08/2024), Photo Time Vietnam (khung ảnh photobooth PTNK), đồng tổ chức cùng SUGAR Vietnam (Vui Hội Trăng Rằm 10/2023), Art Club PTNK – Mặt Trời Năng Khiếu – EarthiTects (gian hàng Thời Niên Khiếu 11/2026), và hỗ trợ truyền thông cùng Tổ Phát Thanh PTNK (Mùa Yêu 5 & 6) và ELVIA Project.',
    'public', 'published', 120
  ),
  (
    md5('dot12a-springlebell-wrapped-details')::uuid,
    'Thông tin chi tiết Workshop Springlebell & Pre-order Wrapped in Wonder (12/2026)',
    'Workshop Giáng sinh "Springlebell" do Ignisia PTNK Gen 4.0 tổ chức ngày 20/12/2026 tại Hội trường lầu 5, Trường Phổ thông Năng khiếu, cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5). Dự kiến có hai ca: Ca 1 từ 9h00 đến 11h30, Ca 2 từ 14h00 đến 16h30. Mọi người cùng đổ nến thơm và xếp kẹo dẻo để gây quỹ cho các em nhỏ ở mái ấm. Giá vé: Early Bird 109.000đ/vé (đã hết); Regular 129.000đ/người hoặc 229.000đ/đôi. Booklet sự kiện xem được ngay trong trang chi tiết chiến dịch trên website. Song song đó, đợt Pre-order merchandise "Wrapped in Wonder" (mở đơn 24/11/2026 – 12/12/2026, đã SOLD OUT) gồm 5 sản phẩm: Sticker 10.000đ/tấm, Keychain 25.000–30.000đ/chiếc, Vòng tay 30.000đ/chiếc (55.000đ/đôi), Móc khóa lửa 35.000đ/cái (65.000đ/cặp) và Móc khóa cây thông 45.000đ/cái (85.000đ/cặp).',
    'public', 'published', 121
  ),
  (
    md5('dot12a-thoi-nien-khieu-30-nam')::uuid,
    'Gian hàng "Thời Niên Khiếu" kỷ niệm 30 năm Trường PTNK (11/2026)',
    'Nhân dịp kỷ niệm 30 năm thành lập Trường Phổ thông Năng khiếu, ĐHQG-HCM (1996–2026), Ignisia PTNK đã phối hợp cùng Art Club PTNK, Mặt Trời Năng Khiếu và EarthiTects tổ chức gian hàng vẽ canvas "Thời Niên Khiếu" — không gian để quý thầy cô, học sinh và các thế hệ cựu học sinh cùng vẽ lại kỷ niệm thanh xuân dưới mái trường Năng Khiếu.',
    'public', 'published', 122
  )
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  audience = excluded.audience,
  status = excluded.status,
  sort = excluded.sort;

-- 2. Đồng bộ link Booklet Google Drive chuẩn cho Workshop Springlebell (nếu chiến dịch đã tồn tại trong bảng campaigns)
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'campaigns'
      and column_name = 'booklet_url'
  ) then
    update public.campaigns
    set booklet_url = 'https://drive.google.com/file/d/1jslNnr1IGxA-uruUWdKUshTxegWRGcJ6/view?usp=sharing'
    where id = 'ws-springlebell-2026'
      and (booklet_url is null or booklet_url = '' or booklet_url like '%tinyurl%');
  end if;
end $$;

commit;