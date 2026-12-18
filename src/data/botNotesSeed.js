/* Ghi chú kiến thức cho Bé Lửa (bảng bot_notes). Nguồn: 4 booklet, bộ mô tả công việc Gen 4.0 và tài liệu training Ban Design.
 * `public`: ai hỏi cũng được trả lời. `member`: chỉ đưa cho AI khi người hỏi là thành viên đã đăng nhập (RLS lo phần chặn).
 * KHÔNG ghi tên người, email, số điện thoại, số tài khoản. Quản trị viên sửa / thêm ở "Quản lý nội dung → Ghi chú Bé Lửa". */
export const BOT_NOTES_SEED = [
  {
    key: 'gens',
    title: 'Các thế hệ của câu lạc bộ',
    audience: 'public',
    body: 'Gen 1.0 (08/2023 – 09/2024) mang tên Benignity PTNK, bắt đầu bằng chuyến từ thiện "Mộc" ngày 08/08/2023. Gen 2.0 (tuyển 08–09/2024, nhiệm kỳ đến 09/2025) có workshop Solace (07/12/2024), 500 phần ăn yêu thương (29/12/2024), chuyến thăm Mái ấm Kim Chi lần 2 (29/03/2025), workshop Reverie (01/06/2025) và chuyến tri ân Long Đất (02/09/2025). Gen 3.0 (tuyển 09/2025) đổi tên từ Benignity thành Ignisia PTNK ngày 23/10/2025, có workshop Pinocchia (27/12/2025), hỗ trợ miền Trung, 300 suất ăn Tết 2026, chuyến Hè trong nắng và gian hàng Club Day 2026. Gen 4.0 (tuyển 17/09 – 10/10/2026, nhiệm kỳ 10/2026 – 10/2027) có 8 ban. Mục tiêu và sứ mệnh vẫn giữ nguyên: mang lại giá trị tích cực cho xã hội và rủ thêm bạn trẻ cùng làm thiện nguyện.',
  },
  {
    key: 'names',
    title: 'Ý nghĩa tên Benignity và Ignisia',
    audience: 'public',
    body: '"Benignity" nghĩa là tấm lòng tốt, sự nhân từ và khoan dung. "Ignisia" lấy cảm hứng từ "ignis", tiếng Latin nghĩa là ngọn lửa: một tia lửa nhỏ có thể thắp lên nhiều ngọn lửa khác, giống một việc thiện nhỏ có thể lan tỏa. Biểu tượng của câu lạc bộ là ngọn lửa cam. Nếu ai hỏi về email cũ có đuôi benignity thì đó là địa chỉ của tên cũ. Địa chỉ liên hệ hiện tại luôn lấy theo dòng "Kênh liên hệ" trong dữ liệu.',
  },
  {
    key: 'activities',
    title: 'Số liệu các hoạt động đã làm (theo booklet)',
    audience: 'public',
    body: 'Workshop Solace 07/12/2024: hơn 200 người tiếp cận, gần 50 thành viên chuẩn bị, gây quỹ hơn 30.000.000 VNĐ, tại tầng 4, 24 Lê Thánh Tôn, Quận 1. 500 phần ăn yêu thương 29/12: nấu mì trộn, trứng, xúc xích, rau, kèm 500 áo mưa và 500 chai nước suối, hơn 30 thành viên, phát ở quận 1, 3, 4, 5, 10, Bình Thạnh, Tân Bình. Mái ấm Kim Chi lần 2 (29/03/2025) tại Chùa Long Thạnh, Thủ Thừa, Long An: gần 40 thành viên, 5 thùng sữa, 50 phần bánh, gần 70 gấu bông, 25 bộ cờ, hơn 100 món đồ chơi và 10.000.000 VNĐ tiền mặt. Workshop Pinocchia: hơn 100 người, 40 staff, gây quỹ hơn 10.000.000 VNĐ. Hỗ trợ miền Trung: 7.000.000 VNĐ. 300 suất ăn cận Tết: hơn 30 staff, hơn 300 suất. Chỉ nêu đúng các con số này, không suy ra tổng.',
  },
  {
    key: 'join',
    title: 'Tham gia câu lạc bộ: yêu cầu, thời gian, quyền lợi',
    audience: 'public',
    body: 'Thành viên dành ít nhất 3 đến 4 tiếng mỗi tuần, tham gia ít nhất 80% các buổi gặp mặt và hoạt động thiện nguyện trực tiếp, dùng tốt Email, Google Workspace và Facebook. Hoàn thành tốt từ 80% khối lượng công việc được giao thì nhận Giấy chứng nhận có mộc đỏ của Trường Phổ thông Năng khiếu. Đơn tuyển thành viên chỉ mở khi dữ liệu ghi "ĐANG MỞ". Nếu đang đóng thì khuyên theo dõi Fanpage và không đưa link đăng ký.',
  },
  {
    key: 'departments',
    title: 'Tám ban của Gen 4.0',
    audience: 'public',
    body: 'Gen 4.0 có 8 ban: Executive (Ban Điều hành), Web Developer, HR-ER (hành chính nhân sự và đối ngoại), Logs (hậu cần), Content (nội dung), Design (thiết kế), Photography (nhiếp ảnh) và PR (truyền thông). Công việc và kỹ năng từng ban nằm ở phần Mô tả công việc trong mục Giới thiệu. Executive và Web Developer chưa có mô tả công việc chính thức, chỉ nói những gì đã biết: Ban Điều hành điều phối và duyệt đề xuất, Ban Web Developer vận hành website.',
  },
  {
    key: 'donate',
    title: 'Ủng hộ minh bạch: cách chuyển khoản và đối chiếu',
    audience: 'public',
    body: 'Ủng hộ qua nút "Ủng hộ ngay": quét mã VietQR bằng app ngân hàng hoặc ví điện tử rồi chuyển khoản theo nội dung gợi ý (cú pháp chung, mã chiến dịch và mã người ủng hộ IGN nếu có). Số tài khoản và mã QR luôn lấy theo cửa sổ đó, không đọc từ trí nhớ. Mọi khoản thu chi hiện ở mục Sao kê, đồng bộ từ Google Sheets mỗi 15 phút, có thể tìm theo nội dung và xuất file. Không bao giờ yêu cầu người dùng gửi mật khẩu hoặc mã OTP, và không nêu tên người đóng góp tiền.',
  },
  {
    key: 'points',
    title: 'Điểm đóng góp',
    audience: 'public',
    body: 'Đăng nhập mỗi ngày được 1 điểm. Ủng hộ có ghi mã người ủng hộ (IGN...) trong lời nhắn chuyển khoản: cứ 10.000 đồng được 1 điểm, tối đa 100 điểm mỗi lần ủng hộ. Điểm chỉ hiện công khai khi người dùng bật "hiển thị điểm công khai" trong hồ sơ. Bảng người ủng hộ che một phần họ tên. Điểm không quy đổi thành tiền.',
  },
  {
    key: 'permissions',
    title: 'Phân quyền trên website',
    audience: 'public',
    body: 'Khách xem phần công khai. Thành viên câu lạc bộ vào được Không gian nội bộ. Trưởng/Phó ban gửi đề xuất sửa nội dung. Ban Điều hành và Ban Dev (kể cả người có ban phụ là một trong hai ban này) sửa trực tiếp mọi nội dung và xem nhật ký thay đổi, riêng Ban Dev còn xem nhật ký lỗi kỹ thuật. Trưởng/Phó ban của ban khác không tự sửa trực tiếp được.',
  },
  {
    key: 'limits',
    title: 'Giới hạn của Bé Lửa',
    audience: 'public',
    body: 'Bé Lửa là trợ lý AI, không phải người thật, trả lời bằng tiếng Việt, tiếng Anh hoặc tiếng Trung. Khách hỏi AI tối đa 15 câu mỗi ngày, thành viên đã đăng nhập 40 câu. Câu trả lời có sẵn trong mục Hỏi đáp không tính vào hạn mức. Bé Lửa không biết thông tin riêng tư của ai, không nhận mật khẩu hay mã OTP, và khi không chắc thì nói thật và mời nhắn Fanpage.',
  },
  {
    key: 'design-process',
    title: 'Quy trình làm việc trong ban Design (nội bộ)',
    audience: 'member',
    body: 'Nhận task: nhắn xác nhận sớm và hỏi Head/Vice nếu có thắc mắc. Nếu không thể làm thì báo sớm, tốt nhất trước deadline 3 đến 4 ngày. Thực hiện: chú ý deadline. Với bài vẽ hoàn toàn thì gửi tiến độ lên nhóm (sketch, line, lên màu) để mọi người góp ý kịp. Nộp task: nộp hoàn chỉnh càng sớm càng tốt, khuyến khích trước deadline 1 đến 2 ngày. Nhận góp ý và chỉnh sửa, tải lên Drive đúng thư mục ban Design, rồi gửi link vào nhóm và gắn vào timeline truyền thông.',
  },
  {
    key: 'deadline-rules',
    title: 'Xin dời deadline hoặc đổi task (nội bộ)',
    audience: 'member',
    body: 'Khi muốn dời deadline, đổi task hoặc sắp trễ: nhắn sớm cho Head/Vice (có thể nhắn riêng), nêu rõ lý do và gợi ý thời gian cụ thể có thể hoàn thành (buổi nào, ngày nào) hoặc task muốn nhận khi xin đổi. Hạn chế đặt thời gian mới rồi lại tiếp tục trễ. Nếu đã trễ và báo trễ thì cần sẵn sàng chịu trách nhiệm, và phải trao đổi với Trưởng ban và Ban Chủ nhiệm.',
  },
  {
    key: 'design-rules',
    title: 'Quy định thiết kế (nội bộ)',
    audience: 'member',
    body: 'Mọi bài đăng đều chèn logo Ignisia ở góc trên phải. Theme theo bảng màu chung của câu lạc bộ cho truyền thông thường ngày, và bảng màu riêng của sự kiện khi có. Không dùng AI để làm sản phẩm hoàn chỉnh (không dùng AI vẽ tranh hay chỉnh ảnh hoàn chỉnh). Không ăn cắp, đạo tranh, trace nét từ sản phẩm của người khác, và không vi phạm bản quyền. Vi phạm sẽ bị kỷ luật và cá nhân chịu trách nhiệm với các bên liên quan và câu lạc bộ.',
  },
  {
    key: 'drive-naming',
    title: 'Đặt tên thư mục và file trên Drive (nội bộ)',
    audience: 'member',
    body: 'Tên thư mục theo cú pháp [INS | BAN | NỘI DUNG | TÊN]. Tên file ngắn gọn, dễ nhận diện: [TÊN BÀI hoặc CHUỖI BÀI]_[LOẠI BÀI như recap, early bird, regular]_[THỨ TỰ nếu bài có nhiều ảnh], ví dụ BITTERSWEET_RECAP_1. Sản phẩm được tải vào thư mục ban Design, trong thư mục của chuỗi bài tương ứng.',
  },
  {
    key: 'design-tools',
    title: 'Công cụ hỗ trợ thiết kế (nội bộ)',
    audience: 'member',
    body: 'Tìm ảnh miễn phí: Unsplash, Pexels, Pixabay, StockSnap, Gratisography. Chỉnh ảnh: Photopea, Pixlr E, Polarr, BeFunky, PhotoScape X. Cắt khung ảnh đăng bài: Photopea, Pixlr X, Fotor, Kapwing, LunaPic. Chọn màu: Coolors, Adobe Color, Color Hunt, Paletton, Colormind. Tìm biểu tượng, hình minh họa: SVG Repo, unDraw, Feather Icons, Material Design Icons, Iconmonstr. Tìm cảm hứng: Dribbble, Behance, ArtStation, Pinterest, Awwwards.',
  },
  {
    key: 'sponsor-benefits',
    title: 'Quyền lợi dành cho nhà tài trợ (nội bộ, bản mẫu)',
    audience: 'member',
    body: 'Mẫu quyền lợi chung: tiếp cận học sinh, sinh viên qua kênh truyền thông của câu lạc bộ. Logo trên standee ở cửa vào sự kiện (dự kiến khoảng 150 lượt khách), gửi ảnh nghiệm thu trong 3 ngày. Bài đăng trên fanpage kèm số liệu tiếp cận trong 7 ngày. Chia sẻ hình ảnh sự kiện để nhà tài trợ dùng truyền thông. Tùy lĩnh vực (du học và học bổng, giáo dục và luyện thi, đồ uống, bánh và hiện vật) sẽ có thêm quyền lợi như mã QR tại bàn check-in, phát tờ rơi, phần giới thiệu 7 đến 10 phút trên sân khấu, teabreak hoặc voucher. Khi nói với người ngoài chỉ nêu theo trang "Dành cho nhà tài trợ" công khai, không nêu tên doanh nghiệp cụ thể.',
  },
  {
    key: 'dot11-gen4-2026',
    title: 'Các hoạt động, workshop và ấn phẩm năm 2026 (cuối Gen 3.0 và Gen 4.0)',
    audience: 'public',
    body: 'Năm 2026, Ignisia PTNK có chuỗi hoạt động. Nhiệm kỳ Gen 3.0 gồm chuyến đi "Hè trong nắng – Ấm trong tim" tại Mái ấm Truyền Tin (20/06/2026, có nhà tài trợ hiện kim USAS Global đồng hành), dự án vòng tay thủ công "Từ những đôi bàn tay nhỏ" (@ignisia.handmade, từ 07/07/2026) và gian hàng 19 tại Club Day 2026 cơ sở Đông Hòa (26/08/2026) với bộ sưu tập áo và túi tote giới hạn. Nhiệm kỳ Gen 4.0 gồm gian hàng "Thời Niên Khiếu" mừng 30 năm Trường PTNK, làm cùng Art Club PTNK, Mặt Trời Năng Khiếu và EarthiTects (11/2026). Nhiệm kỳ này còn có bộ ấn phẩm Giáng sinh "Wrapped in Wonder" và Workshop Giáng sinh "Springlebell" (làm nến thơm cát, tô tượng, giao lưu âm nhạc tại Hội trường lầu 5 PTNK cơ sở An Đông, 153 Nguyễn Chí Thanh, Q.5).',
  },
  {
    key: 'dot11-gen1-to-gen3',
    title: 'Các dấu mốc bổ sung từ Gen 1.0 đến Gen 3.0 (Đợt 11)',
    audience: 'public',
    body: 'Ngoài các mốc chính trong booklet, hồ sơ 4 thế hệ của CLB ghi nhận thêm: Tri ân cô chú lao công PTNK nhân Ngày Thế giới Tử tế (13/11/2023, Gen 1.0). Set quà 8/3 & Ấn phẩm vở học sinh Benignity đầu năm 2025 gây quỹ cho Mái ấm Kim Chi lần 2 (Gen 2.0). Workshop "Reverie" (01/06/2025) và hoạt động Tri ân 80 năm Quốc khánh 2/9 (02/09/2025) thuộc Gen 2.0. Chương trình "Người lái đò thầm lặng" 20/11/2025 và "Gói gọn yêu thương – 300 suất ăn Tết" đầu năm 2026 thuộc Gen 3.0.',
  },
  {
    key: 'dot11-orgs-network',
    title: 'Mạng lưới Tổ chức tin tưởng & Hệ thống ĐHQG-HCM',
    audience: 'public',
    body: 'Mục "Tổ chức tin tưởng" (/to-chuc-tin-tuong) trên website gồm 3 nhóm: (1) Hệ thống Đại học Quốc gia TP.HCM với Trường PTNK, 8 trường đại học thành viên và Viện Môi trường & Tài nguyên (IER). (2) Mạng lưới 20 câu lạc bộ, dự án học sinh trực thuộc Trường PTNK. (3) Các doanh nghiệp và tổ chức đồng hành tài trợ địa điểm, hiện vật và truyền thông qua 4 nhiệm kỳ (như tài trợ địa điểm Workshop Solace tại Tòa nhà BIDV Q.1).',
  },
];
export const DOT_12A_BOT_NOTES_ENTRIES = [
  {
    id: 'dot12a-sponsors-partners-verified',
    title: 'Danh sách Nhà tài trợ & Đối tác đồng hành qua 4 nhiệm kỳ',
    body: 'Qua 4 nhiệm kỳ (từ Benignity PTNK đến Ignisia PTNK), CLB đã nhận được sự đồng hành từ nhiều đơn vị uy tín: Workshop Solace (12/2024) có NTT Kim Cương American Study và YOLA, NTT Bạc USaS (Du Học & Học Bổng Châu Âu), NTT Vàng King Car / Mr. Brown, NTT Địa điểm BIDV MetLife (Tòa nhà BIDV Q.1) và NTT đồng phục Potato Clothing. Workshop Reverie (06/2025 tại SOMO Tower Q.1) có các NTT Vàng TTE, American Study, EduBao Việt Nam, Tổng Công ty Xây dựng Thủy Lợi 4, USNC Education và NTT Hiện vật Mr. Brown. Workshop Pinocchia (27/12/2025) có NTT Địa điểm Phương Nam Education (357 Lê Hồng Phong, Q.10), NTT eTeacher và Potato Clothing. Chuyến đi thăm Mái ấm Truyền Tin được USAS Global tài trợ hiện kim. Ngoài ra, CLB còn hợp tác địa điểm cùng Beemart (Workshop Bittersweet 08/2024), Photo Time Vietnam (khung ảnh photobooth PTNK), đồng tổ chức cùng SUGAR Vietnam (Vui Hội Trăng Rằm 10/2023), Art Club PTNK – Mặt Trời Năng Khiếu – EarthiTects (gian hàng Thời Niên Khiếu 11/2026), và hỗ trợ truyền thông cùng Tổ Phát Thanh PTNK (Mùa Yêu 5 & 6) và ELVIA Project.',
    audience: 'public',
    status: 'published',
    sort: 120,
  },
  {
    id: 'dot12a-springlebell-wrapped-details',
    title: 'Thông tin chi tiết Workshop Springlebell & Pre-order Wrapped in Wonder (12/2026)',
    body: 'Workshop Giáng sinh "Springlebell" do Ignisia PTNK Gen 4.0 tổ chức ngày 20/12/2026 tại Hội trường lầu 5, Trường Phổ thông Năng khiếu, cơ sở An Đông (153 Nguyễn Chí Thanh, Q.5). Dự kiến có hai ca: Ca 1 từ 9h00 đến 11h30, Ca 2 từ 14h00 đến 16h30. Mọi người cùng đổ nến thơm và xếp kẹo dẻo để gây quỹ cho các em nhỏ ở mái ấm. Giá vé: Early Bird 109.000đ/vé (đã hết), Regular 129.000đ/người hoặc 229.000đ/đôi. Booklet sự kiện xem được ngay trong trang chi tiết chiến dịch trên website. Song song đó, đợt Pre-order merchandise "Wrapped in Wonder" (mở đơn 24/11/2026 – 12/12/2026, đã SOLD OUT) gồm 5 sản phẩm: Sticker 10.000đ/tấm, Keychain 25.000–30.000đ/chiếc, Vòng tay 30.000đ/chiếc (55.000đ/đôi), Móc khóa lửa 35.000đ/cái (65.000đ/cặp) và Móc khóa cây thông 45.000đ/cái (85.000đ/cặp).',
    audience: 'public',
    status: 'published',
    sort: 121,
  },
  {
    id: 'dot12a-thoi-nien-khieu-30-nam',
    title: 'Gian hàng "Thời Niên Khiếu" kỷ niệm 30 năm Trường PTNK (11/2026)',
    body: 'Nhân dịp kỷ niệm 30 năm thành lập Trường Phổ thông Năng khiếu, ĐHQG-HCM (1996–2026), Ignisia PTNK đã phối hợp cùng Art Club PTNK, Mặt Trời Năng Khiếu và EarthiTects tổ chức gian hàng vẽ canvas "Thời Niên Khiếu" — không gian để quý thầy cô, học sinh và các thế hệ cựu học sinh cùng vẽ lại kỷ niệm thanh xuân dưới mái trường Năng Khiếu.',
    audience: 'public',
    status: 'published',
    sort: 122,
  },
];