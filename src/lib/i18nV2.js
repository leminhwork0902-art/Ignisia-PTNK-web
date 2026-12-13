/*
 * Bản dịch bổ sung cho các chữ tiếng Việt nằm trong code CŨ đã được vá ở v2.0
 * (tên trang, tiêu đề SEO, mục menu mới). Được gộp vào AUTO_PHRASES trong i18n.jsx.
 * Các thành phần MỚI không cần file này vì chúng tự chọn chữ theo ngôn ngữ bằng useTr().
 */
export const EXTRA_AUTO_PHRASES = {
  // Tiêu đề trang (thanh "Tổng quan / ...")
  'Trang cá nhân': { en: 'Profile', zh: '个人主页' },
  'Chỉnh sửa thông tin cá nhân': { en: 'Edit profile', zh: '编辑个人信息' },
  'Cài đặt tài khoản': { en: 'Account settings', zh: '账户设置' },
  'Ủng hộ của tôi': { en: 'My donations', zh: '我的捐赠' },

  // Menu "CLB Ignisia PTNK" > Giới thiệu
  'Câu chuyện từ Benignity đến Ignisia': {
    en: 'The story from Benignity to Ignisia',
    zh: '从 Benignity 到 Ignisia 的故事',
  },

  // Đầu trang "Giới thiệu"
  'Giới thiệu câu lạc bộ': { en: 'About the club', zh: '社团简介' },
  'Câu chuyện, sứ mệnh và những con người của IGNISIA PTNK': {
    en: 'The story, mission and people of IGNISIA PTNK',
    zh: 'IGNISIA PTNK 的故事、使命与成员',
  },

  // Tiêu đề thẻ trình duyệt
  'Giới thiệu | IGNISIA PTNK': { en: 'About | IGNISIA PTNK', zh: '简介 | IGNISIA PTNK' },
  'Trang cá nhân | IGNISIA PTNK': { en: 'Profile | IGNISIA PTNK', zh: '个人主页 | IGNISIA PTNK' },
  'Chỉnh sửa thông tin cá nhân | IGNISIA PTNK': {
    en: 'Edit profile | IGNISIA PTNK',
    zh: '编辑个人信息 | IGNISIA PTNK',
  },
  'Cài đặt tài khoản | IGNISIA PTNK': { en: 'Account settings | IGNISIA PTNK', zh: '账户设置 | IGNISIA PTNK' },
  'Ủng hộ của tôi | IGNISIA PTNK': { en: 'My donations | IGNISIA PTNK', zh: '我的捐赠 | IGNISIA PTNK' },

  // Đợt 1: bấm ảnh người đăng, ngày diễn ra workshop
  'Xem trang cá nhân': { en: 'View profile', zh: '查看个人主页' },
  'Ngày diễn ra': { en: 'Event date', zh: '举办日期' },
  'Không bắt buộc. Workshop sắp diễn ra được xếp lên đầu, đã qua xuống cuối.': {
    en: 'Optional. Upcoming workshops are listed first and past ones last.',
    zh: '选填。即将举办的工作坊排在最前，已结束的排在最后。',
  },

  // Đợt 3: bảng xếp hạng điểm đóng góp
  'Bảng xếp hạng': { en: 'Leaderboard', zh: '排行榜' },
  'Bảng xếp hạng | IGNISIA PTNK': { en: 'Leaderboard | IGNISIA PTNK', zh: '排行榜 | IGNISIA PTNK' },
  'Điểm đóng góp của các chiến sĩ': { en: 'Contribution points of our warriors', zh: '战士们的贡献积分' },
  'Điểm đóng góp của các chiến sĩ IGNISIA PTNK': {
    en: 'Contribution points of the IGNISIA PTNK warriors',
    zh: 'IGNISIA PTNK 战士们的贡献积分',
  },
  'Bảng xếp hạng điểm đóng góp của các chiến sĩ IGNISIA PTNK.': {
    en: 'Contribution leaderboard of the IGNISIA PTNK warriors.',
    zh: 'IGNISIA PTNK 战士们的贡献排行榜。',
  },

  // Mô tả tổ chức tin tưởng và tiểu sử thành viên (dữ liệu seed, Đợt 12)
  'Sân chơi học thuật hoàn toàn miễn phí với tài liệu chuyên sâu cho học sinh THCS và THPT Chuyên.': {
    en: 'A completely free academic playground with in-depth materials for middle school and specialized high school students.',
    zh: '完全免费的学术平台，为初中生和专业高中生提供深入的学习资料。',
  },
  'Dự án học đường kết nối doanh nghiệp với học sinh để phát triển kỹ năng nghề nghiệp.': {
    en: 'A school project that connects businesses with students to build career skills.',
    zh: '一个校园项目，让企业与学生对接，培养职业技能。',
  },
  'Câu lạc bộ tranh biện trường Phổ thông Năng khiếu, ĐHQG-HCM.': {
    en: 'The debate club of the VNU-HCM High School for the Gifted.',
    zh: '胡志明市国家大学附属天才高中的辩论社团。',
  },
  'Sự kiện theo mô hình TEDx, thành lập từ 2022, thông điệp Ideas Worth Spreading.': {
    en: 'A TEDx-style event founded in 2022, built around the message "Ideas Worth Spreading".',
    zh: '采用 TEDx 模式的活动，创办于 2022 年，主题是“值得传播的想法”。',
  },
  'Câu lạc bộ bóng đá học sinh của Trường Phổ thông Năng khiếu, ĐHQG-HCM.': {
    en: 'The student football club of the VNU-HCM High School for the Gifted.',
    zh: '胡志明市国家大学附属天才高中的学生足球社团。',
  },
  'CLB văn hóa Pháp duy nhất của trường, có các dự án gây quỹ hỗ trợ cộng đồng yếu thế.': {
    en: 'The school\'s only French culture club, with fundraising projects for disadvantaged communities.',
    zh: '学校唯一的法国文化社团，开展为弱势群体筹款的项目。',
  },
  'CLB âm nhạc thành lập từ 2015, hoạt động trên toàn TP.HCM.': {
    en: 'A music club founded in 2015 that performs across Ho Chi Minh City.',
    zh: '创办于 2015 年的音乐社团，活动遍及胡志明市。',
  },
  'Nhóm nhảy của học sinh PTNK, nhận biểu diễn theo lời mời.': {
    en: 'A dance group of PTNK students that performs on invitation.',
    zh: 'PTNK 学生的舞蹈团体，接受邀请演出。',
  },
  'CLB văn hóa Nhật Bản, tổ chức các lễ hội văn hóa hằng năm.': {
    en: 'A Japanese culture club that holds cultural festivals every year.',
    zh: '日本文化社团，每年举办文化节。',
  },
  'Tổ chức từ thiện phi lợi nhuận liên khoa học (IniCom), thành lập 2023.': {
    en: 'An interdisciplinary non-profit charity organization (IniCom), founded in 2023.',
    zh: '跨学科的非营利慈善组织（IniCom），成立于 2023 年。',
  },
  'CLB Môi trường duy nhất của trường, biến thông điệp sống xanh thành hành động.': {
    en: 'The school\'s only environment club, turning the green-living message into action.',
    zh: '学校唯一的环保社团，把绿色生活的理念付诸行动。',
  },
  'Dự án giả lập viện nghiên cứu hàng không vũ trụ dành cho học sinh.': {
    en: 'A project that simulates an aerospace research institute for students.',
    zh: '一个为学生模拟航空航天研究院的项目。',
  },
  'Dự án bóng chuyền của học sinh PTNK, tham gia các giải học sinh thành phố.': {
    en: 'A volleyball project of PTNK students that enters city-level school tournaments.',
    zh: 'PTNK 学生的排球项目，参加市级中学生比赛。',
  },
  'Trưởng nhóm Web Developer kiêm Thành viên Ban Hậu cần (Logs) của IGNISIA PTNK Gen 4.0. Phụ trách kiến trúc hệ thống, trang sao kê công khai và trợ lý AI Bé Lửa.': {
    en: 'Head of the Web Developer team and a member of the Logistics department (Logs) of IGNISIA PTNK Gen 4.0. Responsible for the system architecture, the public statement page and the Bé Lửa AI assistant.',
    zh: 'IGNISIA PTNK Gen 4.0 的 Web 开发组组长，同时是后勤部（Logs）成员。负责系统架构、公开收支明细页面和 Bé Lửa AI 助手。',
  },
  'Phó nhóm Web Developer (Vice Head) kiêm Thành viên Ban Hậu cần (Logs) của IGNISIA PTNK Gen 4.0. Đồng phát triển giao diện và vận hành nền tảng web chính thức của CLB.': {
    en: 'Vice head of the Web Developer team and a member of the Logistics department (Logs) of IGNISIA PTNK Gen 4.0. Co-develops the interface and runs the club\'s official website.',
    zh: 'IGNISIA PTNK Gen 4.0 的 Web 开发组副组长，同时是后勤部（Logs）成员。共同开发界面并负责社团官方网站的运行。',
  },
};
