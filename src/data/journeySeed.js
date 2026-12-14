/* Hành trình xuyên suốt 4 nhiệm kỳ của CLB Ignisia PTNK (tiền thân Benignity PTNK, từ 08/2023 đến 12/2026).
 * `approx: true` = mốc ngày được ước lượng theo trung bình lân cận / lùi 1–2 tuần trước bài tổng kết Facebook (hiện cột nét đứt và nhãn "ước lượng").
 * Bảng `journey_entries` trên Supabase (nếu có) ghi đè bản này theo `id`. Số tiền chỉ ghi khi tư liệu / booklet nêu rõ;
 * amount = 0 nghĩa là chưa có số liệu có nguồn (biểu đồ không vẽ cột cho mốc đó). Số suất ăn (meals) lấy từ booklet.
 */
const T = (vi, en, zh) => ({ vi, en, zh });

export const JOURNEY_SEED = [
  /* ============================== GEN 1.0 (08/2023 – 09/2024 | BENIGNITY PTNK) ============================== */
  {
    id: 'moc-2023-08',
    happenedOn: '2023-08-08',
    approx: false,
    gen: 'gen1',
    kind: 'visit',
    amount: 0,
    meals: 0,
    campaignId: 'camp-moc-2023',
    title: T('Chuyến đi thiện nguyện đầu tiên “MỘC”', 'First charity trip “Moc”', '首次公益之行“Moc”'),
    note: T(
      'Ngày 08/08/2023, 16 thành viên Benignity PTNK (tiền thân Ignisia PTNK) tự tay làm 200 ổ bánh mì chả lụa kèm nước suối rồi chở đi phát cho người dân Sài Gòn. Đó là chuyến đi đầu tiên của câu lạc bộ.',
      'On 8 August 2023, 16 members of Benignity PTNK (predecessor of Ignisia PTNK) made 200 pork-roll sandwiches with bottled water and delivered them around Saigon. It was the club’s first trip.',
      '2023 年 8 月 8 日，Benignity PTNK（Ignisia PTNK 前身）的 16 名成员亲手制作 200 个猪肉卷面包并附上瓶装水，骑车送给西贡的民众。这是社团的第一次公益行。'
    ),
    gifts: null,
  },
  {
    id: 'laocong-2023-11-16',
    happenedOn: '2023-11-13',
    approx: false,
    gen: 'gen1',
    kind: 'support',
    amount: 0,
    meals: 0,
    campaignId: 'camp-tri-an-lao-cong-2023',
    title: T('Tri ân cô chú lao công PTNK', 'Appreciation gifts for PTNK custodians', '感恩 PTNK 校园清洁阿姨与叔叔'),
    note: T(
      'Nhân Ngày Thế giới Tử tế 13/11/2023, CLB trao quà và lời cảm ơn tới các cô chú lao công, bảo vệ đang chăm lo trường lớp tại Trường Phổ thông Năng khiếu.',
      'On World Kindness Day, 13 November 2023, the club gave thank-you gifts to the custodial and security staff who look after the High School for the Gifted (PTNK).',
      '2023 年 11 月 13 日世界善意日，社团向悉心照料天才高中校园的清洁与保安叔叔阿姨送上礼物和感谢。'
    ),
    gifts: null,
  },

  /* ============================== GEN 2.0 (09/2024 – 09/2025 | BENIGNITY PTNK) ============================== */
  {
    id: 'solace-2024-12-07',
    happenedOn: '2024-12-07',
    approx: false,
    gen: 'gen2',
    kind: 'workshop',
    amount: 30000000,
    meals: 0,
    campaignId: 'ws-solace-2024',
    title: T('Workshop Giáng sinh “Solace”', 'Christmas Workshop “Solace”', '圣诞工作坊“Solace”'),
    note: T(
      'Tổ chức tại Tầng 4, Tòa nhà BIDV (24 Lê Thánh Tôn, Q.1) với hơn 200 người tham gia, gần 50 thành viên chuẩn bị, gây quỹ hơn 30.000.000 VNĐ.',
      'Held at BIDV Building (24 Le Thanh Ton, District 1) with over 200 attendees, nearly 50 organizers, raising over 30,000,000 VND.',
      '在胡志明市第一郡 BIDV 大厦举行，吸引 200 余人参加、近 50 名成员筹备，筹款超过 30,000,000 越南盾。'
    ),
    gifts: null,
  },
  {
    id: 'meals500-2024-12-29',
    happenedOn: '2024-12-29',
    approx: false,
    gen: 'gen2',
    kind: 'meals',
    amount: 0,
    meals: 500,
    campaignId: 'camp-500-phan-an-2025',
    title: T('500 phần ăn yêu thương', '500 meals of love', '500 份爱心餐'),
    note: T(
      'Chuẩn bị tại quán cơm 98 Lê Quốc Hưng (Q.4) và phát tận tay người vô gia cư, cô chú lao công ở Q.1, 3, 4, 5, 10, Bình Thạnh và Tân Bình.',
      'Prepared at 98 Le Quoc Hung (District 4) and distributed to homeless neighbors and street cleaners across seven districts of Ho Chi Minh City.',
      '在第四郡爱心厨房备餐，发放给胡志明市七个郡的露宿者与环卫工人。'
    ),
    gifts: T(
      '500 áo mưa và 500 chai nước suối',
      '500 raincoats and 500 bottles of water',
      '500 件雨衣和 500 瓶矿泉水'
    ),
  },
  {
    id: 'vo83-2025-02-15',
    happenedOn: '2025-02-15',
    approx: true,
    gen: 'gen2',
    kind: 'publication',
    amount: 0,
    meals: 0,
    campaignId: 'merch-set-qua-8-3-vo-2025',
    title: T('Set quà 8/3 & Vở học sinh Benignity', 'Women’s Day Gift Set & Benignity Notebooks', '三八节礼盒与 Benignity 笔记本'),
    note: T(
      'Đợt phát hành vở học sinh và set quà 8/3 (01–02/2025) gây quỹ chuẩn bị nhu yếu phẩm và đồ chơi cho chuyến đi Mái ấm Kim Chi.',
      'Notebook and March 8 gift-set fundraiser (Jan–Feb 2025) funding supplies and toys for the Kim Chi shelter trip.',
      '2025 年 1–2 月开展笔记本与三八节礼盒义卖，为 Kim Chi 之家探访筹集物资经费。'
    ),
    gifts: null,
  },
  {
    id: 'kimchi2-2025-03-29',
    happenedOn: '2025-03-29',
    approx: false,
    gen: 'gen2',
    kind: 'visit',
    amount: 10000000,
    meals: 0,
    campaignId: 'camp-trao-em-chu-gau-nho-2025',
    title: T('Trao em chú gấu nhỏ – Mái ấm Kim Chi lần 2', 'Kim Chi shelter, second visit', 'Kim Chi 之家第二次探访'),
    note: T(
      'Gần 40 thành viên về Chùa Long Thạnh (Thủ Thừa, Long An) giao lưu và trao tặng nhu yếu phẩm cùng 10.000.000 VNĐ tiền mặt cho các em nhỏ.',
      'Nearly 40 members visited Long Thanh Pagoda (Thu Thua, Long An) to play with the children and donate essentials plus 10,000,000 VND in cash.',
      '近 40 名成员前往隆安省守承县隆盛寺陪伴孩子，并捐赠生活物资及 10,000,000 越南盾现金。'
    ),
    gifts: T(
      '5 thùng sữa, 50 phần bánh, gần 70 gấu bông, 25 bộ cờ, hơn 100 món đồ chơi và 10.000.000 VNĐ tiền mặt',
      '5 cartons of milk, 50 portions of cake, nearly 70 teddy bears, 25 board games, over 100 toys and 10,000,000 VND in cash',
      '5 箱牛奶、50 份蛋糕、近 70 个毛绒熊、25 套棋类、100 多件玩具和 10,000,000 越南盾现金'
    ),
  },
  {
    id: 'reverie-2025-06-01',
    happenedOn: '2025-06-01',
    approx: false,
    gen: 'gen2',
    kind: 'workshop',
    amount: 0,
    meals: 0,
    campaignId: 'ws-reverie-2025',
    title: T('Workshop thủ công “Reverie”', 'Creative Workshop “Reverie”', '手作工作坊“Reverie”'),
    note: T(
      'Tổ chức ngày 01/06/2025 tại Tòa nhà SOMO Tower (29 Nguyễn Khắc Nhu, Q.1), gây quỹ cho các dự án cộng đồng mùa hè.',
      'Hosted on June 1, 2025 at SOMO Tower (29 Nguyen Khac Nhu, District 1) to fund summer community activities.',
      '2025 年 6 月 1 日于第一郡 SOMO 大厦举办，为暑期社区项目筹集资金。'
    ),
    gifts: null,
  },

  /* ============================== GEN 3.0 (09/2025 – 09/2026 | ĐỔI TÊN SANG IGNISIA PTNK 10/2025) ============================== */
  {
    id: 'longdat-2025-09-02',
    happenedOn: '2025-09-02',
    approx: false,
    gen: 'gen2',
    kind: 'visit',
    amount: 0,
    meals: 0,
    campaignId: 'camp-tri-an-2-9-2025',
    title: T('Tri ân 80 năm Quốc khánh 2/9 tại Long Đất', '80th National Day tribute at Long Dat', '九二国庆 80 周年隆达感恩行'),
    note: T(
      'Chuyến thăm hỏi, giao lưu văn nghệ và trao quà tri ân tại Trung tâm Điều dưỡng Thương binh và Người có công Long Đất.',
      'Visited, performed, and presented tribute gifts at the Long Dat Veterans & Meritorious Care Center.',
      '前往隆达伤残军人疗养中心开展慰问、文艺交流与献礼活动。'
    ),
    gifts: null,
  },
  {
    id: 'rebrand-ignisia-2025-10-20',
    happenedOn: '2025-10-23',
    approx: false,
    gen: 'gen3',
    kind: 'milestone',
    amount: 0,
    meals: 0,
    campaignId: '',
    title: T('Chính thức đổi tên từ Benignity PTNK sang Ignisia PTNK', 'Rebranded from Benignity PTNK to Ignisia PTNK', '正式由 Benignity PTNK 更名为 Ignisia PTNK'),
    note: T(
      'Cột mốc chuyển mình nhận diện thương hiệu ngọn lửa Ignisia và chuẩn hóa hệ thống kênh liên hệ, minh bạch tài chính của CLB.',
      'Brand transformation milestone introducing the Ignisia flame identity and standardized club communication and transparency channels.',
      '社团品牌升级里程碑，正式启用 Ignisia 火焰标识并统一对外联络与财务透明体系。'
    ),
    gifts: null,
  },
  {
    id: 'central-2025-11',
    happenedOn: '2025-10-28',
    approx: true,
    gen: 'gen3',
    kind: 'support',
    amount: 7000000,
    meals: 0,
    campaignId: 'camp-gui-mien-trung-2025',
    title: T('Gửi miền Trung – Hỗ trợ đồng bào vùng bão lũ', 'Support for Central Vietnam flood relief', '援助越南中部灾区同胞'),
    note: T(
      'Đợt quyên góp khẩn cấp mùa bão lũ cuối tháng 10 – đầu tháng 11/2025, trao gửi 7.000.000 VNĐ hỗ trợ đồng bào miền Trung.',
      'Emergency storm and flood relief drive in late October – November 2025, contributing 7,000,000 VND to Central Vietnam communities.',
      '2025 年 10 月底至 11 月初紧急救灾募捐，向越南中部受灾群众捐助 7,000,000 越南盾。'
    ),
    gifts: null,
  },
  {
    id: 'photobooth-2025-11-15',
    happenedOn: '2025-11-15',
    approx: true,
    gen: 'gen3',
    kind: 'publication',
    amount: 0,
    meals: 0,
    campaignId: '',
    title: T('Khung ảnh Photobooth Photo Time x PTNK', 'Photo Time x PTNK Photobooth Frame', 'Photo Time x PTNK 联名自拍相框'),
    note: T(
      'Ấn phẩm khung ảnh chụp hình hợp tác cùng Photo Time dành riêng cho cộng đồng học sinh PTNK trong tháng 11/2025.',
      'Collaborative custom photobooth frame with Photo Time created for PTNK students in November 2025.',
      '2025 年 11 月与 Photo Time 联合推出的 PTNK 校园专属自拍相框文创。'
    ),
    gifts: null,
  },
  {
    id: 'nguoi-lai-do-2025-11-20',
    happenedOn: '2025-11-20',
    approx: false,
    gen: 'gen3',
    kind: 'visit',
    amount: 0,
    meals: 0,
    campaignId: 'camp-nguoi-lai-do-2025',
    title: T('Người lái đò thầm lặng 20/11', 'Silent Ferrymen – Nov 20 Charity Drive', '11·20 静默渡船人公益行动'),
    note: T(
      'Hành trình tri ân và sẻ chia nhân ngày 20/11/2025 tại Mái ấm Ánh Sáng và khu vực Mái ấm Ga Sài Gòn (Q.3).',
      'Teachers’ Day outreach sharing gifts and warmth at Anh Sang Shelter and Saigon Station Shelter in District 3.',
      '2025 年 11 月 20 日在第三郡光明之家与西贡火车站收容所开展感恩与分享活动。'
    ),
    gifts: null,
  },
  {
    id: 'pinocchia-2025-12',
    happenedOn: '2025-12-27',
    approx: false,
    gen: 'gen3',
    kind: 'workshop',
    amount: 10000000,
    meals: 0,
    campaignId: 'ws-pinocchia-2025',
    title: T('Workshop Giáng sinh “Pinocchia”', 'Christmas Workshop “Pinocchia”', '圣诞工作坊“Pinocchia”'),
    note: T(
      'Tổ chức tại PNE Building (357 Lê Hồng Phong, Q.10) với hoạt động làm đèn trang trí Noel và chocobomb; hơn 100 người tham gia, gây quỹ hơn 10.000.000 VNĐ.',
      'Held at PNE Building (357 Le Hong Phong, District 10) featuring DIY Christmas lanterns and chocobombs; over 100 attendees raising over 10,000,000 VND.',
      '在第十郡 PNE 大厦举办圣诞装饰灯与热巧炸弹手作活动，逾 100 人参与，筹款超过 10,000,000 越南盾。'
    ),
    gifts: null,
  },
  {
    id: 'meals300-2026-02',
    happenedOn: '2026-02-06',
    approx: true,
    gen: 'gen3',
    kind: 'meals',
    amount: 0,
    meals: 300,
    campaignId: 'camp-goi-gon-yeu-thuong-2026',
    title: T('Gói gọn yêu thương – 300 suất ăn Tết', '300 Tet meals of love', '春节 300 份爱心餐'),
    note: T(
      'Những ngày cận Tết Bính Ngọ, hơn 30 thành viên nấu và phát tận tay hơn 300 suất ăn ấm nóng cho các hoàn cảnh khó khăn tại TP.HCM.',
      'Ahead of Tet, over 30 members cooked and delivered more than 300 warm meals to people in need across Ho Chi Minh City.',
      '春节前夕，30 余名成员亲手烹制并向胡志明市困难群众派发 300 多份热饭。'
    ),
    gifts: null,
  },

    {
    id: 'he-trong-nang-2026-06-20',
    happenedOn: '2026-06-20',
    approx: false,
    gen: 'gen3',
    kind: 'visit',
    amount: 0,
    meals: 0,
    campaignId: 'camp-he-trong-nang-2026',
    title: T('Hè trong nắng – Ấm trong tim (Mái ấm Truyền Tin)', 'Summer Sunshine – Truyen Tin Shelter', '夏日暖阳 · 传信之家公益行'),
    note: T(
      'Chuyến đi mùa hè 2026 tại Mái ấm Truyền Tin (Q. Bình Tân): giao lưu, chơi trò chơi cùng các em nhỏ và trao quà, với sự đồng hành của nhà tài trợ hiện kim USAS Global.',
      'A summer 2026 trip to Truyen Tin Shelter (Binh Tan District): games and time with the children and gifts, supported by cash sponsor USAS Global.',
      '2026 年夏季前往平新郡传信之家：与孩子们互动、做游戏并赠送礼物，现金赞助商 USAS Global 同行支持。'
    ),
    gifts: null,
  },
  {
    id: 'vong-tay-handmade-2026-07-07',
    happenedOn: '2026-07-07',
    approx: false,
    gen: 'gen3',
    kind: 'publication',
    amount: 0,
    meals: 0,
    campaignId: 'merch-vong-tay-handmade-2026',
    title: T('Vòng tay thủ công @ignisia.handmade', 'Handmade Bracelets @ignisia.handmade', '手作公益手链 @ignisia.handmade'),
    note: T(
      'Dự án vòng tay thủ công do thành viên CLB thực hiện, dành toàn bộ lợi nhuận tiếp tục hỗ trợ các em nhỏ tại Mái ấm Truyền Tin.',
      'Member-crafted bracelet fundraiser dedicating 100% of net proceeds to supporting children at Truyen Tin Shelter.',
      '由成员亲手编织的义卖手链项目，全部收益持续资助传信之家儿童。'
    ),
    gifts: null,
  },
  {
    id: 'club-day-2026-08-26',
    happenedOn: '2026-08-26',
    approx: false,
    gen: 'gen3',
    kind: 'publication',
    amount: 0,
    meals: 0,
    campaignId: 'merch-club-day-2026',
    title: T('Ignisia Merch Collection – Club Day 2026', 'Ignisia Merch Collection – Club Day 2026', 'Ignisia 周边系列 · 2026 社团招新日'),
    note: T(
      'Gian hàng 19 tại Trường PTNK – Cơ sở Đông Hòa (ĐHQG-HCM) với bộ sưu tập áo, túi tote và phụ kiện giới hạn 30 chiếc.',
      'Booth 19 at PTNK Dong Hoa Campus (VNU-HCM) featuring a limited 30-piece Ignisia apparel and tote collection.',
      '在 PTNK 东和校区（胡志明市国家大学城）19 号展位推出限量 30 套社团服饰与帆布包。'
    ),
    gifts: null,
  },
  /* ============================== GEN 4.0 (10/2026 – NAY | IGNISIA PTNK) ============================== */
  {
    id: 'thoi-nien-khieu-2026-11-10',
    happenedOn: '2026-11-10',
    approx: true,
    gen: 'gen4',
    kind: 'milestone',
    amount: 0,
    meals: 0,
    campaignId: 'camp-thoi-nien-khieu-2026',
    title: T('Đồng hành truyền thông “Thời Niên Khiếu” – 30 năm PTNK', 'Media Partner for 30 Years of PTNK', '助力 PTNK 建校 30 周年“天才年华”传播'),
    note: T(
      'Đồng hành truyền thông chuỗi hoạt động kỷ niệm 30 năm thành lập Trường Phổ thông Năng khiếu, ĐHQG-HCM.',
      'Media collaboration celebrating the 30th anniversary of High School for the Gifted (PTNK), VNU-HCM.',
      '携手胡志明市国家大学天才高中建校 30 周年纪念系列活动开展校园传播。'
    ),
    gifts: null,
  },
  {
    id: 'wrapped-in-wonder-2026-11-24',
    happenedOn: '2026-11-24',
    approx: false,
    gen: 'gen4',
    kind: 'publication',
    amount: 0,
    meals: 0,
    campaignId: 'merch-wrapped-in-wonder-2026',
    title: T('Ấn phẩm Giáng sinh “Wrapped in Wonder”', 'Holiday Merch “Wrapped in Wonder”', '圣诞义卖文创“Wrapped in Wonder”'),
    note: T(
      'Bộ sưu tập sticker, móc khóa ngọn lửa Ignisia, móc khóa cây thông và vòng tay lễ hội gây quỹ cộng đồng cuối năm 2026 (mở đặt đến 12/12/2026).',
      'Holiday collection of stickers, Ignisia flame & Christmas tree keychains, and bracelets raising year-end community funds (orders open through Dec 12, 2026).',
      '推出圣诞贴纸、Ignisia 火焰与圣诞树钥匙扣及节日手链，为 2026 年底公益项目筹款（开放预订至 12 月 12 日）。'
    ),
    gifts: null,
  },
  {
    id: 'springlebell-2026-12-20',
    happenedOn: '2026-12-20',
    approx: false,
    gen: 'gen4',
    kind: 'workshop',
    amount: 0,
    meals: 0,
    campaignId: 'ws-springlebell-2026',
    title: T('Workshop Giáng sinh “Springlebell”', 'Christmas Workshop “Springlebell”', '圣诞工作坊“Springlebell”'),
    note: T(
      'Dự kiến tổ chức ngày 20/12/2026 tại Hội trường lầu 5, Trường PTNK – Cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5) với làm nến thơm cát, tô tượng và acoustic gây quỹ cuối năm.',
      'Scheduled for December 20, 2026 at the 5th-Floor Hall, PTNK An Dong Campus (153 Nguyen Chi Thanh, District 5), featuring sand-wax scented candles, figurine painting, and acoustic music.',
      '拟于 2026 年 12 月 20 日在 PTNK 安东校区五楼礼堂（第五郡阮志清街 153 号）举行，包含香薰砂蜡、石膏彩绘与吉他弹唱。'
    ),
    gifts: null,
  },
];