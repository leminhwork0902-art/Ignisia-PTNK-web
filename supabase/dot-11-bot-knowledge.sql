-- Đồng bộ 3 ghi chú kiến thức Đợt 11 cho Bé Lửa (an toàn khi chạy lặp, khớp title trong botNotesSeed.js)
begin;

insert into public.bot_notes (id, title, body, audience, status, sort)
values
  (
    md5('dot11-gen4-2026')::uuid,
    'Các hoạt động, workshop và ấn phẩm Gen 4.0 (2026)',
    'Năm 2026, Ignisia PTNK Gen 4.0 triển khai chuỗi hoạt động: chuyến đi "Hè trong nắng – Ấm trong tim" tại Mái ấm Truyền Tin (20/06/2026); dự án vòng tay thủ công "Từ những đôi bàn tay nhỏ" (@ignisia.handmade, từ 07/07/2026); gian hàng 19 tại Club Day 2026 cơ sở Đông Hòa (26/08/2026); đồng hành truyền thông "Thời Niên Khiếu" 30 năm PTNK (11/2026); ấn phẩm Giáng sinh "Wrapped in Wonder" và Workshop Giáng sinh "Springlebell" tại Hội trường lầu 5 PTNK cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5).',
    'public', 'published', 160
  ),
  (
    md5('dot11-gen1-to-gen3')::uuid,
    'Các dấu mốc bổ sung từ Gen 1.0 đến Gen 3.0 (Đợt 11)',
    'Hồ sơ 4 thế hệ ghi nhận thêm: Tri ân lao công PTNK (16/11/2023, Gen 1.0); Set quà 8/3 & Vở học sinh Benignity đầu 2025 (Gen 2.0); Workshop "Reverie" (2025), Tri ân 80 năm Quốc khánh 2/9 (2025), "Người lái đò thầm lặng" 20/11 (2025) và "Gói gọn yêu thương – 300 suất ăn Tết" đầu năm 2026 (Gen 3.0).',
    'public', 'published', 170
  ),
  (
    md5('dot11-orgs-network')::uuid,
    'Mạng lưới Tổ chức tin tưởng & Hệ thống ĐHQG-HCM',
    'Mục Tổ chức tin tưởng (/to-chuc-tin-tuong) gồm 3 nhóm: Hệ thống ĐHQG-HCM (Trường PTNK, 8 trường ĐH thành viên và Viện IER); Mạng lưới 20 CLB trực thuộc Trường PTNK; Các doanh nghiệp và tổ chức đồng hành tài trợ địa điểm, hiện vật, truyền thông qua 4 nhiệm kỳ.',
    'public', 'published', 180
  )
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  audience = excluded.audience,
  status = excluded.status,
  sort = excluded.sort;

commit;