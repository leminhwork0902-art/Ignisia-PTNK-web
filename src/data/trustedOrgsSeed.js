/* Danh sách CLB cùng trường PTNK (nguồn: ScholarBridge ClubList, https://clublist.scholarbridge.tech/ptnk, lấy ngày 08/12/2026, đã bỏ chính IGNISIA).
 * Đây là bản gốc đóng gói sẵn: bảng `trusted_orgs` trên Supabase (nếu có) ghi đè và Ban Điều hành thêm / bớt / ẩn từng CLB trong "Quản lý nội dung".
 * `permissionOk` mặc định false: ghi nhận nội bộ rằng CLB đó đã đồng ý hiển thị hay chưa; mỗi CLB đều có nút xóa khỏi dải. */
export const TRUSTED_ORGS_SOURCE = { name: 'ScholarBridge ClubList', url: 'https://clublist.scholarbridge.tech/ptnk' };

export const TRUSTED_ORGS_SEED = [
  {
    "name": "The Gifted Battlefield",
    "field": "Cộng đồng",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/imports/2026/08/15534703-3c55-42e4-a467-9bde1adafbec.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/the-gifted-battlefield",
    "desc": "Sân chơi học thuật hoàn toàn miễn phí với tài liệu chuyên sâu cho học sinh THCS và THPT Chuyên.",
    "recruiting": false,
    "sort": 1
  },
  {
    "name": "ScholarBridge",
    "field": "Cộng đồng",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/d6e3510b-52a3-4d5e-9027-d02d1a75b105.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/scholarbridge",
    "desc": "Dự án học đường kết nối doanh nghiệp với học sinh để phát triển kỹ năng nghề nghiệp.",
    "recruiting": false,
    "sort": 2
  },
  {
    "name": "NK Hoops",
    "field": "Thể thao",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/503fce62-6fe9-4d4e-bf76-6412b4362ac2.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/nk-hoops",
    "desc": "Câu lạc bộ bóng rổ đến từ trường Phổ thông Năng khiếu.",
    "recruiting": false,
    "sort": 3
  },
  {
    "name": "The Colosseum",
    "field": "Tranh biện",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/081e3f90-639c-46f8-bcf5-67891abf77d2/users/3f818255-8835-4696-ac56-46bb3343a9d6/2026/09/ade760f1-61f5-4043-8f1c-19769a39f72e.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/the-colosseum",
    "desc": "Câu lạc bộ tranh biện trường Phổ thông Năng khiếu, ĐHQG-HCM.",
    "recruiting": false,
    "sort": 4
  },
  {
    "name": "TEDxYouth PTNK",
    "field": "Cộng đồng",
    "logo": "https://media.clublist.scholarbridge.tech/uploads/clubs/f6ab9eab-429a-4104-a24a-31184b54dfe4/users/61be84d1-6858-4d4c-bfbe-49deb27c0fca/62815cfd-e8da-4f49-a4c3-b995be51a046.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/tedxyouth-ptnk",
    "desc": "Sự kiện theo mô hình TEDx, thành lập từ 2022, thông điệp Ideas Worth Spreading.",
    "recruiting": true,
    "sort": 5
  },
  {
    "name": "PTNK Soccer Club",
    "field": "Thể thao",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/98168edc-472f-449f-b344-e7df0f90cb9d.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-soccer-club",
    "desc": "Câu lạc bộ bóng đá học sinh của Trường Phổ thông Năng khiếu, ĐHQG-HCM.",
    "recruiting": false,
    "sort": 6
  },
  {
    "name": "PTNK Foosball Club",
    "field": "Thể thao",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/cfab89bc-fa49-4727-946c-80e121c7db1e/users/0b6676b7-704c-43b7-b532-3a768dcbcfcc/2026/10/8e5101af-066d-419d-97c5-56c68b1e16b8.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-foosball-club",
    "desc": "Nơi hội tụ các bạn yêu thích bóng đá bàn (bi lắc).",
    "recruiting": false,
    "sort": 7
  },
  {
    "name": "Francify PTNK",
    "field": "Văn hoá",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/f3ecc6c6-007e-48f9-bfc3-e3e5e103eca5/users/5e3b2f69-fa7c-45dc-972d-1961e2c24939/2026/09/ec8aecd9-1df5-4456-b127-f00a2204a53b.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/francify",
    "desc": "CLB văn hóa Pháp duy nhất của trường, có các dự án gây quỹ hỗ trợ cộng đồng yếu thế.",
    "recruiting": false,
    "sort": 8
  },
  {
    "name": "GLEE PTNK",
    "field": "Âm nhạc",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/clubs/b2caaa71-99a8-4dd6-9381-f687e2a4140a/users/dc34def3-437c-402b-9bfc-176041a788b2/9c6a9585-324a-40e4-b559-1df1c6a9a47d.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/glee-ptnk",
    "desc": "CLB âm nhạc thành lập từ 2015, hoạt động trên toàn TP.HCM.",
    "recruiting": false,
    "sort": 9
  },
  {
    "name": "F-Zone",
    "field": "Nghệ thuật",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/super-admins/f9ec8d3e-2e7e-43ac-9984-3db7e97d2358/f0145cdb-ff7f-41ef-84b5-ccef3f9648bc.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/fzone",
    "desc": "Nhóm nhảy của học sinh PTNK, nhận biểu diễn theo lời mời.",
    "recruiting": false,
    "sort": 10
  },
  {
    "name": "PTNK Deutschklub",
    "field": "Văn hoá",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/clubs/952a51bf-2a62-45ca-843a-c3226bc6dacb/users/5bb7066a-27d5-476c-ac29-9c4332052b79/cda982a9-e514-4c3f-866e-13431a3db21a.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-deutschklub",
    "desc": "CLB văn hóa Đức, thành lập năm 2020.",
    "recruiting": false,
    "sort": 11
  },
  {
    "name": "Mặt Trời Năng Khiếu",
    "field": "Văn hoá",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/3c12d63a-5238-4242-b420-16274ae4fea7.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/mat-troi-nang-khieu",
    "desc": "CLB văn hóa Nhật Bản, tổ chức các lễ hội văn hóa hằng năm.",
    "recruiting": false,
    "sort": 12
  },
  {
    "name": "InitiaRe Community",
    "field": "Công nghệ",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/1301cbcb-f3cc-4253-9c53-cabd23b1c404/users/9d1c177b-8da4-4efc-86aa-893e77affa54/2026/11/aa5c395f-44ff-4e2a-bb6b-f0d9f47bc910.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/initiare-community",
    "desc": "Tổ chức từ thiện phi lợi nhuận liên khoa học (IniCom), thành lập 2023.",
    "recruiting": false,
    "sort": 13
  },
  {
    "name": "The Horizon - PTNK Reading Club",
    "field": "Cộng đồng",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/22296f5b-55d1-4ea1-8f62-e3c5440bee46/users/98b83a39-a71a-4bf0-a323-cc309ffbad1a/2026/10/0e32d7a6-ad19-4f24-bfe0-8453c98bca7f.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/thehorizon.ptnkreadingclub",
    "desc": "CLB Sách của trường.",
    "recruiting": false,
    "sort": 14
  },
  {
    "name": "PTNK Earthitects",
    "field": "Cộng đồng",
    "logo": "https://rpzwnbckyawjgdhnohnp.supabase.co/storage/v1/object/public/club-images/uploads/clubs/686aa478-2ef7-45a6-b117-c24ca8d49568/users/4a2d2d78-4d8e-47e9-be25-db6f8bce25cc/d21225db-a866-446c-9638-c8df4abea088.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-earthitects",
    "desc": "CLB Môi trường duy nhất của trường, biến thông điệp sống xanh thành hành động.",
    "recruiting": false,
    "sort": 15
  },
  {
    "name": "PTNK SEIA",
    "field": "Khởi nghiệp",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/85d07a20-ce6b-4bec-a7de-f99245cb8686/users/8d94b576-3277-4e9a-bb52-a6d7a70f9170/2026/09/02f45ec3-ffbc-4aa0-ab84-f8d1c3768b1c.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-seia",
    "desc": "Chi nhánh đầu tiên của Vietnam SEIA tại trường.",
    "recruiting": false,
    "sort": 16
  },
  {
    "name": "AERI - Aerospace Engineering and Research Institute",
    "field": "Khoa học",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/29ed5168-9473-4202-ae4d-aba711dc1e2a/users/a4e447e5-a0d8-407f-9cf3-df7b80f7a856/2026/11/83586969-674a-400a-8a3d-a02d65c024ea.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/aeri",
    "desc": "Dự án giả lập viện nghiên cứu hàng không vũ trụ dành cho học sinh.",
    "recruiting": true,
    "sort": 17
  },
  {
    "name": "PTNK Photography Club",
    "field": "Nhiếp ảnh",
    "logo": "https://media.clublist.scholarbridge.tech/imports/clubs/b20c38e2-47f5-42ee-b9d2-11c8997402db/users/3eed871d-e769-46b4-909d-82568ad01044/2026/09/ccddc767-8614-45da-b3d8-899c732b7d2f.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/ptnk-photography-club",
    "desc": "Souls of Năng Khiếu, captured through vision.",
    "recruiting": false,
    "sort": 18
  },
  {
    "name": "Dramatix PTNK",
    "field": "Điện ảnh",
    "logo": "https://media.clublist.scholarbridge.tech/uploads/clubs/4c63b516-57e3-468d-bebd-0bfd44823e75/users/51acb4c3-fccd-496a-8c4a-472cd5b07c44/066a4ec4-e126-4c50-a6a6-4748d9e81d27.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/dramatix-ptnk",
    "desc": "CLB kịch thành lập năm 2023.",
    "recruiting": false,
    "sort": 19
  },
  {
    "name": "Elite Volleyball Project",
    "field": "Thể thao",
    "logo": "https://media.clublist.scholarbridge.tech/uploads/clubs/d92a3ce1-83eb-4d3f-b85c-dce7b9db5721/users/4d575030-4d48-4984-a47e-e00152c90924/ac76fb63-da4d-4ac7-b506-7057b558d9bf.card.webp",
    "href": "https://clublist.scholarbridge.tech/ptnk/elite-volleyball-project",
    "desc": "Dự án bóng chuyền của học sinh PTNK, tham gia các giải học sinh thành phố.",
    "recruiting": false,
    "sort": 20
  }
];
