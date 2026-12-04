import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const STORAGE_KEY = 'ignisia_ptnk_lang_v1';

export const LANGUAGES = [
  { code: 'vi', shortLabel: 'VI', htmlLang: 'vi', nextHint: 'Switch to English' },
  { code: 'en', shortLabel: 'EN', htmlLang: 'en', nextHint: '切换至简体中文' },
  { code: 'zh', shortLabel: '简中', htmlLang: 'zh-Hans', nextHint: 'Chuyển sang Tiếng Việt' },
];

/* Bộ nhớ cấp module: giữ nguyên bản gốc tiếng Việt xuyên suốt mọi lần chuyển VI <-> EN <-> ZH */
const ORIGINAL_NODE_VALUES = new WeakMap();
const LAST_APPLIED_NODE_VALUES = new WeakMap();
const ORIGINAL_ATTRS = new WeakMap();
const LAST_APPLIED_ATTRS = new WeakMap();

let baseDocumentTitle = typeof document !== 'undefined' ? document.title : '';
let lastAppliedDocumentTitle = '';

const TRANSLATIONS = {
  vi: {
    'nav.tagline': 'Thiện nguyện học sinh PTNK',
    'nav.home': 'Tổng quan',
    'nav.campaigns': 'Chiến dịch',
    'nav.campaignsFundraising': 'Chiến dịch gây quỹ',
    'nav.campaignsFundraisingDesc': 'Các dự án thiện nguyện đang mở',
    'nav.map': 'Bản đồ thiện nguyện',
    'nav.mapDesc': 'Vị trí các điểm trao quà và chiến dịch',
    'nav.scheduleClub': 'Thời khóa biểu CLB',
    'nav.scheduleClubDesc': 'Lịch hoạt động và sự kiện sắp tới',
    'nav.statement': 'Sao kê công khai',
    'nav.statementDesc': 'Từng khoản thu và chi, kèm chứng từ',
    'nav.clubIgnisia': 'CLB Ignisia PTNK',
    'nav.social': 'Bảng tin MXH',
    'nav.socialDesc': 'Hoạt động Facebook & TikTok CLB',
    'nav.aboutClub': 'Giới thiệu câu lạc bộ',
    'nav.aboutClubDesc': 'Sứ mệnh, cơ cấu và nhân sự Gen 4.0',
    'nav.internal': 'Nội bộ CLB',
    'nav.internalDrive': 'Lưu trữ (Drive tổng)',
    'nav.internalDriveDesc': 'Tài liệu, biểu mẫu và kho ảnh các ban',
    'nav.internalFeed': 'Bảng tin nội bộ',
    'nav.internalFeedDesc': 'Đăng bài, chia sẻ và thông báo CLB',
    'nav.internalTasks': 'Quản lý task',
    'nav.internalTasksDesc': 'Tiến độ đầu việc & nộp sản phẩm',
    'nav.notifTitle': 'Thông báo của bạn',
    'nav.notifReadAll': 'Đọc hết',
    'nav.notifEmpty': 'Hiện chưa có thông báo mới nào.',
    'nav.register': 'Đăng ký',
    'nav.login': 'Đăng nhập',
    'nav.logout': 'Đăng xuất',
    'nav.donate': 'Ủng hộ ngay',
    'hero.subtitle':
      'IGNISIA là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Chúng mình nhận đóng góp qua VietQR, cập nhật thu chi tự động từ Google Sheets và công khai biên bản bàn giao sau mỗi chuyến đi.',
    'hero.ctaDonate': 'Quyên góp qua VietQR',
    'hero.ctaStatement': 'Xem sao kê',
    'hero.copyAccount': 'Sao chép',
    'hero.copied': 'Đã chép',
    'hero.fundPrefix': 'Quỹ thiện nguyện',
    'hero.statIn': 'Tổng thu vào',
    'hero.statInSub': 'lượt đóng góp ghi nhận',
    'hero.statOut': 'Tổng chi ra',
    'hero.statOutSub': 'khoản chi công khai',
    'hero.statBalance': 'Số dư quỹ hiện tại',
    'hero.statBalanceSub': 'Thu trừ chi theo sao kê',
    'hero.exploreTitle': 'Các mục trên trang',
    'hero.exploreSub': 'Chiến dịch, sao kê, bảng tin và thông tin về nhân sự.',
    'hero.cardCampTitle': 'Chiến dịch gây quỹ',
    'hero.cardCampSub': 'chiến dịch đang hiển thị',
    'hero.cardCampDesc': 'Mục tiêu, tiến độ quyên góp và hồ sơ nghiệm thu của từng chiến dịch.',
    'hero.cardStmtTitle': 'Sao kê công khai',
    'hero.cardStmtSub': 'giao dịch đã ghi',
    'hero.cardStmtDesc':
      'Từng khoản thu và chi, kèm chứng từ khi có. Dữ liệu lấy từ Google Sheets của câu lạc bộ.',
    'hero.cardSocialTitle': 'Bảng tin và hoạt động',
    'hero.cardSocialSub': 'Facebook và TikTok',
    'hero.cardSocialDesc': 'Ảnh, bài viết và video từ các chuyến đi.',
    'hero.cardAboutTitle': 'Tổ chức và nhân sự',
    'hero.cardAboutSub': 'thành viên, 8 ban',
    'hero.cardAboutDesc': 'Sứ mệnh, các ban và Ban Điều Hành.',
    'stmt.title': 'Thu chi và chứng từ công khai',
    'stmt.subtitle':
      'Số liệu lấy từ Google Sheets của câu lạc bộ và cập nhật định kỳ 15 phút một lần.',
    'stmt.liveBadge': 'Đã đồng bộ từ Google Sheets',
    'stmt.emptyBadge': 'Google Sheets chưa có giao dịch',
    'stmt.exportCsv': 'Xuất CSV',
    'stmt.refresh': 'Làm mới',
    'stmt.chartTitle': 'Thu và chi theo ngày',
    'stmt.updatedAt': 'Cập nhật lúc:',
    'stmt.chartIn': 'Thu vào (VNĐ)',
    'stmt.chartOut': 'Chi ra (VNĐ)',
    'stmt.searchPlaceholder': 'Tìm theo tên người gửi, nội dung chuyển khoản hoặc mã giao dịch',
    'stmt.all': 'Tất cả',
    'stmt.in': 'Thu vào',
    'stmt.out': 'Chi ra',
    'stmt.campaignPrefix': 'Chiến dịch:',
    'stmt.reset': 'Đặt lại',
    'stmt.summaryIn': 'Thu',
    'stmt.summaryOut': 'Chi',
    'stmt.summaryDiff': 'Chênh lệch',
    'stmt.colTime': 'Thời gian / mã GD',
    'stmt.colSender': 'Người gửi / đơn vị',
    'stmt.colNote': 'Nội dung giao dịch',
    'stmt.colCampaign': 'Chiến dịch',
    'stmt.colReceipt': 'Chứng từ',
    'stmt.colAmount': 'Số tiền',
    'stmt.emptyFiltered': 'Không tìm thấy giao dịch phù hợp với điều kiện lọc hiện tại.',
    'stmt.emptyDefault':
      'Chưa có giao dịch nào trên bảng sao kê. Giao dịch sẽ hiện ra khi Google Sheets của câu lạc bộ có dữ liệu.',
    'stmt.viewReceipt': 'Xem chứng từ',
    'stmt.loadMore': 'Xem thêm giao dịch',
    'stmt.receiptModalTitle': 'Chứng từ giao dịch',
    'stmt.openNewTab': 'Mở tab mới',
    'stmt.receiptPdfTitle': 'Chứng từ dạng PDF hoặc thư mục Drive',
    'stmt.receiptPdfDesc':
      'Trình duyệt không hiển thị trực tiếp định dạng tệp này. Bấm nút bên dưới để mở toàn bộ hồ sơ chứng từ.',
    'stmt.openDrive': 'Mở chứng từ trên Google Drive',
    'hero.title': 'Câu lạc bộ thiện nguyện học sinh PTNK, thu chi công khai từng khoản',
    'hero.accountTitle': 'Tài khoản nhận quỹ',
    'hero.accountOwner': 'Chủ tài khoản',
    'hero.accountBank': 'Ngân hàng hoặc ví',
    'hero.accountNumber': 'Số tài khoản',
    'hero.ledgerTitle': 'Sổ thu chi hiện tại',
    'hero.statSync': 'Cập nhật lần cuối',
    'hero.syncLive': 'Đã đồng bộ từ Google Sheets',
    'hero.syncOffline': 'Chưa kết nối nguồn dữ liệu',
    'hero.syncPending': 'Đang tải dữ liệu',
  },
  en: {
    'nav.tagline': 'PTNK student charity',
    'nav.home': 'Overview',
    'nav.campaigns': 'Campaigns',
    'nav.campaignsFundraising': 'Fundraising Campaigns',
    'nav.campaignsFundraisingDesc': 'Active community & charity projects',
    'nav.map': 'Charity Map',
    'nav.mapDesc': 'Gift handover points and campaign locations',
    'nav.scheduleClub': 'Club Schedule',
    'nav.scheduleClubDesc': 'Upcoming activities and events',
    'nav.statement': 'Public statement',
    'nav.statementDesc': 'Every income and expense, with receipts',
    'nav.clubIgnisia': 'IGNISIA PTNK',
    'nav.social': 'Social Feed',
    'nav.socialDesc': 'Official Facebook & TikTok updates',
    'nav.aboutClub': 'About the Club',
    'nav.aboutClubDesc': 'Mission, structure and the Gen 4.0 team',
    'nav.internal': 'Club Workspace',
    'nav.internalDrive': 'Storage (Main Drive)',
    'nav.internalDriveDesc': 'Documents, templates and photo archives of each department',
    'nav.internalFeed': 'Internal Feed',
    'nav.internalFeedDesc': 'Posts, sharing and club announcements',
    'nav.internalTasks': 'Task manager',
    'nav.internalTasksDesc': 'Deliverables & deadline tracking',
    'nav.notifTitle': 'Your Notifications',
    'nav.notifReadAll': 'Mark all read',
    'nav.notifEmpty': 'No new notifications right now.',
    'nav.register': 'Sign Up',
    'nav.login': 'Sign In',
    'nav.logout': 'Sign Out',
    'nav.donate': 'Donate Now',
    'hero.subtitle':
      'IGNISIA is a charity club run by students of the VNU-HCM High School for the Gifted (PTNK). We accept donations through VietQR, update income and expenses automatically from Google Sheets, and publish a handover report after every trip.',
    'hero.ctaDonate': 'Donate via VietQR',
    'hero.ctaStatement': 'View the statement',
    'hero.copyAccount': 'Copy',
    'hero.copied': 'Copied',
    'hero.fundPrefix': 'Charity fund',
    'hero.statIn': 'Total income',
    'hero.statInSub': 'donations recorded',
    'hero.statOut': 'Total spent',
    'hero.statOutSub': 'public expenses',
    'hero.statBalance': 'Current fund balance',
    'hero.statBalanceSub': 'Income minus expenses',
    'hero.exploreTitle': 'On this site',
    'hero.exploreSub':
      'Campaigns, the statement, the news feed and the people behind the club.',
    'hero.cardCampTitle': 'Fundraising campaigns',
    'hero.cardCampSub': 'campaigns listed',
    'hero.cardCampDesc': 'Goal, fundraising progress and acceptance report of each campaign.',
    'hero.cardStmtTitle': 'Public statement',
    'hero.cardStmtSub': 'transactions recorded',
    'hero.cardStmtDesc':
      'Every income and expense, with receipts where available. Data comes from the club\'s Google Sheets.',
    'hero.cardSocialTitle': 'News feed and activities',
    'hero.cardSocialSub': 'Facebook and TikTok',
    'hero.cardSocialDesc': 'Photos, posts and videos from our trips.',
    'hero.cardAboutTitle': 'Organization and people',
    'hero.cardAboutSub': 'members, 8 departments',
    'hero.cardAboutDesc': 'Mission, departments and the Executive Board.',
    'stmt.title': 'Public income, expenses and receipts',
    'stmt.subtitle':
      'Figures come from the club\'s Google Sheets and refresh every 15 minutes.',
    'stmt.liveBadge': 'Synced from Google Sheets',
    'stmt.emptyBadge': 'No transactions in Google Sheets yet',
    'stmt.exportCsv': 'Export CSV',
    'stmt.refresh': 'Refresh',
    'stmt.chartTitle': 'Income and expenses by day',
    'stmt.updatedAt': 'Updated at:',
    'stmt.chartIn': 'Income (VND)',
    'stmt.chartOut': 'Expense (VND)',
    'stmt.searchPlaceholder': 'Search by sender, transfer note or transaction ID',
    'stmt.all': 'All',
    'stmt.in': 'Income',
    'stmt.out': 'Expense',
    'stmt.campaignPrefix': 'Campaign:',
    'stmt.reset': 'Reset',
    'stmt.summaryIn': 'Income',
    'stmt.summaryOut': 'Expense',
    'stmt.summaryDiff': 'Net Balance',
    'stmt.colTime': 'Date / TX ID',
    'stmt.colSender': 'Sender / payee',
    'stmt.colNote': 'Transaction note',
    'stmt.colCampaign': 'Campaign',
    'stmt.colReceipt': 'Receipt',
    'stmt.colAmount': 'Amount',
    'stmt.emptyFiltered': 'No transactions match your current filter criteria.',
    'stmt.emptyDefault':
      'No transactions yet. They will appear once the club\'s Google Sheets has data.',
    'stmt.viewReceipt': 'View receipt',
    'stmt.loadMore': 'Load more transactions',
    'stmt.receiptModalTitle': 'Transaction Receipt',
    'stmt.openNewTab': 'Open in new tab',
    'stmt.receiptPdfTitle': 'PDF Document or Drive Folder',
    'stmt.receiptPdfDesc':
      'Browser preview is unavailable for this file type. Click below to view the full receipt archive.',
    'stmt.openDrive': 'Open Receipt on Google Drive',
    'hero.title':
      'A student charity club at PTNK, with every donation and expense made public',
    'hero.accountTitle': 'Fund account',
    'hero.accountOwner': 'Account holder',
    'hero.accountBank': 'Bank or wallet',
    'hero.accountNumber': 'Account number',
    'hero.ledgerTitle': 'Current ledger',
    'hero.statSync': 'Last updated',
    'hero.syncLive': 'Synced from Google Sheets',
    'hero.syncOffline': 'Data source not connected',
    'hero.syncPending': 'Loading data',
  },
  zh: {
    'nav.tagline': 'PTNK 学生公益',
    'nav.home': '总览',
    'nav.campaigns': '公益项目',
    'nav.campaignsFundraising': '募捐公益项目',
    'nav.campaignsFundraisingDesc': '正在进行的公益与社区项目',
    'nav.map': '公益地图',
    'nav.mapDesc': '赠礼地点与项目所在地',
    'nav.scheduleClub': '社团日程表',
    'nav.scheduleClubDesc': '近期活动与事件',
    'nav.statement': '公开收支明细',
    'nav.statementDesc': '每一笔收支及凭证',
    'nav.clubIgnisia': 'IGNISIA PTNK 社团',
    'nav.social': '社交动态',
    'nav.socialDesc': 'Facebook 与 TikTok 官方动态',
    'nav.aboutClub': '关于社团',
    'nav.aboutClubDesc': '使命、架构与 Gen 4.0 成员',
    'nav.internal': '社团内部',
    'nav.internalDrive': '云端资料库 (Drive)',
    'nav.internalDriveDesc': '各部门的文档、表格与照片库',
    'nav.internalFeed': '内部公告栏',
    'nav.internalFeedDesc': '发帖、分享与社团公告',
    'nav.internalTasks': '任务管理',
    'nav.internalTasksDesc': '工作进度与成果提交',
    'nav.notifTitle': '您的通知',
    'nav.notifReadAll': '全部已读',
    'nav.notifEmpty': '暂无新通知。',
    'nav.register': '注册',
    'nav.login': '登录',
    'nav.logout': '退出登录',
    'nav.donate': '立即捐赠',
    'hero.subtitle':
      'IGNISIA 是胡志明市国家大学附属天才高中（PTNK）学生的公益社团。我们通过 VietQR 接收捐款，收支自动从 Google Sheets 更新，并在每次行程结束后公开交接报告。',
    'hero.ctaDonate': '通过 VietQR 捐赠',
    'hero.ctaStatement': '查看收支明细',
    'hero.copyAccount': '复制账号',
    'hero.copied': '已复制',
    'hero.fundPrefix': '公益基金',
    'hero.statIn': '收入总额',
    'hero.statInSub': '笔已记录捐赠',
    'hero.statOut': '支出总额',
    'hero.statOutSub': '笔公开支出',
    'hero.statBalance': '当前基金余额',
    'hero.statBalanceSub': '收入减去支出',
    'hero.exploreTitle': '本站栏目',
    'hero.exploreSub': '公益项目、收支明细、动态资讯和成员信息。',
    'hero.cardCampTitle': '募捐项目',
    'hero.cardCampSub': '个项目已列出',
    'hero.cardCampDesc': '每个项目的目标、筹款进度和验收报告。',
    'hero.cardStmtTitle': '公开收支明细',
    'hero.cardStmtSub': '笔交易已记录',
    'hero.cardStmtDesc': '每一笔收支，有凭证时一并展示。数据来自社团的 Google Sheets。',
    'hero.cardSocialTitle': '动态与活动',
    'hero.cardSocialSub': 'Facebook 与 TikTok',
    'hero.cardSocialDesc': '来自各次行程的照片、文章和视频。',
    'hero.cardAboutTitle': '组织与成员',
    'hero.cardAboutSub': '名成员，8 个部门',
    'hero.cardAboutDesc': '使命、各部门与执行委员会。',
    'stmt.title': '公开的收支与凭证',
    'stmt.subtitle': '数据来自社团的 Google Sheets，每 15 分钟更新一次。',
    'stmt.liveBadge': '已从 Google Sheets 同步',
    'stmt.emptyBadge': 'Google Sheets 中暂无交易',
    'stmt.exportCsv': '导出 CSV',
    'stmt.refresh': '刷新',
    'stmt.chartTitle': '每日收入与支出',
    'stmt.updatedAt': '更新时间：',
    'stmt.chartIn': '收入 (VNĐ)',
    'stmt.chartOut': '支出 (VNĐ)',
    'stmt.searchPlaceholder': '按付款人、转账内容或交易编号搜索',
    'stmt.all': '全部',
    'stmt.in': '收入',
    'stmt.out': '支出',
    'stmt.campaignPrefix': '项目：',
    'stmt.reset': '重置',
    'stmt.summaryIn': '收入',
    'stmt.summaryOut': '支出',
    'stmt.summaryDiff': '收支结余',
    'stmt.colTime': '时间 / 交易编号',
    'stmt.colSender': '付款人 / 单位',
    'stmt.colNote': '交易内容',
    'stmt.colCampaign': '所属项目',
    'stmt.colReceipt': '凭证',
    'stmt.colAmount': '金额',
    'stmt.emptyFiltered': '未找到符合当前筛选条件的交易记录。',
    'stmt.emptyDefault': '暂无交易。社团的 Google Sheets 有数据后会自动显示。',
    'stmt.viewReceipt': '查看凭证',
    'stmt.loadMore': '查看更多交易',
    'stmt.receiptModalTitle': '交易凭证',
    'stmt.openNewTab': '在新标签页打开',
    'stmt.receiptPdfTitle': 'PDF 文件或 Google Drive 文件夹',
    'stmt.receiptPdfDesc': '浏览器无法直接预览此格式，请点击下方按钮打开完整凭证档案。',
    'stmt.openDrive': '在 Google Drive 中打开凭证',
    'hero.title': 'PTNK 学生公益社团，每一笔收支都公开可查',
    'hero.accountTitle': '收款账户',
    'hero.accountOwner': '账户持有人',
    'hero.accountBank': '银行或电子钱包',
    'hero.accountNumber': '账号',
    'hero.ledgerTitle': '当前收支账目',
    'hero.statSync': '最近更新',
    'hero.syncLive': '已从 Google Sheets 同步',
    'hero.syncOffline': '尚未连接数据源',
    'hero.syncPending': '正在加载数据',
  },
};

const AUTO_PHRASES = {
  // 0. Tiêu đề SEO & Thông báo xác nhận hệ thống
  'IGNISIA PTNK — Nền tảng Thiện nguyện & Sao kê Minh bạch 24/7': {
    en: 'IGNISIA PTNK — 24/7 Transparent Charity & Ledger Platform',
    zh: 'IGNISIA PTNK — 24/7 公开透明公益与账目公示平台',
  },
  'Chiến dịch Gây quỹ — IGNISIA PTNK': {
    en: 'Fundraising Campaigns — IGNISIA PTNK',
    zh: '募捐公益项目 — IGNISIA PTNK',
  },
  'Thời khóa biểu & Lịch Hoạt động — IGNISIA PTNK': {
    en: 'Club Schedule & Activities — IGNISIA PTNK',
    zh: '社团日程表与活动安排 — IGNISIA PTNK',
  },
  'Bản đồ Thiện nguyện — IGNISIA PTNK': {
    en: 'Charity Map — IGNISIA PTNK',
    zh: '公益地图 — IGNISIA PTNK',
  },
  'Sao kê Minh bạch 24/7 — IGNISIA PTNK': {
    en: '24/7 Transparent Ledger — IGNISIA PTNK',
    zh: '24/7 透明账目 — IGNISIA PTNK',
  },
  'Bảng tin MXH & Hoạt động — IGNISIA PTNK': {
    en: 'Social Feed & Activities — IGNISIA PTNK',
    zh: '社交动态与活动 — IGNISIA PTNK',
  },
  'Tổ chức & Nhân sự — IGNISIA PTNK': {
    en: 'Organization & Team — IGNISIA PTNK',
    zh: '组织架构与成员 — IGNISIA PTNK',
  },
  'Không gian Nội bộ CLB — IGNISIA PTNK': {
    en: 'Club Internal Workspace — IGNISIA PTNK',
    zh: '社团内部工作区 — IGNISIA PTNK',
  },
  'Không thể tải dữ liệu từ Apps Script': {
    en: 'Unable to load data from Apps Script',
    zh: '无法从 Apps Script 加载数据',
  },
  'Bạn có chắc muốn xóa điểm tiếp nhận này khỏi bản đồ không?': {
    en: 'Are you sure you want to remove this drop-off hub from the map?',
    zh: '确定要从地图上删除此接收点吗？',
  },
  'Bạn có chắc muốn xóa đầu việc này không?': {
    en: 'Are you sure you want to delete this task?',
    zh: '确定要删除此任务吗？',
  },
  'Bạn có chắc muốn xóa thông báo này không?': {
    en: 'Are you sure you want to delete this announcement?',
    zh: '确定要删除此公告吗？',
  },
  'Bạn có chắc muốn xóa chiến dịch này khỏi danh sách không?': {
    en: 'Are you sure you want to remove this campaign from the list?',
    zh: '确定要从列表中删除此项目吗？',
  },
  'Bạn có chắc muốn xóa thành viên này khỏi danh sách tổ chức không?': {
    en: 'Are you sure you want to remove this member from the organization?',
    zh: '确定要从组织名录中删除此成员吗？',
  },
  'Bạn có chắc muốn xóa hoạt động này khỏi thời khóa biểu CLB không?': {
    en: 'Are you sure you want to delete this event from the club schedule?',
    zh: '确定要从社团日程表中删除此活动吗？',
  },
  'Khôi phục toàn bộ thông tin chung về cấu hình mặc định ban đầu?': {
    en: 'Restore all general club information to default settings?',
    zh: '是否将所有通用信息恢复为初始默认设置？',
  },
  'Ảnh tải trực tiếp nên nhỏ hơn 1.5MB (hoặc bạn có thể dán link ảnh trực tiếp).': {
    en: 'Direct image uploads should be under 1.5MB (or paste an image URL directly).',
    zh: '直接上传的图片请小于 1.5MB（或直接粘贴图片链接）。',
  },
  'Chưa cấu hình VITE_CLOUDINARY_CLOUD_NAME và VITE_CLOUDINARY_UPLOAD_PRESET. Bạn có thể dán trực tiếp link ảnh vào ô bên trái.': {
    en: 'Cloudinary is not configured yet. You can paste an image link directly in the input field.',
    zh: '尚未配置 Cloudinary，您可以直接在左侧输入框粘贴图片链接。',
  },

  // 1. Mảnh JSX tách biến động
  'Tất cả (': { en: 'All (', zh: '全部 (' },
  'Đã diễn ra (': { en: 'Completed (', zh: '已结束 (' },
  'Đã nghiệm thu (': { en: 'Verified (', zh: '已验收 (' },
  'Tất cả dấu chỉ (': { en: 'All Pins (', zh: '全部标记 (' },
  'Chiến dịch đã đi (': { en: 'Campaigns (', zh: '公益项目 (' },
  'Điểm tiếp nhận (': { en: 'Drop-off Hubs (', zh: '接收点 (' },
  'Hoạt động (': { en: 'Events (', zh: '活动 (' },
  'Bảng tin CLB (': { en: 'Club Feed (', zh: '社团动态 (' },
  'Quản lý Task (': { en: 'Task Manager (', zh: '任务管理 (' },
  'Chiến dịch gây quỹ (': { en: 'Fundraising Campaigns (', zh: '募捐公益项目 (' },
  'Thời khóa biểu câu lạc bộ (': { en: 'Club Schedule (', zh: '社团日程表 (' },
  'Còn': { en: '', zh: '剩余' },
  'ngày': { en: 'days left', zh: '天' },
  'ảnh)': { en: 'photos)', zh: '张图片)' },
  'lượt ủng hộ': { en: 'supporters', zh: '人次支持' },
  'chiến dịch đang mở': { en: 'active campaigns', zh: '个进行中项目' },
  'giao dịch công khai': { en: 'public transactions', zh: '笔公开交易' },
  'thành viên •': { en: 'members •', zh: '名成员 •' },
  'ban': { en: 'departments', zh: '个部门' },
  'Đang chọn:': { en: 'Selected:', zh: '当前选中：' },
  'Chiến dịch:': { en: 'Campaign:', zh: '项目：' },
  'Phụ trách:': { en: 'Assignee:', zh: '负责人：' },
  'Thời gian:': { en: 'Time:', zh: '时间：' },
  'Địa điểm:': { en: 'Location:', zh: '地点：' },
  'Nội dung chi tiết:': { en: 'Details:', zh: '详细内容：' },
  'Đơn vị tiếp nhận:': { en: 'Recipient Organization:', zh: '接收单位：' },
  'Tổng quỹ tiếp nhận:': { en: 'Total Fund Received:', zh: '接收善款总额：' },
  'Phân ban của bạn:': { en: 'Your Department:', zh: '您的所属部门：' },
  'Hoạt động •': { en: 'Event •', zh: '活动 •' },
  'Thành viên •': { en: 'Member •', zh: '成员 •' },
  'Quyền Quản lý •': { en: 'Manager Access •', zh: '管理员权限 •' },
  'Thành viên CLB •': { en: 'Club Member •', zh: '社团成员 •' },
  'Điểm triển khai chiến dịch': { en: 'Campaign site:', zh: '项目实施地点：' },
  'Hoạt động do': { en: 'Organized by', zh: '主办部门：' },
  'Hoạt động đã tổng kết. Không ghi nhận giao dịch mới chứa mã': {
    en: 'Activity concluded. No new transactions recorded with code',
    zh: '活动已总结，自动账目中未记录包含代码的新交易：',
  },
  'trên bảng sao kê tự động.': {
    en: 'on the automated ledger.',
    zh: '（自动同步账目）。',
  },
  'Chưa ghi nhận giao dịch chuyển khoản chứa mã': {
    en: 'No transfer transactions recorded yet with code',
    zh: '自动账目中暂未记录包含代码的转账：',
  },
  'trên bảng sao kê tự động. Hãy là người đầu tiên đồng hành cùng hoạt động!': {
    en: 'on the automated ledger. Be the first to support this activity!',
    zh: '。成为第一位支持此活动的爱心人士吧！',
  },
  'Cảm ơn tấm lòng của bạn! 🧡 Bạn có thể bấm nút': {
    en: 'Thank you for your kindness! 🧡 You can click the',
    zh: '感谢您的爱心！🧡 您可以点击',
  },
  'Tình hình quỹ công khai tại mục': {
    en: 'Public fund status is available in',
    zh: '公开基金实时状态请查看',
  },
  'ở góc trên để tạo task cho các ban.': {
    en: 'at the top corner to assign tasks to departments.',
    zh: '（位于右上角）为各部门创建任务。',
  },
  'Tài khoản của bạn hiện thuộc ban': {
    en: 'Your account is currently assigned to',
    zh: '您的账号当前所属部门为',
  },
  'Vui lòng chọn đúng mục': {
    en: 'Please select',
    zh: '请在上方选择对应栏目',
  },
  'ở thanh phía trên.': {
    en: 'in the bar above.',
    zh: '。',
  },

  // 2. Điều hướng, Header trang phụ & Footer
  'Quay lại Tổng quan': { en: 'Back to Overview', zh: '返回总览' },
  'Tổng quan': { en: 'Overview', zh: '总览' },
  'Trang chủ': { en: 'Home', zh: '首页' },
  'Quay lại danh sách': { en: 'Back to List', zh: '返回列表' },
  'Chiến dịch & Lịch hoạt động': { en: 'Campaigns & Schedule', zh: '公益项目与日程' },
  'Chiến dịch gây quỹ': { en: 'Fundraising Campaigns', zh: '募捐公益项目' },
  'Thời khóa biểu câu lạc bộ': { en: 'Club Schedule', zh: '社团日程表' },
  'Thời khóa biểu CLB': { en: 'Club Schedule', zh: '社团日程表' },
  'Bản đồ thiện nguyện': { en: 'Charity Map', zh: '公益地图' },
  'Sao kê minh bạch 24/7': { en: '24/7 Transparent Ledger', zh: '24/7 透明账目' },
  'Nền tảng Thiện nguyện Minh bạch 24/7': {
    en: '24/7 Transparent Charity Platform',
    zh: '24/7 公开透明公益平台',
  },
  'Bảng tin MXH & Hoạt động': { en: 'Social Feed & Activities', zh: '社交动态与活动' },
  'Bảng tin MXH': { en: 'Social Feed', zh: '社交动态' },
  'Tổ chức & Nhân sự': { en: 'Organization & Team', zh: '组织与成员' },
  'Không gian Nội bộ CLB': { en: 'Club Internal Workspace', zh: '社团内部工作区' },
  'Điều hướng nhanh': { en: 'Quick Navigation', zh: '快速导航' },
  'Tài khoản tiếp nhận & Kết nối': {
    en: 'Receiving Account & Connect',
    zh: '收款账户与联系我们',
  },
  'Mở menu điều hướng': { en: 'Open Navigation Menu', zh: '打开导航菜单' },
  'Điều hướng chính': { en: 'Main Navigation', zh: '主导航' },
  'Đóng thanh điều hướng': { en: 'Close Navigation Drawer', zh: '关闭导航栏' },
  'Tìm kiếm sao kê...': { en: 'Search ledger...', zh: '搜索账目...' },
  'Tìm kiếm': { en: 'Search', zh: '搜索' },
  'Tìm': { en: 'Search', zh: '搜索' },
  'PTNK ĐHQG-HCM': { en: 'VNU-HCM PTNK', zh: '胡志明市国家大学天才高中' },
  'Trường Phổ thông Năng khiếu — ĐHQG-HCM': {
    en: 'VNU-HCM High School for the Gifted (PTNK)',
    zh: '胡志明市国家大学附属天才高中 (PTNK)',
  },
  'Trường Phổ thông Năng khiếu (ĐHQG-HCM)': {
    en: 'VNU-HCM High School for the Gifted (PTNK)',
    zh: '胡志明市国家大学附属天才高中 (PTNK)',
  },
  'Trường Phổ thông Năng khiếu ĐHQG-HCM': {
    en: 'VNU-HCM High School for the Gifted (PTNK)',
    zh: '胡志明市国家大学附属天才高中 (PTNK)',
  },
  'IGNISIA PTNK (Gen 4.0) là câu lạc bộ thiện nguyện học sinh trực thuộc Trường Phổ thông Năng khiếu ĐHQG-HCM. Chúng mình kết nối trái tim trẻ trung, lan tỏa yêu thương qua các chiến dịch hỗ trợ trẻ em, cộng đồng khó khăn và công khai sao kê 100% theo thời gian thực.': {
    en: 'IGNISIA PTNK (Gen 4.0) is the official student charity club of VNU-HCM High School for the Gifted (PTNK). We connect youthful hearts and spread kindness through campaigns supporting children and underserved communities, with 100% real-time financial transparency.',
    zh: 'IGNISIA PTNK (Gen 4.0) 是隶属于胡志明市国家大学附属天才高中（PTNK）的学生公益社团。我们凝聚青年爱心，通过帮扶儿童与困难群体的公益项目传递温暖，并实现 100% 实时公开透明账目。',
  },
  'Theo dõi các dự án thiện nguyện, kế hoạch hoạt động và tiến độ thực hiện của IGNISIA PTNK': {
    en: 'Track charity projects, activity plans, and progress of IGNISIA PTNK',
    zh: '追踪 IGNISIA PTNK 的公益项目、活动计划与执行进度',
  },
  'Khám phá vị trí các chiến dịch cộng đồng, mái ấm đồng hành và điểm tiếp nhận quyên góp của IGNISIA PTNK trên Google Maps': {
    en: 'Explore community campaign locations, partner shelters, and IGNISIA PTNK donation hubs on Google Maps',
    zh: '在 Google 地图上探索 IGNISIA PTNK 的社区公益项目地点、合作福利院与捐赠接收点',
  },
  'Công khai toàn bộ biến động thu – chi và chứng từ giải ngân theo thời gian thực': {
    en: 'Real-time public disclosure of all incoming/outgoing transactions and disbursement receipts',
    zh: '实时公开所有收支变动与拨款凭证',
  },
  'Hình ảnh thực tế, bài viết Fanpage và video hành trình thiện nguyện của IGNISIA PTNK': {
    en: 'Field photos, Fanpage posts, and videos from IGNISIA PTNK charity journeys',
    zh: 'IGNISIA PTNK 公益旅程的实地照片、主页动态与视频',
  },

  // 3. Bản đồ Thiện nguyện Việt Nam
  'Bản đồ Dấu chân Thiện nguyện Việt Nam': {
    en: 'Vietnam Charity Footprint Map',
    zh: '越南公益足迹地图',
  },
  'Hành trình IGNISIA PTNK khắp Việt Nam': {
    en: 'IGNISIA PTNK Journeys Across Vietnam',
    zh: 'IGNISIA PTNK 遍布越南的公益足迹',
  },
  'Mỗi dấu chỉ đỏ trên bản đồ Google Maps là một địa điểm câu lạc bộ đã triển khai chiến dịch. Bấm trực tiếp vào dấu chỉ đỏ để xem chi tiết chiến dịch và hồ sơ giải ngân.': {
    en: 'Each red pin on Google Maps marks a location where our club has carried out a campaign. Click directly on any red pin to view campaign details and disbursement records.',
    zh: 'Google 地图上的每个红色图钉都代表社团开展过公益项目的地点。直接点击红色图钉即可查看项目详情与拨款档案。',
  },
  'Bấm vào dấu chỉ đỏ bất kỳ để mở Chi tiết chiến dịch từ tab Chiến dịch': {
    en: 'Click any red pin to open Campaign Details from the Campaigns tab',
    zh: '点击任意红色图钉，在“公益项目”标签页中查看项目详情',
  },
  'dấu chỉ đỏ': { en: 'red pins', zh: '红色图钉' },
  'Mở trang Bản đồ toàn màn hình': {
    en: 'Open Fullscreen Map Page',
    zh: '打开全屏地图页面',
  },
  'Thêm điểm tiếp nhận': { en: 'Add Drop-off Hub', zh: '添加捐赠接收点' },
  'Toàn Việt Nam (Ghim đỏ)': { en: 'All Vietnam (Red Pins)', zh: '全越南（红色标记）' },
  'Phóng to địa điểm': { en: 'Zoom to Location', zh: '放大查看地点' },
  'Phóng to': { en: 'Zoom In', zh: '放大' },
  'Xem chi tiết chiến dịch': { en: 'View Campaign Details', zh: '查看项目详情' },
  'Chi tiết chiến dịch': { en: 'Campaign Details', zh: '项目详情' },
  'Mở ứng dụng Google Maps': { en: 'Open in Google Maps', zh: '在 Google 地图中打开' },
  'Đang ghim': { en: 'Pinned', zh: '已标记' },
  'Chỉ đường': { en: 'Directions', zh: '路线导航' },
  'Nhãn phân loại': { en: 'Category Label', zh: '分类标签' },
  'Địa chỉ hiển thị *': { en: 'Display Address *', zh: '显示地址 *' },
  'Mô tả hoạt động': { en: 'Activity Description', zh: '活动描述' },
  'Điểm tiếp nhận CLB': { en: 'Club Drop-off Hub', zh: '社团捐赠接收点' },
  'Chiến dịch đã đi': { en: 'Completed Campaigns', zh: '已开展项目' },
  'Tra cứu Google Maps': { en: 'Google Maps Lookup', zh: 'Google 地图查询' },
  'Vị trí tra cứu trực tiếp trên bản đồ Google Maps.': {
    en: 'Location looked up directly on Google Maps.',
    zh: '直接在 Google 地图上查询的位置。',
  },
  'Trụ sở chính': { en: 'Main Headquarters', zh: '主校区总部' },
  'CLB Thiện nguyện IGNISIA — Trường Phổ thông Năng khiếu': {
    en: 'IGNISIA Charity Club — VNU-HCM High School for the Gifted',
    zh: 'IGNISIA 学生公益社团 — 胡志明市国家大学附属天才高中',
  },
  'Điểm kết nối các hoạt động thiện nguyện học sinh PTNK.': {
    en: 'Central hub for PTNK student charity activities.',
    zh: 'PTNK 学生公益活动联络中心。',
  },
  'Điểm tiếp nhận & Trụ sở': {
    en: 'Drop-off Hub & Headquarters',
    zh: '捐赠接收点与总部',
  },
  'Trường Phổ thông Năng khiếu — Cơ sở 1 (Quận 5)': {
    en: 'PTNK High School — Campus 1 (District 5)',
    zh: '天才高中 — 第一校区（第五郡）',
  },
  'Điểm tiếp nhận hiện vật quyên góp, ấn phẩm gây quỹ và điều phối chiến dịch chính của CLB IGNISIA PTNK.': {
    en: 'Main drop-off hub for in-kind donations, fundraising merch, and campaign coordination.',
    zh: 'IGNISIA PTNK 物资捐赠接收、义卖品发放及项目统筹主基地。',
  },
  'Điểm kết nối Cơ sở 2': { en: 'Campus 2 Hub', zh: '第二校区联络点' },
  'Trường Phổ thông Năng khiếu — Cơ sở 2 (Thủ Đức)': {
    en: 'PTNK High School — Campus 2 (Thu Duc)',
    zh: '天才高中 — 第二校区（守德市）',
  },
  'Điểm tập kết vật phẩm thiện nguyện và tổ chức các buổi workshop gây quỹ dành cho học sinh cơ sở 2.': {
    en: 'Collection point for charity items and fundraising workshops for Campus 2 students.',
    zh: '面向第二校区学生的公益物资集结与募捐工作坊举办点。',
  },
  'Lọc chiến dịch, tỉnh thành...': {
    en: 'Filter campaigns, provinces...',
    zh: '筛选项目、省市...',
  },
  'Tra địa chỉ Google Maps...': {
    en: 'Search Google Maps address...',
    zh: '搜索 Google 地图地址...',
  },
  'Bản đồ Việt Nam Google Maps — Hành trình thiện nguyện IGNISIA PTNK': {
    en: 'Vietnam Google Maps — IGNISIA PTNK Charity Journeys',
    zh: '越南 Google 地图 — IGNISIA PTNK 公益足迹',
  },
  'Sửa điểm tiếp nhận': { en: 'Edit Drop-off Hub', zh: '编辑接收点' },
  'Xóa điểm tiếp nhận': { en: 'Delete Drop-off Hub', zh: '删除接收点' },
  'Cập nhật điểm trên bản đồ': { en: 'Update Map Location', zh: '更新地图地点' },
  'Thêm điểm tiếp nhận thiện nguyện': {
    en: 'Add Charity Drop-off Location',
    zh: '添加公益接收地点',
  },
  'Ghi chú thời gian tiếp nhận, đầu mối phụ trách...': {
    en: 'Note receiving hours, point of contact...',
    zh: '备注接收时间、负责人等信息...',
  },
  'Đang lưu...': { en: 'Saving...', zh: '正在保存...' },
  'Lưu điểm bản đồ': { en: 'Save Map Pin', zh: '保存地图标记' },

  // 4. Cơ cấu 8 Ban, Chức vụ & Nhân sự
  'Tổ chức thiện nguyện học sinh PTNK': {
    en: 'PTNK Student Charity Organization',
    zh: 'PTNK 学生公益组织',
  },
  'Câu lạc bộ Thiện nguyện IGNISIA — Trường Phổ thông Năng khiếu (Gen 4.0)': {
    en: 'IGNISIA Charity Club — VNU-HCM High School for the Gifted (Gen 4.0)',
    zh: 'IGNISIA 学生公益社团 — 胡志明市国家大学附属天才高中 (Gen 4.0)',
  },
  'Thắp sáng ngọn lửa sẻ chia — Minh bạch trong từng đóng góp': {
    en: 'Sparking the flame of sharing — Transparency in every contribution',
    zh: '点燃分享之火 — 每一份捐赠全透明',
  },
  'Sứ mệnh Gen 4.0': { en: 'Gen 4.0 Mission', zh: 'Gen 4.0 使命' },
  'Thắp lửa sẻ chia, kết nối học sinh Phổ thông Năng khiếu với các hoạt động thiện nguyện thiết thực.': {
    en: 'Sparking kindness and connecting PTNK students with meaningful community service.',
    zh: '点燃善意之火，连接天才高中学生参与切实有意义的公益活动。',
  },
  '100% khoản thu – chi được sao kê tự động theo thời gian thực ngay trên cổng thông tin CLB.': {
    en: '100% of income and expenses are automatically logged in real time on the club portal.',
    zh: '100% 收支款项均在社团门户网站上实时自动公示。',
  },
  'Cơ cấu tổ chức': { en: 'Organization Structure', zh: '组织架构' },
  'Đội ngũ nhân sự Gen 4.0 hoạt động chuyên nghiệp qua 8 ban chuyên môn trực thuộc CLB.': {
    en: 'Our Gen 4.0 team operates professionally across 8 specialized departments.',
    zh: 'Gen 4.0 团队通过社团下属的 8 个专业部门高效运作。',
  },
  'Chỉnh sửa thông tin CLB': { en: 'Edit Club Info', zh: '编辑社团信息' },
  'Cài đặt thông tin CLB': { en: 'Club Settings', zh: '社团信息设置' },
  'Thêm thành viên': { en: 'Add Member', zh: '添加成员' },
  'Thêm thành viên mới vào tổ chức': {
    en: 'Add New Member to Organization',
    zh: '向组织添加新成员',
  },
  'Cập nhật hồ sơ thành viên': { en: 'Update Member Profile', zh: '更新成员档案' },
  'Đồng hành & Ủng hộ quỹ': { en: 'Partner & Support Fund', zh: '携手支持公益基金' },
  'Sửa mô tả & ảnh bìa': { en: 'Edit Description & Cover', zh: '编辑简介与封面' },
  'Tìm tên, MSHS, lớp, thành tích...': {
    en: 'Search name, student ID, class, achievements...',
    zh: '搜索姓名、学号、班级、成就...',
  },
  'Tìm tên, lớp, ban, thành tích...': {
    en: 'Search name, class, department, achievements...',
    zh: '搜索姓名、班级、部门、成就...',
  },
  'Tất cả chức vụ': { en: 'All Roles', zh: '全部职务' },
  'President (Chủ nhiệm)': { en: 'President', zh: '社长 (President)' },
  'Vice President (Phó CN)': { en: 'Vice President', zh: '副社长 (Vice President)' },
  'Head (Trưởng ban)': { en: 'Department Head', zh: '部长 (Head)' },
  'Vice Head (Phó ban)': { en: 'Vice Department Head', zh: '副部长 (Vice Head)' },
  'Member (Thành viên)': { en: 'Member', zh: '成员 (Member)' },
  'President • Chủ nhiệm': { en: 'President', zh: '社长 • President' },
  'Vice President • Phó Chủ nhiệm': { en: 'Vice President', zh: '副社长 • Vice President' },
  'Head • Trưởng ban': { en: 'Department Head', zh: '部长 • Head' },
  'Vice Head • Phó ban': { en: 'Vice Department Head', zh: '副部长 • Vice Head' },
  'Member • Thành viên': { en: 'Member', zh: '成员 • Member' },
  'Head / Quản lý': { en: 'Head / Manager', zh: '部长 / 管理员' },
  'Quản lý ban': { en: 'Department Manager', zh: '部门管理员' },
  'Ban Điều Hành': { en: 'Executive Board', zh: '理事会 (BOD)' },
  'BAN ĐIỀU HÀNH': { en: 'EXECUTIVE BOARD', zh: '理事会 (BOD)' },
  'Ban Điều Hành IGNISIA': { en: 'IGNISIA Executive Board', zh: 'IGNISIA 理事会' },
  'Ban Điều Hành (Executive)': { en: 'Executive Board (BOD)', zh: '理事会 (Executive)' },
  'Ban Nhân sự - Đối ngoại (HR-ER)': {
    en: 'Human Resources & External Relations (HR-ER)',
    zh: '人事与外联部 (HR-ER)',
  },
  'Ban Nội dung (Content)': { en: 'Content Department', zh: '内容部 (Content)' },
  'Ban Hậu cần (Logs)': { en: 'Logistics Department (Logs)', zh: '后勤部 (Logs)' },
  'Ban Thiết kế (Design)': { en: 'Design Department', zh: '设计部 (Design)' },
  'Ban Nhiếp ảnh (Photography)': { en: 'Photography Department', zh: '摄影部 (Photography)' },
  'Ban Truyền thông (PR)': { en: 'Public Relations Department (PR)', zh: '宣传部 (PR)' },
  'Ban Điều Hành & Web Dev': { en: 'Executive Board & Web Dev', zh: '理事会与网页开发组' },
  'Ban Điều Hành / Dev': { en: 'Executive Board / Dev', zh: '理事会 / 开发组' },
  'Ban Điều Hành / Web Dev': { en: 'Executive Board / Web Dev', zh: '理事会 / 网页开发组' },
  'Ban Nội dung & Ban Thiết kế': { en: 'Content & Design Depts.', zh: '内容部与设计部' },
  'Thành viên Ban Logs': { en: 'Logistics Dept. Member', zh: '后勤部成员' },
  'Thành viên CLB': { en: 'Club Member', zh: '社团成员' },
  'Quản lý CLB': { en: 'Club Manager', zh: '社团管理员' },
  'Thành viên IGNISIA': { en: 'IGNISIA Member', zh: 'IGNISIA 成员' },
  'Thành viên / Người ủng hộ': { en: 'Member / Supporter', zh: '成员 / 支持者' },
  'Khách / Nhà hảo tâm': { en: 'Guest / Donor', zh: '访客 / 爱心人士' },
  'Nhà hảo tâm / Khách': { en: 'Donor / Guest', zh: '爱心人士 / 访客' },
  'Đang ẩn với khách ngoài': { en: 'Hidden from external visitors', zh: '对外宾隐藏' },
  'Sửa': { en: 'Edit', zh: '编辑' },
  'Chỉnh sửa': { en: 'Edit', zh: '编辑' },
  'Xóa': { en: 'Delete', zh: '删除' },
  'Thêm': { en: 'Add', zh: '添加' },
  'Thành tích & Đóng góp': { en: 'Achievements & Contributions', zh: '成就与贡献' },
  'Thành tích / Dấu ấn nổi bật': {
    en: 'Notable Achievements & Highlights',
    zh: '突出成就与贡献',
  },
  'Chọn ảnh': { en: 'Choose Photo', zh: '选择图片' },
  'Tải ảnh': { en: 'Upload Photo', zh: '上传图片' },
  'Ban trực thuộc': { en: 'Department', zh: '所属部门' },
  'Lớp / Trường': { en: 'Class / School', zh: '班级 / 学校' },
  'Họ tên thành viên': { en: 'Member Full Name', zh: '成员姓名' },
  'Email thành viên (Gmail) *': { en: 'Member Email (Gmail) *', zh: '成员邮箱 (Gmail) *' },
  'Lưu thông tin': { en: 'Save Info', zh: '保存信息' },
  'Lưu thông tin CLB': { en: 'Save Club Info', zh: '保存社团信息' },
  'Giới thiệu ngắn gọn về công việc, sở thích hoặc đóng góp của thành viên...': {
    en: 'Brief bio about role, interests, or contributions...',
    zh: '简要介绍成员职责、兴趣或公益贡献...',
  },
  'Chủ nhiệm Câu lạc bộ Thiện nguyện IGNISIA PTNK Gen 4.0, định hướng chiến lược và điều phối chung các chiến dịch cộng đồng.': {
    en: 'President of IGNISIA PTNK Charity Club Gen 4.0, leading strategy and overall coordination of community campaigns.',
    zh: 'IGNISIA PTNK 学生公益社团 Gen 4.0 社长，负责战略规划与社区公益项目统筹协调。',
  },
  'Chủ nhiệm IGNISIA PTNK Gen 4.0 — Điều hành tổng thể các chiến dịch thiện nguyện.': {
    en: 'President of IGNISIA PTNK Gen 4.0 — Overall leadership of charity campaigns.',
    zh: 'IGNISIA PTNK Gen 4.0 社长 — 全面统筹各项公益项目。',
  },
  'Phó Chủ nhiệm CLB IGNISIA PTNK Gen 4.0, phụ trách vận hành nội bộ và điều phối hậu cần các dự án thiện nguyện.': {
    en: 'Vice President of IGNISIA PTNK Gen 4.0, overseeing internal operations and project logistics.',
    zh: 'IGNISIA PTNK Gen 4.0 副社长，负责社团内部运营与公益项目后勤统筹。',
  },
  'Phó Chủ nhiệm CLB & Trưởng ban Hậu cần (Logs) Gen 4.0.': {
    en: 'Vice President & Head of Logistics (Logs) Gen 4.0.',
    zh: '副社长兼后勤部 (Logs) 部长 Gen 4.0。',
  },
  'Phó Chủ nhiệm CLB IGNISIA PTNK Gen 4.0, phụ trách định hướng nội dung truyền tải thông điệp nhân ái của câu lạc bộ.': {
    en: 'Vice President of IGNISIA PTNK Gen 4.0, directing content strategy and storytelling.',
    zh: 'IGNISIA PTNK Gen 4.0 副社长，负责社团公益传播内容方向统筹。',
  },
  'Phó Chủ nhiệm CLB & Trưởng ban Nội dung (Content) Gen 4.0.': {
    en: 'Vice President & Head of Content Gen 4.0.',
    zh: '副社长兼内容部 (Content) 部长 Gen 4.0。',
  },
  'Head Web Developer & Thành viên Ban Logs — Xây dựng nền tảng thiện nguyện minh bạch IGNISIA PTNK.': {
    en: 'Head Web Developer & Logs Dept. Member — Architecting the IGNISIA PTNK transparent charity platform.',
    zh: '网页开发组组长兼后勤部成员 — 搭建 IGNISIA PTNK 公开透明公益平台。',
  },
  'Vice Head Web Developer & Thành viên Ban Logs IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head Web Developer & Logs Dept. Member of IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 网页开发组副组长兼后勤部成员。',
  },
  'Trưởng ban Nhân sự - Đối ngoại (HR-ER), kết nối đối tác và gắn kết thành viên trong đại gia đình IGNISIA.': {
    en: 'Head of HR & External Relations (HR-ER), building partnerships and fostering club culture.',
    zh: '人事与外联部 (HR-ER) 部长，负责对外合作联络与社团成员凝聚力建设。',
  },
  'Trưởng ban HR-ER IGNISIA PTNK Gen 4.0.': {
    en: 'Head of HR-ER at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 人事外联部部长。',
  },
  'Trưởng ban Nhân sự - Đối ngoại (HR-ER), phụ trách điều phối nhân sự và hoạt động đối ngoại cộng đồng.': {
    en: 'Head of HR-ER, coordinating member engagement and community outreach.',
    zh: '人事与外联部 (HR-ER) 部长，负责成员协调与社区外联工作。',
  },
  'Phó ban Nhân sự - Đối ngoại (HR-ER), hỗ trợ quản lý nhân sự và tổ chức các hoạt động nội bộ CLB.': {
    en: 'Vice Head of HR-ER, supporting member management and internal club activities.',
    zh: '人事与外联部 (HR-ER) 副部长，协助人事管理与社团内部活动组织。',
  },
  'Phó ban HR-ER IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head of HR-ER at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 人事外联部副部长。',
  },
  'Trưởng ban Nội dung (Content), phụ trách biên tập bài viết truyền thông và câu chuyện chiến dịch.': {
    en: 'Head of Content, leading editorial copywriting and campaign storytelling.',
    zh: '内容部 (Content) 部长，负责宣传文案编辑与项目故事撰写。',
  },
  'Trưởng ban Content & Phó Chủ nhiệm CLB Gen 4.0.': {
    en: 'Head of Content & Vice President Gen 4.0.',
    zh: '内容部部长兼副社长 Gen 4.0。',
  },
  'Phó ban Nội dung (Content), đồng điều phối tuyến bài viết và ấn phẩm truyền thông của IGNISIA.': {
    en: 'Vice Head of Content, co-managing editorial series and club publications.',
    zh: '内容部 (Content) 副部长，协助统筹系列推文与社团宣传刊物。',
  },
  'Phó ban Content IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head of Content at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 内容部副部长。',
  },
  'Trưởng ban Hậu cần (Logs), điều phối vật phẩm, vận chuyển và tổ chức thực địa các chuyến thiện nguyện.': {
    en: 'Head of Logistics (Logs), coordinating supplies, transport, and field operations.',
    zh: '后勤部 (Logs) 部长，负责物资筹备、运输与公益实地活动执行。',
  },
  'Trưởng ban Logs & Phó Chủ nhiệm CLB Gen 4.0.': {
    en: 'Head of Logs & Vice President Gen 4.0.',
    zh: '后勤部部长兼副社长 Gen 4.0。',
  },
  'Phó ban Hậu cần (Logs), hỗ trợ điều phối hậu cần và chuẩn bị vật tư cho các sự kiện của CLB.': {
    en: 'Vice Head of Logistics (Logs), assisting with event logistics and supply preparation.',
    zh: '后勤部 (Logs) 副部长，协助活动后勤协调与物资筹备。',
  },
  'Phó ban Logs IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head of Logs at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 后勤部副部长。',
  },
  'Thành viên Ban Hậu cần (Logs) kiêm Trưởng nhóm Web Developer của IGNISIA PTNK Gen 4.0.': {
    en: 'Logistics Dept. Member & Head Web Developer of IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 后勤部成员兼网页开发组组长。',
  },
  'Thành viên Ban Logs & Head Web Developer IGNISIA PTNK Gen 4.0.': {
    en: 'Logs Dept. Member & Head Web Developer at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 后勤部成员与网页开发组组长。',
  },
  'Thành viên Ban Hậu cần (Logs) kiêm Phó nhóm Web Developer (Vice Head) của IGNISIA PTNK Gen 4.0.': {
    en: 'Logistics Dept. Member & Vice Head Web Developer of IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 后勤部成员兼网页开发组副组长。',
  },
  'Thành viên Ban Logs & Vice Head Web Developer IGNISIA PTNK Gen 4.0.': {
    en: 'Logs Dept. Member & Vice Head Web Developer at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 后勤部成员与网页开发组副组长。',
  },
  'Trưởng ban Thiết kế (Design), định hình nhận diện thị giác và ấn phẩm đồ họa cho IGNISIA PTNK.': {
    en: 'Head of Design, shaping visual identity and graphic publications for IGNISIA PTNK.',
    zh: '设计部 (Design) 部长，负责 IGNISIA PTNK 视觉识别与平面设计。',
  },
  'Trưởng ban Design IGNISIA PTNK Gen 4.0.': {
    en: 'Head of Design at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 设计部部长。',
  },
  'Phó ban Thiết kế (Design), đồng phụ trách thiết kế ấn phẩm truyền thông và vật phẩm gây quỹ.': {
    en: 'Vice Head of Design, co-leading media graphics and fundraising merchandise design.',
    zh: '设计部 (Design) 副部长，协助负责宣传物料与义卖品设计。',
  },
  'Phó ban Design IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head of Design at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 设计部副部长。',
  },
  'Trưởng ban Nhiếp ảnh (Photography), lưu giữ những khoảnh khắc chân thực trong các hành trình thiện nguyện.': {
    en: 'Head of Photography, capturing authentic moments across our charity journeys.',
    zh: '摄影部 (Photography) 部长，记录公益旅程中的真实感动瞬间。',
  },
  'Trưởng ban Photography IGNISIA PTNK Gen 4.0.': {
    en: 'Head of Photography at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 摄影部部长。',
  },
  'Trưởng ban Truyền thông (PR), lan tỏa các chiến dịch gây quỹ và hoạt động cộng đồng đến học sinh & xã hội.': {
    en: 'Head of Public Relations (PR), amplifying fundraising campaigns to students and the community.',
    zh: '宣传部 (PR) 部长，向师生与社会推广募捐项目与公益活动。',
  },
  'Trưởng ban PR IGNISIA PTNK Gen 4.0.': {
    en: 'Head of PR at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 宣传部部长。',
  },
  'Phó ban Truyền thông (PR), điều phối kênh Fanpage, TikTok và các chiến dịch tương tác trực tuyến.': {
    en: 'Vice Head of PR, managing Fanpage, TikTok, and digital engagement campaigns.',
    zh: '宣传部 (PR) 副部长，统筹 Fanpage、TikTok 及线上互动宣传。',
  },
  'Phó ban PR IGNISIA PTNK Gen 4.0.': {
    en: 'Vice Head of PR at IGNISIA PTNK Gen 4.0.',
    zh: 'IGNISIA PTNK Gen 4.0 宣传部副部长。',
  },

  // 5. Đăng nhập, Đăng ký & Bảo mật
  'Đăng nhập': { en: 'Sign In', zh: '登录' },
  'Đăng ký tài khoản': { en: 'Create Account', zh: '注册账号' },
  'Quên mật khẩu': { en: 'Forgot Password', zh: '忘记密码' },
  'Mật khẩu': { en: 'Password', zh: '密码' },
  'Mật khẩu *': { en: 'Password *', zh: '密码 *' },
  'Họ và tên *': { en: 'Full Name *', zh: '姓名 *' },
  'Tiếp tục với Google (Gmail)': {
    en: 'Continue with Google (Gmail)',
    zh: '使用 Google (Gmail) 继续',
  },
  'Nhập địa chỉ email': { en: 'Enter email address', zh: '输入邮箱地址' },
  'Nhập địa chỉ email (Gmail)': { en: 'Enter Gmail address', zh: '输入 Gmail 邮箱地址' },
  'Nhập mật khẩu': { en: 'Enter password', zh: '输入密码' },
  'Nhập lại mật khẩu': { en: 'Re-enter password', zh: '再次输入密码' },
  'Tối thiểu 6 ký tự': { en: 'Minimum 6 characters', zh: '至少 6 个字符' },
  'Ẩn mật khẩu': { en: 'Hide password', zh: '隐藏密码' },
  'Hiện mật khẩu': { en: 'Show password', zh: '显示密码' },
  'Đang xác thực...': { en: 'Authenticating...', zh: '正在验证...' },
  'Đang tạo tài khoản...': { en: 'Creating account...', zh: '正在创建账号...' },
  'Đăng ký ngay': { en: 'Sign Up Now', zh: '立即注册' },
  'Đang gửi...': { en: 'Sending...', zh: '正在发送...' },
  'Gửi link khôi phục mật khẩu': {
    en: 'Send Password Reset Link',
    zh: '发送密码重置链接',
  },
  'Email hoặc mật khẩu chưa chính xác.': {
    en: 'Incorrect email or password.',
    zh: '邮箱或密码不正确。',
  },
  'Email hoặc mật khẩu chưa đúng (hoặc bạn chưa xác nhận link kích hoạt trong Gmail).': {
    en: 'Incorrect email/password (or you have not confirmed the activation link in Gmail).',
    zh: '邮箱或密码错误（或您尚未在 Gmail 中点击激活链接）。',
  },
  'Đăng nhập thất bại.': { en: 'Sign in failed.', zh: '登录失败。' },
  'Vui lòng nhập họ và tên của bạn.': {
    en: 'Please enter your full name.',
    zh: '请输入您的姓名。',
  },
  'Mật khẩu cần tối thiểu 6 ký tự.': {
    en: 'Password must be at least 6 characters.',
    zh: '密码至少需要 6 个字符。',
  },
  'Mật khẩu xác nhận chưa khớp.': {
    en: 'Confirmation password does not match.',
    zh: '两次输入的密码不一致。',
  },
  'Đăng ký thành công! Vui lòng kiểm tra hộp thư Gmail và bấm vào link xác nhận để kích hoạt tài khoản.': {
    en: 'Registration successful! Please check your Gmail inbox and click the confirmation link to activate your account.',
    zh: '注册成功！请检查您的 Gmail 邮箱并点击确认链接以激活账号。',
  },
  'Email này đã được đăng ký trước đó.': {
    en: 'This email is already registered.',
    zh: '该邮箱已被注册。',
  },
  'Không thể đăng ký tài khoản.': {
    en: 'Unable to create account.',
    zh: '无法注册账号。',
  },
  'Vui lòng nhập địa chỉ email cần khôi phục mật khẩu.': {
    en: 'Please enter the email address to reset your password.',
    zh: '请输入需要重置密码的邮箱地址。',
  },
  'Vui lòng liên hệ Ban Web Developer IGNISIA PTNK để được hỗ trợ đặt lại mật khẩu.': {
    en: 'Please contact the IGNISIA PTNK Web Developer team for password reset assistance.',
    zh: '请联系 IGNISIA PTNK 网页开发组协助重置密码。',
  },
  'Đã gửi liên kết đặt lại mật khẩu vào hộp thư email của bạn!': {
    en: 'A password reset link has been sent to your email!',
    zh: '密码重置链接已发送至您的邮箱！',
  },
  'Không thể gửi email khôi phục mật khẩu.': {
    en: 'Unable to send password reset email.',
    zh: '无法发送密码重置邮件。',
  },
  'Không thể đăng nhập bằng Google.': {
    en: 'Unable to sign in with Google.',
    zh: '无法通过 Google 登录。',
  },
  'Chưa cấu hình Supabase trong file .env nên chưa thể mở cổng Google. Bạn có thể đăng nhập bằng Email bên dưới.': {
    en: 'Supabase is not configured in .env yet. You can sign in using Email below.',
    zh: '尚未配置 Supabase，请使用下方邮箱登录。',
  },
  'Tài khoản của bạn hiện chưa có quyền tạo chiến dịch công khai. Vui lòng liên hệ Ban Điều Hành / Ban Web Dev.': {
    en: 'Your account does not have permission to create public campaigns. Please contact BOD / Web Dev.',
    zh: '您的账号暂无创建公开项目的权限，请联系理事会或网页开发组。',
  },
  'Điều khoản sử dụng': { en: 'Terms of Use', zh: '使用条款' },
  'Điều khoản sử dụng & Minh bạch quỹ': {
    en: 'Terms of Use & Fund Transparency',
    zh: '使用条款与基金透明度',
  },
  'Điều khoản & Minh bạch quỹ': {
    en: 'Terms & Fund Transparency',
    zh: '条款与基金透明度',
  },
  'Chính sách quyền riêng tư': { en: 'Privacy Policy', zh: '隐私政策' },
  'Hướng dẫn ẩn danh & xóa dữ liệu': {
    en: 'Anonymity & Data Deletion Guide',
    zh: '匿名捐赠与数据删除指南',
  },
  'Ẩn danh & Xóa dữ liệu': {
    en: 'Anonymity & Data Deletion',
    zh: '匿名与数据删除',
  },

  // 6. Chiến dịch, Hồ sơ nghiệm thu & Trình tạo chiến dịch
  'Đã diễn ra': { en: 'Completed', zh: '已结束' },
  'Đang mở': { en: 'Open', zh: '进行中' },
  'Đã nghiệm thu': { en: 'Verified & Handed Over', zh: '已验收' },
  'Đã tổng kết': { en: 'Concluded', zh: '已总结' },
  'Hồ sơ nghiệm thu': { en: 'Completion Dossier', zh: '结项验收档案' },
  'Công khai hồ sơ nghiệm thu': {
    en: 'Publish Completion Dossier',
    zh: '公开结项验收档案',
  },
  'Xem Hồ sơ nghiệm thu & Thư cảm ơn': {
    en: 'View Completion Dossier & Thank-You Letter',
    zh: '查看结项验收档案与感谢信',
  },
  'Chiến dịch đã công bố Hồ sơ nghiệm thu & Thư cảm ơn': {
    en: 'Campaigns with Published Completion Dossier & Thank-You Letter',
    zh: '已公布结项验收档案与感谢信的项目',
  },
  'Chứng nhận Nghiệm thu & Bàn giao': {
    en: 'Certificate of Acceptance & Handover',
    zh: '验收与交接证明',
  },
  'Tổ chức tiếp nhận': { en: 'Recipient Organization', zh: '接收组织' },
  'Kết quả & Tác động thực tế': {
    en: 'Results & Real-World Impact',
    zh: '实际成果与社会影响',
  },
  'Thư cảm ơn & Xác nhận của Đơn vị tiếp nhận': {
    en: 'Thank-You Letter & Recipient Confirmation',
    zh: '接收单位感谢信与确认函',
  },
  'Mở bản gốc': { en: 'Open Original', zh: '查看原件' },
  'Xem gốc': { en: 'View Original', zh: '查看原帖' },
  'Bấm phóng to thư cảm ơn': {
    en: 'Click to enlarge thank-you letter',
    zh: '点击放大感谢信',
  },
  'Xem file Thư cảm ơn / Giấy xác nhận đính kèm': {
    en: 'View attached Thank-You Letter / Certificate',
    zh: '查看随附感谢信 / 确认函',
  },
  'Bấm vào ảnh để phóng to': { en: 'Click image to zoom', zh: '点击图片放大' },
  'Đóng phóng to ảnh': { en: 'Close image zoom', zh: '关闭图片预览' },
  'Ảnh trước': { en: 'Previous Photo', zh: '上一张' },
  'Ảnh tiếp theo': { en: 'Next Photo', zh: '下一张' },
  'Mở biên bản': { en: 'Open Minutes', zh: '查看记录文件' },
  'Người vận động': { en: 'Organizer', zh: '发起方' },
  'Mục tiêu': { en: 'Goal', zh: '筹款目标' },
  'Mục tiêu (VNĐ) *': { en: 'Goal (VND) *', zh: '目标金额 (VNĐ) *' },
  'Đã nhận (VNĐ)': { en: 'Raised (VND)', zh: '已筹金额 (VNĐ)' },
  'Số tiền (VNĐ)': { en: 'Amount (VND)', zh: '金额 (VNĐ)' },
  'Lượt ủng hộ': { en: 'Supporters', zh: '支持人次' },
  'Số ngày còn lại': { en: 'Days Remaining', zh: '剩余天数' },
  'Trạng thái / Thời hạn': { en: 'Status / Deadline', zh: '状态 / 截止时间' },
  'Trạng thái': { en: 'Status', zh: '状态' },
  'Xuất sao kê hoạt động': { en: 'Export Activity Statement', zh: '导出项目账目' },
  'Đã đóng CK': { en: 'Transfers Closed', zh: '已停止转账' },
  'Hoạt động đã diễn ra — Đã khóa mã QR chuyển khoản': {
    en: 'Activity Ended — Transfer QR Locked',
    zh: '活动已结束 — 转账二维码已锁定',
  },
  'Hoạt động đã diễn ra — Đã khóa chuyển khoản': {
    en: 'Activity Ended — Transfers Locked',
    zh: '活动已结束 — 转账已关闭',
  },
  'Mở mã VietQR': { en: 'Open VietQR Code', zh: '打开 VietQR 二维码' },
  'Đã chép link': { en: 'Link Copied', zh: '已复制链接' },
  'Đồng hành gây quỹ': { en: 'Support Fundraising', zh: '携手支持募捐' },
  'Đóng chi tiết': { en: 'Close Details', zh: '关闭详情' },
  'Ủng hộ': { en: 'Donate', zh: '捐赠支持' },
  'Ủng hộ Quỹ chung IGNISIA': {
    en: 'Support IGNISIA General Fund',
    zh: '支持 IGNISIA 公益总基金',
  },
  'Điền Form đăng ký Workshop / Đặt ấn phẩm': {
    en: 'Fill Workshop Registration / Merch Order Form',
    zh: '填写工作坊报名 / 义卖品预订表单',
  },
  'Kê khai khoản chi': { en: 'Expense Breakdown', zh: '支出明细申报' },
  'Đã kê khai có chứng từ': {
    en: 'Declared with receipt',
    zh: '已申报并附凭证',
  },
  'Đã kê khai chưa chứng từ': {
    en: 'Declared without receipt',
    zh: '已申报暂无凭证',
  },
  'Chưa phát sinh khoản chi': {
    en: 'No expenses recorded yet',
    zh: '暂无支出记录',
  },
  'Tổng số tiền chi': { en: 'Total Disbursed', zh: '支出总金额' },
  'Cơ cấu khoản chi dự kiến': { en: 'Planned Expense Structure', zh: '预计支出结构' },
  '1. Thông tin & Mục tiêu': { en: '1. Information & Goal', zh: '1. 基本信息与目标' },
  'Dự án gây quỹ thiện nguyện': {
    en: 'Charity Fundraising Project',
    zh: '公益募捐项目',
  },
  'Ấn phẩm & Workshop gây quỹ': {
    en: 'Fundraising Merch & Workshop',
    zh: '义卖品与公益工作坊',
  },
  'Ấn phẩm & Workshop gây quỹ IGNISIA': {
    en: 'IGNISIA Fundraising Merch & Workshops',
    zh: 'IGNISIA 义卖品与公益工作坊',
  },
  'Các dự án thiện nguyện của IGNISIA PTNK': {
    en: 'Charity Projects of IGNISIA PTNK',
    zh: 'IGNISIA PTNK 公益项目列表',
  },
  'Đang mở / Đang gây quỹ (Mở nút VietQR)': {
    en: 'Open / Fundraising (Enable VietQR button)',
    zh: '进行中 / 募捐中（开启 VietQR 按钮）',
  },
  'Đã diễn ra (Khóa nút chuyển khoản)': {
    en: 'Completed (Disable transfer button)',
    zh: '已结束（锁定转账按钮）',
  },
  'Chỉnh sửa chiến dịch / Workshop / Merch': {
    en: 'Edit Campaign / Workshop / Merch',
    zh: '编辑项目 / 工作坊 / 义卖品',
  },
  'Tạo Dự án / Workshop / Merch mới': {
    en: 'Create New Project / Workshop / Merch',
    zh: '创建新项目 / 工作坊 / 义卖品',
  },
  'Tạo dự án / Workshop / Merch': {
    en: 'Create Project / Workshop / Merch',
    zh: '创建项目 / 工作坊 / 义卖品',
  },
  'Thêm hoạt động mới': { en: 'Add New Activity', zh: '添加新活动' },
  'Đăng nhập Ban Dev để thêm': {
    en: 'Sign in as Dev Team to add',
    zh: '登录开发部账号以添加',
  },
  'Mã cú pháp CK *': { en: 'Transfer Reference Code *', zh: '转账备注代码 *' },
  'Danh mục': { en: 'Category', zh: '类别' },
  'Trẻ em & Giáo dục': { en: 'Children & Education', zh: '儿童与教育' },
  'Ấn phẩm gây quỹ': { en: 'Fundraising Merch', zh: '公益义卖品' },
  'Cộng đồng': { en: 'Community', zh: '社区公益' },
  'Tiêu đề mục': { en: 'Section Heading', zh: '章节标题' },
  'Đoạn nội dung': { en: 'Paragraph Block', zh: '正文段落' },
  'Hình ảnh': { en: 'Image Block', zh: '图片模块' },
  'Danh sách / Quyền lợi': { en: 'List / Perks', zh: '列表 / 权益说明' },
  'Mốc thời gian': { en: 'Timeline', zh: '时间轴' },
  'Bảng giá / Gói ủng hộ': { en: 'Pricing / Support Tiers', zh: '价格表 / 支持套餐' },
  'Chi tiết quyền lợi / Thành phần set': {
    en: 'Perk Details / Set Contents',
    zh: '权益详情 / 套装内容',
  },
  'Lộ trình triển khai': { en: 'Implementation Roadmap', zh: '实施路线图' },
  'Các gói ủng hộ / Bảng giá ấn phẩm': {
    en: 'Support Tiers / Merch Pricing',
    zh: '支持套餐 / 义卖品价格',
  },
  'Đưa lên': { en: 'Move Up', zh: '上移' },
  'Đưa xuống': { en: 'Move Down', zh: '下移' },
  'Nhân bản khối': { en: 'Duplicate Block', zh: '复制模块' },
  'Xóa khối': { en: 'Delete Block', zh: '删除模块' },
  '+ Thêm khối:': { en: '+ Add Block:', zh: '+ 添加模块：' },
  '+ Khối': { en: '+ Block', zh: '+ 模块' },
  'Thêm dòng': { en: 'Add Row', zh: '添加一行' },
  'Thêm mốc': { en: 'Add Milestone', zh: '添加里程碑' },
  'Thêm hạng mục': { en: 'Add Item', zh: '添加款项' },
  'Thêm chỉ số': { en: 'Add Metric', zh: '添加指标' },
  'Lưu chiến dịch': { en: 'Save Campaign', zh: '保存项目' },
  'Xem trước ảnh bìa': { en: 'Cover Image Preview', zh: '封面图预览' },
  'Xem trước Thư cảm ơn': { en: 'Thank-You Letter Preview', zh: '感谢信预览' },
  'Xóa ảnh': { en: 'Remove Image', zh: '删除图片' },
  'Chưa có đợt Ấn phẩm hoặc Workshop nào trong mục này': {
    en: 'No Merch or Workshops in this category yet',
    zh: '此分类下暂无义卖品或工作坊',
  },
  'Chưa có dự án gây quỹ nào trong mục này': {
    en: 'No fundraising projects in this category yet',
    zh: '此分类下暂无募捐项目',
  },
  'Sao chép mã nguồn để dán vào src/data/campaigns.js': {
    en: 'Copy source code for src/data/campaigns.js',
    zh: '复制代码以粘贴至 src/data/campaigns.js',
  },
  'Đã chép campaigns.js': { en: 'Copied campaigns.js', zh: '已复制 campaigns.js' },
  'Xuất code campaigns.js': { en: 'Export campaigns.js', zh: '导出 campaigns.js' },
  'Loại GD': { en: 'TX Type', zh: '交易类型' },
  'Link chứng từ': { en: 'Receipt Link', zh: '凭证链接' },

  // 7. Cloudinary & Lỗi tải ảnh
  'Đang tải Cloudinary...': {
    en: 'Uploading to Cloudinary...',
    zh: '正在上传至 Cloudinary...',
  },
  'Tải ảnh lên Cloudinary': {
    en: 'Upload Image to Cloudinary',
    zh: '上传图片至 Cloudinary',
  },
  'Không thể tải ảnh lên Cloudinary.': {
    en: 'Failed to upload image to Cloudinary.',
    zh: '无法上传图片至 Cloudinary。',
  },
  'Không thể tải ảnh minh họa lên Cloudinary.': {
    en: 'Failed to upload illustration to Cloudinary.',
    zh: '无法上传插图至 Cloudinary。',
  },
  'Không thể tải ảnh Thư cảm ơn lên Cloudinary.': {
    en: 'Failed to upload thank-you letter to Cloudinary.',
    zh: '无法上传感谢信至 Cloudinary。',
  },
  'Lỗi tải ảnh nghiệm thu lên Cloudinary.': {
    en: 'Error uploading verification photo to Cloudinary.',
    zh: '上传验收照片至 Cloudinary 出错。',
  },
  'Lỗi tải ảnh lên Cloudinary.': {
    en: 'Error uploading image to Cloudinary.',
    zh: '上传图片至 Cloudinary 出错。',
  },
  'Tải ảnh lên Cloudinary thất bại.': {
    en: 'Cloudinary image upload failed.',
    zh: '上传图片至 Cloudinary 失败。',
  },
  'Đang tải...': { en: 'Loading...', zh: '加载中...' },
  'Tải ảnh Thư cảm ơn': { en: 'Upload Thank-You Letter', zh: '上传感谢信图片' },
  'Dán link ảnh': { en: 'Paste image link', zh: '粘贴图片链接' },
  'Đang tải ảnh...': { en: 'Uploading image...', zh: '正在上传图片...' },
  'Tải nhiều ảnh nghiệm thu': {
    en: 'Upload Verification Photos',
    zh: '批量上传验收照片',
  },
  'Đang chờ tải ảnh...': { en: 'Waiting for upload...', zh: '等待上传图片...' },
  'Không tìm thấy tệp hình ảnh.': { en: 'No image file found.', zh: '未找到图片文件。' },
  'Vui lòng chọn đúng định dạng tệp hình ảnh (JPG, PNG, WebP).': {
    en: 'Please select a valid image format (JPG, PNG, WebP).',
    zh: '请选择有效的图片格式（JPG、PNG、WebP）。',
  },
  'Dung lượng ảnh tối đa là 10MB.': {
    en: 'Maximum image size is 10MB.',
    zh: '图片大小上限为 10MB。',
  },
  'Tải ảnh lên thất bại.': { en: 'Image upload failed.', zh: '图片上传失败。' },

  // 8. Thời khóa biểu CLB
  'Thời khóa biểu IGNISIA PTNK Gen 4.0': {
    en: 'IGNISIA PTNK Gen 4.0 Schedule',
    zh: 'IGNISIA PTNK Gen 4.0 活动日程表',
  },
  'Thêm lịch hoạt động': { en: 'Add Schedule Event', zh: '添加活动日程' },
  'Bấm vào sự kiện trên lịch để xem chi tiết': {
    en: 'Click an event on the calendar to view details',
    zh: '点击日历上的活动查看详情',
  },
  'Chủ nhật': { en: 'Sun', zh: '周日' },
  'Thứ Hai': { en: 'Mon', zh: '周一' },
  'Thứ Ba': { en: 'Tue', zh: '周二' },
  'Thứ Tư': { en: 'Wed', zh: '周三' },
  'Thứ Năm': { en: 'Thu', zh: '周四' },
  'Thứ Sáu': { en: 'Fri', zh: '周五' },
  'Thứ Bảy': { en: 'Sat', zh: '周六' },
  'Tháng trước': { en: 'Previous Month', zh: '上个月' },
  'Tháng sau': { en: 'Next Month', zh: '下个月' },
  'Thêm vào ngày này': { en: 'Add to This Date', zh: '添加到此日期' },
  'Thêm hoạt động ngày này': { en: 'Add Event for This Day', zh: '添加当日活动' },
  'Ngày diễn ra *': { en: 'Event Date *', zh: '活动日期 *' },
  'Giờ bắt đầu': { en: 'Start Time', zh: '开始时间' },
  'Giờ kết thúc': { en: 'End Time', zh: '结束时间' },
  'Lưu lên lịch': { en: 'Save to Schedule', zh: '保存至日程' },
  'Chưa cập nhật': { en: 'Not updated yet', zh: '暂未更新' },
  'Chưa cập nhật địa điểm': { en: 'Location TBA', zh: '地点待定' },
  'Chỉnh sửa lịch hoạt động': { en: 'Edit Schedule Event', zh: '编辑活动日程' },
  'Nhập tên hoạt động...': { en: 'Enter event title...', zh: '输入活动名称...' },
  'Nhập địa điểm hoặc đường dẫn...': {
    en: 'Enter location or meeting link...',
    zh: '输入地点或会议链接...',
  },
  'Nhập thông tin chi tiết về hoạt động...': {
    en: 'Enter event details...',
    zh: '输入活动详细信息...',
  },
  'Sắp diễn ra': { en: 'Upcoming', zh: '即将举行' },
  'Đang diễn ra': { en: 'Ongoing', zh: '进行中' },

  // 9. Quyên góp VietQR, Cài đặt CLB, MXH & Chatbot
  'Ảnh mã QR Quyên góp': { en: 'Donation QR Code Image', zh: '捐赠二维码图片' },
  'Mã QR Quyên góp': { en: 'Donation QR Code', zh: '捐赠二维码' },
  'Thêm email': { en: 'Add Email', zh: '添加邮箱' },
  'Gỡ quyền': { en: 'Revoke Access', zh: '移除权限' },
  'Khôi phục mặc định': { en: 'Restore Defaults', zh: '恢复默认设置' },
  'Thông tin & Giới thiệu': { en: 'Info & About', zh: '基本信息与介绍' },
  'Banner & Hình ảnh': { en: 'Banner & Images', zh: '横幅与图片' },
  'Tài khoản Quỹ': { en: 'Fund Account', zh: '公益账户' },
  'Phân quyền Admin': { en: 'Admin Permissions', zh: '管理员权限' },
  'Tải ảnh từ máy': { en: 'Upload from Device', zh: '从本地上传图片' },
  'Xem trước Banner': { en: 'Banner Preview', zh: '横幅预览' },
  'Xem trước Logo': { en: 'Logo Preview', zh: 'Logo 预览' },
  'Xem trước QR': { en: 'QR Preview', zh: '二维码预览' },
  'Ngân hàng / Ví nhận quỹ': {
    en: 'Receiving Bank / E-Wallet',
    zh: '收款银行 / 电子钱包',
  },
  'Số tài khoản / Mã quỹ': {
    en: 'Account Number / Fund ID',
    zh: '账号 / 基金代码',
  },
  'Đã chép': { en: 'Copied', zh: '已复制' },
  'Sao chép': { en: 'Copy', zh: '复制' },
  'Chủ tài khoản': { en: 'Account Holder', zh: '账户名' },
  'Quỹ nhóm MoMo (VietQR / Napas 247)': {
    en: 'MoMo Group Fund (VietQR / Napas 247)',
    zh: 'MoMo 公益群基金 (VietQR / Napas 247)',
  },
  '“Nhà hảo tâm ẩn danh”': { en: '“Anonymous Donor”', zh: '“匿名爱心人士”' },
  'Cập nhật trực tiếp từ Facebook': {
    en: 'Live Updates from Facebook',
    zh: '来自 Facebook 的实时动态',
  },
  'Mẹo nhỏ khi xem bài viết': {
    en: 'Quick Tip for Viewing Posts',
    zh: '浏览帖子小贴士',
  },
  'Mở Fanpage chính thức': { en: 'Open Official Fanpage', zh: '打开官方主页' },
  'Mở Fanpage Facebook': { en: 'Open Facebook Fanpage', zh: '打开 Facebook 主页' },
  'Kênh TikTok CLB': { en: 'Club TikTok Channel', zh: '社团 TikTok 频道' },
  'Mở kênh TikTok': { en: 'Open TikTok Channel', zh: '打开 TikTok 频道' },
  'Mở video': { en: 'Open Video', zh: '打开视频' },
  'Bài đăng Facebook IGNISIA': {
    en: 'IGNISIA Facebook Post',
    zh: 'IGNISIA Facebook 动态',
  },
  'Gỡ bài ghim': { en: 'Unpin Post', zh: '取消置顶' },
  'Liên hệ Fanpage IGNISIA PTNK': {
    en: 'Contact IGNISIA PTNK Fanpage',
    zh: '联系 IGNISIA PTNK 官方主页',
  },
  'Hỏi Bé Lửa AI': { en: 'Ask Little Flame AI', zh: '咨询小火苗 AI 助手' },
  'Bé Lửa IGNISIA': { en: 'Little Flame IGNISIA', zh: 'IGNISIA 小火苗助手' },
  'Chào bạn! Mình là Bé Lửa của IGNISIA PTNK 🔥 Bạn cần hỗ trợ thông tin về cách quyên góp VietQR, sao kê 24/7 hay hoạt động của CLB nè?': {
    en: 'Hi there! I am Little Flame from IGNISIA PTNK 🔥 Need help with VietQR donations, 24/7 statements, or club activities?',
    zh: '你好！我是 IGNISIA PTNK 的小火苗 🔥 需要了解 VietQR 捐赠方式、24/7 账目公示或社团活动吗？',
  },
  'Cách quyên góp VietQR?': {
    en: 'How to donate via VietQR?',
    zh: '如何通过 VietQR 捐赠？',
  },
  'Số dư quỹ hiện tại?': {
    en: 'What is the current fund balance?',
    zh: '当前基金余额是多少？',
  },
  'Sao kê 24/7 xem ở đâu?': {
    en: 'Where can I view the 24/7 ledger?',
    zh: '在哪里查看 24/7 账目公示？',
  },
  'Đóng chat': { en: 'Close chat', zh: '关闭聊天' },
  'Hỏi Bé Lửa về IGNISIA PTNK...': {
    en: 'Ask Little Flame about IGNISIA PTNK...',
    zh: '向小火苗询问有关 IGNISIA PTNK 的信息...',
  },
  'Gửi tin nhắn': { en: 'Send message', zh: '发送消息' },
  'Lưu trữ truyền thông chính thức': {
    en: 'Official Media Archive',
    zh: '官方媒体档案库',
  },
  'Ghim bài mới': { en: 'Pin New Post', zh: '置顶新动态' },
  'Loại nội dung': { en: 'Content Type', zh: '内容类型' },
  'Bài viết & Ảnh Facebook': {
    en: 'Facebook Post & Photo',
    zh: 'Facebook 帖子与图片',
  },
  'Tiêu đề hiển thị': { en: 'Display Title', zh: '显示标题' },

  // 10. Không gian Nội bộ CLB
  'Hệ thống lưu trữ & tài liệu vận hành nội bộ IGNISIA PTNK': {
    en: 'IGNISIA PTNK Internal Operations & Document Storage System',
    zh: 'IGNISIA PTNK 内部运营与文档存储系统',
  },
  'Kế hoạch TT Tổng': { en: 'Master Comms Plan', zh: '宣传总计划' },
  'Mở Drive Tổng CLB': { en: 'Open Club Master Drive', zh: '打开社团总云盘' },
  'Mở trên Google Drive': { en: 'Open on Google Drive', zh: '在 Google 云端硬盘中打开' },
  'Drive tổng': { en: 'Master Drive', zh: '总云盘' },
  'Thư mục gốc chỉ dành cho BOD • Chọn phân ban của bạn bên dưới': {
    en: 'Root folder is for BOD only • Select your department below',
    zh: '根目录仅限理事会访问 • 请在下方选择您的部门',
  },
  'Quyền BOD • Toàn quyền Drive': {
    en: 'BOD Access • Full Drive Permissions',
    zh: '理事会权限 • 云盘全部访问权',
  },
  'Phạm vi truy cập: Chỉ Ban Điều Hành (BOD)': {
    en: 'Access Scope: Executive Board (BOD) Only',
    zh: '访问范围：仅限理事会 (BOD)',
  },
  'Xin lỗi, nội dung quản lý chung này chỉ dành cho Ban Điều Hành (BOD).': {
    en: 'Sorry, this general management folder is restricted to the Executive Board (BOD).',
    zh: '抱歉，此综合管理目录仅限理事会 (BOD) 访问。',
  },
  'Xin lỗi, bạn không thuộc ban này. Xin mời bạn vào đúng phân ban của mình!': {
    en: 'Sorry, you do not belong to this department. Please select your assigned department!',
    zh: '抱歉，您不属于该部门，请进入您所在的部门文件夹！',
  },
  'Nếu phân ban của bạn chưa được cập nhật, vui lòng liên hệ BOD hoặc HCNS.': {
    en: 'If your department has not been updated yet, please contact BOD or HR-ER.',
    zh: '如果您的部门信息尚未更新，请联系理事会或人事外联部。',
  },
  'Ban Content hiện trao đổi và lưu trữ bài viết trực tiếp trên nhóm Facebook của CLB (bạn vẫn có thể mở thư mục Drive của ban ở nút góc phải).': {
    en: 'The Content Dept. currently collaborates and archives posts directly in the club Facebook group (you can still open the department Drive folder via the top-right button).',
    zh: '内容部目前直接在社团 Facebook 群组中沟通和存档文章（您仍可通过右上角按钮打开部门云盘文件夹）。',
  },
  'Thu gọn khung xem': { en: 'Collapse Viewer', zh: '收起预览框' },
  'Xem thu nhỏ tại chỗ': { en: 'Inline Compact View', zh: '原地缩略查看' },
  'Phóng to khung làm việc': { en: 'Expand Workspace', zh: '放大工作区' },
  'Đóng khung làm việc (ESC)': { en: 'Close Workspace (ESC)', zh: '关闭工作区 (ESC)' },
  'Thu gọn': { en: 'Collapse', zh: '收起' },
  'Xem thu nhỏ': { en: 'Compact View', zh: '缩略查看' },
  'Mở tab mới': { en: 'Open in New Tab', zh: '在新标签页打开' },
  'Mở ở tab trình duyệt mới': { en: 'Open in New Browser Tab', zh: '在浏览器新标签页打开' },
  'Tab mới': { en: 'New Tab', zh: '新标签页' },
  'Toàn cảnh Nội bộ': { en: 'Internal Overview', zh: '内部工作总览' },
  'Đăng bài bảng tin': { en: 'Post Announcement', zh: '发布公告' },
  'Bảng tin': { en: 'Feed', zh: '动态栏' },
  'Giao công việc mới': { en: 'Assign New Task', zh: '分配新任务' },
  'Giao công việc mới cho Ban': {
    en: 'Assign New Task to Department',
    zh: '向部门分配新任务',
  },
  'Cập nhật đầu việc': { en: 'Update Task', zh: '更新任务' },
  'Tổng đầu việc': { en: 'Total Tasks', zh: '总任务数' },
  'Cần triển khai': { en: 'To Do', zh: '待开展' },
  'Đang thực hiện / Chờ duyệt': {
    en: 'In Progress / Pending Review',
    zh: '进行中 / 待审核',
  },
  'Đã hoàn thành': { en: 'Completed', zh: '已完成' },
  'Ảnh / Video': { en: 'Photo / Video', zh: '图片 / 视频' },
  'Cảm xúc / Hoạt động': { en: 'Feeling / Activity', zh: '心情 / 活动' },
  'Check-in / Cột mốc': { en: 'Check-in / Milestone', zh: '签到 / 里程碑' },
  'Bình luận': { en: 'Comment', zh: '评论' },
  'Viết bình luận...': { en: 'Write a comment...', zh: '写下评论...' },
  'Gửi bình luận': { en: 'Post Comment', zh: '发送评论' },
  'Xóa bài viết': { en: 'Delete Post', zh: '删除帖子' },
  'Hình ảnh bài viết CLB': { en: 'Club Post Photo', zh: '社团帖子图片' },
  'Đã thả tim': { en: 'Liked', zh: '已点赞' },
  'Thả tim': { en: 'Like', zh: '点赞' },
  'Việc của ban tôi / tôi': { en: 'My Dept / My Tasks', zh: '本部门 / 我的任务' },
  'Tất cả các ban': { en: 'All Departments', zh: '全部部门' },
  'Tất cả trạng thái': { en: 'All Statuses', zh: '全部状态' },
  'Tìm đầu việc, người phụ trách, ban...': {
    en: 'Search tasks, assignees, departments...',
    zh: '搜索任务、负责人、部门...',
  },
  'Hiện chưa có công việc nào được giao trong bộ lọc này.': {
    en: 'No tasks assigned under this filter yet.',
    zh: '当前筛选条件下暂无已分配任务。',
  },
  'Sửa công việc': { en: 'Edit Task', zh: '编辑任务' },
  'Xóa công việc': { en: 'Delete Task', zh: '删除任务' },
  'Cần làm': { en: 'To Do', zh: '待办' },
  'Đang thực hiện': { en: 'In Progress', zh: '进行中' },
  'Chờ duyệt': { en: 'Pending Review', zh: '待审核' },
  'Hoàn thành': { en: 'Done', zh: '已完成' },
  'Sản phẩm đã nộp': { en: 'Submitted Deliverable', zh: '已提交成果' },
  'Sản phẩm nộp bài': { en: 'Submitted Deliverable', zh: '提交的成果' },
  'Kiểm tra bài nộp tại chỗ': {
    en: 'Inspect Submission Inline',
    zh: '在线预览提交内容',
  },
  'Cập nhật link sản phẩm': {
    en: 'Update Deliverable Link',
    zh: '更新成果链接',
  },
  'Nộp link sản phẩm': { en: 'Submit Deliverable Link', zh: '提交成果链接' },
  'Dán link Drive / Docs / Canva / Figma...': {
    en: 'Paste Drive / Docs / Canva / Figma link...',
    zh: '粘贴 Drive / Docs / Canva / Figma 链接...',
  },
  'Ghi chú bàn giao cho Head / BĐH (tùy chọn)...': {
    en: 'Handover note for Head / BOD (optional)...',
    zh: '给部长 / 理事会的交接备注（选填）...',
  },
  'Cập nhật tiến độ': { en: 'Update Progress', zh: '更新进度' },
  'Sao chép liên kết tài liệu': { en: 'Copy Document Link', zh: '复制文档链接' },
  'Mở link': { en: 'Open Link', zh: '打开链接' },
  'Duyệt đạt': { en: 'Approve', zh: '审核通过' },
  'Gửi nộp bài': { en: 'Submit Work', zh: '提交成果' },
  '→ Cần làm': { en: '→ To Do', zh: '→ 待办' },
  '→ Đang thực hiện': { en: '→ In Progress', zh: '→ 进行中' },
  '→ Chờ duyệt': { en: '→ Pending Review', zh: '→ 待审核' },
  '✓ Duyệt hoàn thành': { en: '✓ Approve & Complete', zh: '✓ 审核完成' },
  'Duyệt hoàn thành': { en: 'Approve & Complete', zh: '审核完成' },
  'Chép link': { en: 'Copy Link', zh: '复制链接' },
  'Tạo bài viết': { en: 'Create Post', zh: '发布帖子' },
  '🌐 Toàn bộ CLB IGNISIA': {
    en: '🌐 All IGNISIA Club',
    zh: '🌐 IGNISIA 全社团',
  },
  'Ghim đầu bảng tin': { en: 'Pin to Top', zh: '置顶公告' },
  'Bạn đang cảm thấy thế nào?': {
    en: 'How are you feeling?',
    zh: '你现在感觉怎么样？',
  },
  'Check-in địa điểm': { en: 'Location Check-in', zh: '地点签到' },
  'Gắn thẻ thành viên / ban đồng hành': {
    en: 'Tag Members / Collaborating Depts',
    zh: '标记成员 / 合作部门',
  },
  'Ghi dấu cột mốc chiến dịch': {
    en: 'Mark Campaign Milestone',
    zh: '记录项目里程碑',
  },
  'Thêm vào bài viết của bạn': { en: 'Add to your post', zh: '添加到您的帖子' },
  'Gắn thẻ người khác': { en: 'Tag others', zh: '标记其他成员' },
  'Chọn ảnh từ máy': { en: 'Choose photo from device', zh: '从设备选择图片' },
  'Xem trước ảnh bài viết': { en: 'Post image preview', zh: '帖子图片预览' },
  'Tên đầu việc *': { en: 'Task Title *', zh: '任务名称 *' },
  'Ban phụ trách *': { en: 'Assigned Department *', zh: '负责部门 *' },
  'Mức độ ưu tiên': { en: 'Priority Level', zh: '优先级' },
  'Tiêu chuẩn': { en: 'Normal', zh: '普通' },
  'Ưu tiên cao': { en: 'High Priority', zh: '高优先级' },
  'Khẩn cấp': { en: 'Urgent', zh: '紧急' },
  'Hạn hoàn thành': { en: 'Due Date', zh: '截止日期' },
  'Thêm đầu việc con': { en: 'Add Subtask', zh: '添加子任务' },
  'Checklist đầu việc': { en: 'Task Checklist', zh: '任务清单' },
  'Danh sách đầu việc cần làm': { en: 'To-Do Checklist', zh: '待办事项清单' },
  'Ghi chú / Tiêu chuẩn': { en: 'Notes / Guidelines', zh: '备注 / 交付标准' },
  'Lưu ý / Tiêu chuẩn bàn giao': {
    en: 'Notes / Handover Guidelines',
    zh: '注意事项 / 交付标准',
  },
  'Ảnh mẫu / Reference': { en: 'Reference Images', zh: '参考图片' },
  'Link Sheet / Docs thêm': { en: 'Additional Sheet / Docs Links', zh: '附加表格 / 文档链接' },
  'Google Sheet / Docs bổ sung': {
    en: 'Additional Google Sheets / Docs',
    zh: '附加 Google 表格 / 文档',
  },
  'Tài liệu chính': { en: 'Primary Document', zh: '主文档' },
  'Nhân bản': { en: 'Duplicate', zh: '复制' },
  'Mặc định': { en: 'Default', zh: '默认' },
  'Cam lửa': { en: 'Flame Orange', zh: '火焰橙' },
  'Hoàng hôn': { en: 'Sunset', zh: '日落晚霞' },
  'Xanh hy vọng': { en: 'Hope Blue', zh: '希望蓝' },
  'Xanh lá': { en: 'Emerald Green', zh: '翡翠绿' },
  'Đêm sao PTNK': { en: 'PTNK Starry Night', zh: 'PTNK 星空夜' },
  '🔥 đang tràn đầy nhiệt huyết': {
    en: '🔥 feeling full of passion',
    zh: '🔥 充满热情与干劲',
  },
  '💖 cảm thấy hạnh phúc & tự hào': {
    en: '💖 feeling happy & proud',
    zh: '💖 感到幸福与自豪',
  },
  '🎉 đang ăn mừng cột mốc mới': {
    en: '🎉 celebrating a new milestone',
    zh: '🎉 庆祝新的里程碑',
  },
  '☕ đang chạy deadline cùng ban': {
    en: '☕ crunching deadlines with the team',
    zh: '☕ 和部门伙伴一起赶进度',
  },
  '📸 đang tác nghiệp tại hiện trường': {
    en: '📸 capturing moments on site',
    zh: '📸 正在活动现场拍摄记录',
  },
  '🌟 sẵn sàng lan tỏa yêu thương': {
    en: '🌟 ready to spread kindness',
    zh: '🌟 准备好传递温暖与爱心',
  },
  'Họp Online Google Meet': { en: 'Online Meeting via Google Meet', zh: 'Google Meet 线上会议' },
  'Điểm trao quà thiện nguyện': {
    en: 'Charity Gift Distribution Site',
    zh: '公益物资捐赠现场',
  },
  'Tất cả thành viên': { en: 'All Members', zh: '全体成员' },
  'Chào mừng thành viên IGNISIA PTNK Gen 4.0 đến với Không gian Nội bộ!': {
    en: 'Welcome IGNISIA PTNK Gen 4.0 members to the Internal Workspace!',
    zh: '欢迎 IGNISIA PTNK Gen 4.0 成员来到社团内部工作区！',
  },
  'Hoàn thiện nội dung & hình ảnh chiến dịch gây quỹ đầu tiên của Gen 4.0': {
    en: 'Finalize content & visuals for Gen 4.0’s first fundraising campaign',
    zh: '完善 Gen 4.0 首个募捐公益项目的文案与视觉设计',
  },
  'Ban Content biên tập câu chuyện chiến dịch, Ban Design chuẩn bị ảnh bìa tỷ lệ 16:9 và Ban Web Dev đăng tải lên cổng thông tin.': {
    en: 'Content Dept. drafts the campaign story, Design Dept. prepares a 16:9 cover banner, and Web Dev publishes it to the portal.',
    zh: '内容部撰写项目故事，设计部准备 16:9 封面图，网页开发组将其发布至门户网站。',
  },
  'Kiểm tra đồng bộ sao kê VietQR & chứng từ Google Sheets': {
    en: 'Verify VietQR ledger sync & Google Sheets receipts',
    zh: '检查 VietQR 账目同步与 Google Sheets 凭证',
  },
  'Đảm bảo mọi giao dịch thử nghiệm hiển thị chính xác mã cú pháp và link hóa đơn trên mục Sao kê 24/7.': {
    en: 'Ensure all test transactions accurately display reference codes and receipt links in the 24/7 Ledger.',
    zh: '确保所有测试交易在 24/7 账目公示中准确显示转账备注代码和凭证链接。',
  },
  'Hoàn thành khảo sát tốt nhất 1–2 ngày sau khi nhận task (quá 4 ngày chưa fill sheet sẽ chuyển task).': {
    en: 'Complete the survey within 1–2 days of task assignment (reassigned if sheet is unfilled after 4 days).',
    zh: '建议在接到任务后 1–2 天内完成调研（超过 4 天未填写表格将重新分配任务）。',
  },
  'Khảo sát tối thiểu 5 nguồn bán; ghi rõ quy cách combo/thùng ở cột Mô tả.': {
    en: 'Survey at least 5 vendors; specify combo/box packaging details in the Description column.',
    zh: '至少调研 5 家供应商；在“描述”栏中注明套装/整箱规格。',
  },
  'Chỉ mua khi có duyệt từ Head/Vice/BOD; báo trước nếu cần CLB thanh toán trực tiếp.': {
    en: 'Purchase only after Head/Vice/BOD approval; notify in advance if direct club payment is needed.',
    zh: '仅在获得部长/副部长/理事会批准后采购；如需社团直接付款请提前报备。',
  },
  'Chủ động báo hoạt động đã làm cho HR để cộng điểm.': {
    en: 'Proactively report completed activities to HR for participation points.',
    zh: '主动向人事部汇报已完成的活动以记录积分。',
  },

  // 11. Placeholders biểu mẫu toàn trang
  'VD: Nguyễn Văn A': { en: 'e.g., Nguyen Van A', zh: '例：阮文安' },
  'VD: 11 Toán PTNK - Ban PR': {
    en: 'e.g., 11 Math PTNK - PR Dept.',
    zh: '例：11 数学班 PTNK - 宣传部',
  },
  'VD: Xuân Yêu Thương 2026 / Workshop Làm Nến Thơm...': {
    en: 'e.g., Spring of Love 2026 / Scented Candle Workshop...',
    zh: '例：2026 暖春公益 / 手工香薰蜡烛工作坊...',
  },
  'Trẻ em & Giáo dục / Workshop / Ấn phẩm gây quỹ': {
    en: 'Children & Education / Workshop / Merch',
    zh: '儿童与教育 / 工作坊 / 公益义卖品',
  },
  'VD: TP. Hồ Chí Minh': { en: 'e.g., Ho Chi Minh City', zh: '例：胡志明市' },
  'VD: Mái ấm Thiện Duyên / Quỹ Thiện nguyện IGNISIA PTNK': {
    en: 'e.g., Thien Duyen Shelter / IGNISIA PTNK Charity Fund',
    zh: '例：善缘福利院 / IGNISIA PTNK 公益基金',
  },
  'https://res.cloudinary.com/... hoặc /images/banner-ignisia.jpg': {
    en: 'https://res.cloudinary.com/... or /images/banner-ignisia.jpg',
    zh: 'https://res.cloudinary.com/... 或 /images/banner-ignisia.jpg',
  },
  '1–2 câu tóm tắt ngắn gọn về đối tượng thụ hưởng và mục đích hoạt động...': {
    en: '1–2 concise sentences about beneficiaries and purpose...',
    zh: '用 1–2 句话简要概括受助对象与活动目的...',
  },
  'VD: Góp từng ngọn lửa nhỏ sưởi ấm mùa xuân vùng cao': {
    en: 'e.g., Every small spark warms up spring in the highlands',
    zh: '例：凝聚点滴星火，温暖山区新春',
  },
  'Viết bài giới thiệu đầy đủ về hoàn cảnh nhân vật/địa điểm, thông tin workshop/merch, kế hoạch trao quà và cam kết minh bạch...': {
    en: 'Write full details about beneficiaries, workshop/merch info, delivery plan, and transparency commitment...',
    zh: '详细撰写受助方背景、工作坊/义卖品信息、捐赠计划及透明承诺...',
  },
  'Nhập tiêu đề mục (VD: Thông tin set ấn phẩm / Thể lệ Workshop)...': {
    en: 'Enter section heading (e.g., Merch Set Info / Workshop Rules)...',
    zh: '输入章节标题（例：义卖套装信息 / 工作坊规则）...',
  },
  'Tiêu đề đoạn (tùy chọn)...': {
    en: 'Paragraph heading (optional)...',
    zh: '段落标题（选填）...',
  },
  'Nhập nội dung chi tiết...': {
    en: 'Enter detailed content...',
    zh: '输入详细内容...',
  },
  'Dán link ảnh hoặc bấm Tải ảnh...': {
    en: 'Paste image link or click Upload...',
    zh: '粘贴图片链接或点击上传...',
  },
  'Chú thích ảnh (tùy chọn)...': {
    en: 'Image caption (optional)...',
    zh: '图片说明（选填）...',
  },
  'Tiêu đề danh sách...': { en: 'List heading...', zh: '列表标题...' },
  'Tiêu đề lộ trình...': { en: 'Roadmap heading...', zh: '路线图标题...' },
  'Nội dung diễn ra...': { en: 'Activity description...', zh: '活动流程内容...' },
  'Tiêu đề bảng giá / gói ủng hộ...': {
    en: 'Pricing / Support tiers heading...',
    zh: '价格表 / 支持套餐标题...',
  },
  'Tên gói / Set ấn phẩm...': {
    en: 'Tier / Merch set name...',
    zh: '套餐 / 义卖套装名称...',
  },
  'Mức ủng hộ (VD: 55.000đ)': {
    en: 'Contribution amount (e.g., 55,000 VND)',
    zh: '支持金额（例：55,000 VNĐ）',
  },
  'Ngày (VD: 15/12/2026)': {
    en: 'Date (e.g., 15/12/2026)',
    zh: '日期（例：15/12/2026）',
  },
  'Tên hoạt động (VD: Khảo sát thực địa)': {
    en: 'Milestone name (e.g., Field Survey)',
    zh: '活动名称（例：实地调研）',
  },
  'Mô tả ngắn...': { en: 'Short description...', zh: '简短描述...' },
  'Tên hạng mục chi (VD: Quà tặng & Nhu yếu phẩm)': {
    en: 'Expense category (e.g., Gifts & Essentials)',
    zh: '支出类别（例：礼品与生活物资）',
  },
  'VD: Thư cảm ơn từ Mái ấm Thiện Duyên': {
    en: 'e.g., Thank-You Letter from Thien Duyen Shelter',
    zh: '例：来自善缘福利院的感谢信',
  },
  'Tóm tắt hành trình trao quà, số lượng phần quà đã bàn giao, tình hình giải ngân và lời cảm ơn gửi đến quý thầy cô, học sinh cùng các nhà hảo tâm...': {
    en: 'Summarize the gift handover journey, items delivered, disbursement status, and thank-you note to donors...',
    zh: '总结捐赠历程、交付物资数量、款项拨付情况以及对师生与爱心人士的感谢...',
  },
  'Số liệu (VD: 150)': { en: 'Metric value (e.g., 150)', zh: '数据（例：150）' },
  'Ý nghĩa (VD: Em nhỏ nhận quà Tết)': {
    en: 'Metric label (e.g., Children receiving gifts)',
    zh: '指标含义（例：受助儿童人数）',
  },
  'Dán link ảnh scan hoặc link Google Drive thư cảm ơn...': {
    en: 'Paste scanned image URL or Google Drive link...',
    zh: '粘贴感谢信扫描件链接或 Google Drive 链接...',
  },
  'URL ảnh...': { en: 'Image URL...', zh: '图片链接...' },
  'Chú thích ảnh (VD: Trao 50 phần quà tại điểm trường...)': {
    en: 'Photo caption (e.g., Delivering 50 gift packages...)',
    zh: '图片说明（例：向山区学校捐赠 50 份礼包...）',
  },
  'VD: Điểm tiếp nhận hiện vật — Trường PTNK Cơ sở 1': {
    en: 'e.g., In-kind Drop-off Hub — PTNK Campus 1',
    zh: '例：物资捐赠接收点 — 天才高中第一校区',
  },
  'VD: 153 Nguyễn Chí Thanh, Quận 5': {
    en: 'e.g., 153 Nguyen Chi Thanh, District 5',
    zh: '例：胡志明市第五郡阮志清路 153 号',
  },
  'VD: 153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP.HCM': {
    en: 'e.g., 153 Nguyen Chi Thanh, Ward 9, District 5, HCMC',
    zh: '例：胡志明市第五郡第九坊阮志清路 153 号',
  },
  'Tiêu đề khung 1 (VD: Sứ mệnh Gen 4.0)': {
    en: 'Card 1 Title (e.g., Gen 4.0 Mission)',
    zh: '卡片 1 标题（例：Gen 4.0 使命）',
  },
  'Nội dung khung 1...': { en: 'Card 1 content...', zh: '卡片 1 内容...' },
  'Tiêu đề khung 2 (VD: Minh bạch 24/7)': {
    en: 'Card 2 Title (e.g., 24/7 Transparency)',
    zh: '卡片 2 标题（例：24/7 透明账目）',
  },
  'Nội dung khung 2...': { en: 'Card 2 content...', zh: '卡片 2 内容...' },
  'Tiêu đề khung 3 (VD: Cơ cấu tổ chức)': {
    en: 'Card 3 Title (e.g., Organization Structure)',
    zh: '卡片 3 标题（例：组织架构）',
  },
  'Nội dung khung 3...': { en: 'Card 3 content...', zh: '卡片 3 内容...' },
  '/images/banner-ignisia.jpg hoặc https://...': {
    en: '/images/banner-ignisia.jpg or https://...',
    zh: '/images/banner-ignisia.jpg 或 https://...',
  },
  'Tiêu đề ngắn (tùy chọn)...': {
    en: 'Short title (optional)...',
    zh: '简短标题（选填）...',
  },
  'Hoặc dán trực tiếp link ảnh (https://...)...': {
    en: 'Or paste direct image link (https://...)...',
    zh: '或直接粘贴图片链接 (https://...)...',
  },
  'Hoặc nhập địa điểm khác...': {
    en: 'Or enter another location...',
    zh: '或输入其他地点...',
  },
  'VD: Ban PR, Ban Media, Nguyễn Văn A...': {
    en: 'e.g., PR Dept., Media Dept., Nguyen Van A...',
    zh: '例：宣传部、摄影部、阮文安...',
  },
  'VD: Cán mốc 100% quỹ chiến dịch Mùa Hè Xanh!': {
    en: 'e.g., Reached 100% funding goal for Green Summer!',
    zh: '例：绿色夏季公益项目达成 100% 筹款目标！',
  },
  'VD: Thiết kế poster chiến dịch Mùa Hè Xanh...': {
    en: 'e.g., Design poster for Green Summer campaign...',
    zh: '例：设计绿色夏季公益项目海报...',
  },
  'VD: Cả ban PR hoặc tên thành viên...': {
    en: 'e.g., Entire PR Dept. or member name...',
    zh: '例：宣传部全员或具体成员姓名...',
  },
  'VD: Bản final sau khi duyệt...': {
    en: 'e.g., Approved final version...',
    zh: '例：审核通过的最终版本...',
  },
  'Ghi rõ mục tiêu chung của đầu việc...': {
    en: 'Specify the main objective of this task...',
    zh: '说明此项任务的总体目标...',
  },
  'Tiêu đề checklist...': { en: 'Checklist heading...', zh: '清单标题...' },
  'Tiêu đề lưu ý...': { en: 'Note heading...', zh: '注意事项标题...' },
  'Ghi chú kích thước ảnh, tone màu, format file...': {
    en: 'Note image dimensions, color palette, file format...',
    zh: '备注图片尺寸、色调及文件格式...',
  },
  'Link ảnh mẫu hoặc tải lên...': {
    en: 'Reference image link or upload...',
    zh: '参考图片链接或上传...',
  },
  'Mô tả ảnh mẫu...': {
    en: 'Reference image description...',
    zh: '参考图片说明...',
  },
  'Tên tài liệu (VD: Sheet ngân sách)': {
    en: 'Document name (e.g., Budget Sheet)',
    zh: '文档名称（例：预算表格）',
  },
  'https://... (để trống sẽ dùng Logo IGNISIA)': {
    en: 'https://... (leave blank to use IGNISIA Logo)',
    zh: 'https://...（留空则默认使用 IGNISIA 标志）',
  },
  'VD: Lê Minh': { en: 'e.g., Le Minh', zh: '例：黎明' },
  'VD: 11 Toán': { en: 'e.g., Grade 11 Math', zh: '例：11 数学班' },
  'VD: Trưởng Web Developer, Giải thưởng học thuật, Đóng góp chiến dịch...': {
    en: 'e.g., Head Web Developer, Academic Awards, Campaign Contributions...',
    zh: '例：网页开发组组长、学科竞赛奖项、公益项目贡献...',
  },
  'VD: Mở bán Pre-order Wrapped In Wonder': {
    en: 'e.g., Wrapped In Wonder Pre-order Launch',
    zh: '例：Wrapped In Wonder 义卖预售开启',
  },
  // Đồng bộ đợt thiết kế lại: chữ mới trong giao diện và dữ liệu mặc định
  'IGNISIA PTNK | Thiện nguyện và sao kê thu chi công khai': {
    en: 'IGNISIA PTNK | Charity work and public income and expense statements',
    zh: 'IGNISIA PTNK | 公益活动与公开收支明细',
  },
  'Chiến dịch gây quỹ | IGNISIA PTNK': {
    en: 'Fundraising campaigns | IGNISIA PTNK',
    zh: '募捐项目 | IGNISIA PTNK',
  },
  'Thời khóa biểu và lịch hoạt động | IGNISIA PTNK': {
    en: 'Schedule and activities | IGNISIA PTNK',
    zh: '日程与活动 | IGNISIA PTNK',
  },
  'Bản đồ thiện nguyện | IGNISIA PTNK': {
    en: 'Charity map | IGNISIA PTNK',
    zh: '公益地图 | IGNISIA PTNK',
  },
  'Sao kê thu chi | IGNISIA PTNK': {
    en: 'Income and expense statement | IGNISIA PTNK',
    zh: '收支明细 | IGNISIA PTNK',
  },
  'Bảng tin và hoạt động | IGNISIA PTNK': {
    en: 'News feed and activities | IGNISIA PTNK',
    zh: '动态与活动 | IGNISIA PTNK',
  },
  'Tổ chức và nhân sự | IGNISIA PTNK': {
    en: 'Organization and people | IGNISIA PTNK',
    zh: '组织与成员 | IGNISIA PTNK',
  },
  'Không gian nội bộ | IGNISIA PTNK': {
    en: 'Internal workspace | IGNISIA PTNK',
    zh: '内部空间 | IGNISIA PTNK',
  },
  'Câu lạc bộ Thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu (Gen 4.0)': {
    en: 'IGNISIA Charity Club, High School for the Gifted (Gen 4.0)',
    zh: 'IGNISIA 公益社团，天才高中（Gen 4.0）',
  },
  'Học sinh Phổ thông Năng khiếu làm thiện nguyện và công khai thu chi': {
    en: 'Students of the High School for the Gifted doing charity work with public income and expenses',
    zh: '天才高中学生做公益，收支公开',
  },
  'IGNISIA là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Chúng mình nhận đóng góp qua VietQR, cập nhật thu chi tự động từ Google Sheets và công khai biên bản bàn giao sau mỗi chuyến đi.': {
    en: 'IGNISIA is a charity club run by students of the VNU-HCM High School for the Gifted (PTNK). We accept donations through VietQR, update income and expenses automatically from Google Sheets, and publish a handover report after every trip.',
    zh: 'IGNISIA 是胡志明市国家大学附属天才高中（PTNK）学生的公益社团。我们通过 VietQR 接收捐款，收支自动从 Google Sheets 更新，并在每次行程结束后公开交接报告。',
  },
  'Đưa học sinh Phổ thông Năng khiếu đến với các hoạt động thiện nguyện cụ thể, có người chịu trách nhiệm và có báo cáo.': {
    en: 'Bringing students of the High School for the Gifted into concrete charity work, with someone accountable and a report at the end.',
    zh: '让天才高中的学生参与具体的公益活动，每项活动都有负责人，并有总结报告。',
  },
  'Sao kê công khai': {
    en: 'Public statement',
    zh: '公开收支明细',
  },
  'Các khoản thu và chi được ghi vào Google Sheets của câu lạc bộ và hiển thị lại trên trang này.': {
    en: 'Income and expenses are recorded in the club\'s Google Sheets and shown again on this page.',
    zh: '收入和支出记录在社团的 Google Sheets 中，并在本页重新显示。',
  },
  'Nhân sự Gen 4.0 chia thành 8 ban: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography và PR.': {
    en: 'Gen 4.0 members are organized into 8 departments: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography and PR.',
    zh: 'Gen 4.0 成员分为 8 个部门：Executive、Web Developer、HR-ER、Content、Logs、Design、Photography 和 PR。',
  },
  'Điểm tiếp nhận và trụ sở': {
    en: 'Collection point and headquarters',
    zh: '接收点与总部',
  },
  'Trường Phổ thông Năng khiếu, Cơ sở 1 (Quận 5)': {
    en: 'High School for the Gifted, Campus 1 (District 5)',
    zh: '天才高中一部（第五郡）',
  },
  '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh': {
    en: '153 Nguyen Chi Thanh, Ward 9, District 5, Ho Chi Minh City',
    zh: '胡志明市第五郡第 9 坊阮志清路 153 号',
  },
  'Trường Phổ thông Năng khiếu, Cơ sở 2 (Thủ Đức)': {
    en: 'High School for the Gifted, Campus 2 (Thu Duc)',
    zh: '天才高中二部（守德）',
  },
  'Khu đô thị Đại học Quốc gia TP.HCM, Phường Linh Trung, TP. Thủ Đức': {
    en: 'VNU-HCM Urban Area, Linh Trung Ward, Thu Duc City',
    zh: '胡志明市国家大学城，岭中坊，守德市',
  },
  'Toàn CLB': {
    en: 'Whole club',
    zh: '全社团',
  },
  'Mọi đầu việc của các ban (Executive, Web Developer, HR-ER, Content, Logs, Design, Photography, PR) được cập nhật tập trung tại đây. Thành viên chủ động cập nhật tiến độ công việc trước deadline nhé!': {
    en: 'Tasks from every department (Executive, Web Developer, HR-ER, Content, Logs, Design, Photography, PR) are updated in one place here. Members, please update your progress before the deadline!',
    zh: '各部门（Executive、Web Developer、HR-ER、Content、Logs、Design、Photography、PR）的任务都集中更新在这里。请各位成员在截止日期前主动更新进度！',
  },
  'Đảm bảo mọi giao dịch thử nghiệm hiển thị chính xác mã cú pháp và link hóa đơn trên mục Sao kê công khai.': {
    en: 'Make sure every test transaction shows the correct syntax code and invoice link in the public statement section.',
    zh: '确保所有测试交易在公开收支明细栏目中正确显示转账代码和发票链接。',
  },
  'Tổ chức và nhân sự': {
    en: 'Organization and people',
    zh: '组织与成员',
  },
  'Ủng hộ quỹ': {
    en: 'Donate to the fund',
    zh: '捐款',
  },
  'Sửa mô tả và ảnh bìa': {
    en: 'Edit description and cover',
    zh: '编辑简介和封面',
  },
  'Sứ mệnh': {
    en: 'Mission',
    zh: '使命',
  },
  'Ban Điều Hành và thành viên': {
    en: 'Executive Board and members',
    zh: '执行委员会与成员',
  },
  'Hiển thị': {
    en: 'Showing',
    zh: '显示',
  },
  'hồ sơ nhân sự': {
    en: 'staff profiles',
    zh: '份成员档案',
  },
  'Tất cả': {
    en: 'All',
    zh: '全部',
  },
  'Không tìm thấy thành viên phù hợp với từ khóa "': {
    en: 'No member matches the keyword "',
    zh: '没有找到与关键词匹配的成员："',
  },
  'Xóa bộ lọc': {
    en: 'Clear filters',
    zh: '清除筛选',
  },
  'Đồng hành cùng các chiến dịch gây quỹ và hoạt động cộng đồng của IGNISIA PTNK': {
    en: 'Taking part in the fundraising campaigns and community activities of IGNISIA PTNK',
    zh: '参与 IGNISIA PTNK 的募捐项目和社区活动',
  },
  'Tài khoản cho thành viên câu lạc bộ và người theo dõi chiến dịch': {
    en: 'Accounts for club members and people following campaigns',
    zh: '面向社团成员和关注项目者的账户',
  },
  'Ai cũng xem được sao kê và chiến dịch mà không cần đăng nhập. Không gian nội bộ chỉ mở cho thành viên đã được Ban Điều Hành cấp quyền.': {
    en: 'Anyone can view the statement and campaigns without signing in. The internal workspace is open only to members approved by the Executive Board.',
    zh: '无需登录即可查看收支明细和项目。内部空间仅向已获执行委员会授权的成员开放。',
  },
  'Trường Phổ thông Năng khiếu, ĐHQG-HCM': {
    en: 'High School for the Gifted, VNU-HCM',
    zh: '胡志明市国家大学附属天才高中',
  },
  'Đăng nhập bằng tài khoản thành viên hoặc Ban Điều Hành để tiếp tục': {
    en: 'Sign in with a member or Executive Board account to continue',
    zh: '请使用成员或执行委员会账户登录后继续',
  },
  'hoặc': {
    en: 'or',
    zh: '或',
  },
  'Bạn chưa có tài khoản?': {
    en: 'Don\'t have an account yet?',
    zh: '还没有账户？',
  },
  'Bằng việc tiếp tục, bạn đã đồng ý với': {
    en: 'By continuing, you agree to',
    zh: '继续即表示您同意',
  },
  'của': {
    en: 'of',
    zh: '的',
  },
  'Lớp / Đơn vị (hoặc Ban nếu là thành viên CLB)': {
    en: 'Class / unit (or department if you are a club member)',
    zh: '班级 / 单位（社团成员请填所在部门）',
  },
  'Xác nhận mật khẩu *': {
    en: 'Confirm password *',
    zh: '确认密码 *',
  },
  'Đã có tài khoản?': {
    en: 'Already have an account?',
    zh: '已有账户？',
  },
  'Nhập địa chỉ email đã đăng ký tài khoản, hệ thống sẽ gửi liên kết đặt lại mật khẩu mới.': {
    en: 'Enter the email you registered with and we will send a link to reset your password.',
    zh: '请输入注册时使用的邮箱，我们会发送重置密码的链接。',
  },
  'Quay lại đăng nhập': {
    en: 'Back to sign in',
    zh: '返回登录',
  },
  'Đăng nhập IGNISIA PTNK': {
    en: 'Sign in to IGNISIA PTNK',
    zh: '登录 IGNISIA PTNK',
  },
  'Đóng': {
    en: 'Close',
    zh: '关闭',
  },
  'Họ và tên': {
    en: 'Full name',
    zh: '姓名',
  },
  'Lớp, ban đang tham gia': {
    en: 'Class and department',
    zh: '班级与所在部门',
  },
  'Mã CK:': {
    en: 'Transfer code:',
    zh: '转账代码：',
  },
  'Hồ sơ tổng kết và nghiệm thu đã công bố': {
    en: 'Summary and acceptance report published',
    zh: '总结与验收报告已发布',
  },
  'Xem hình ảnh bàn giao thực địa, số liệu tác động và thư cảm ơn từ': {
    en: 'See photos of the on-site handover, impact figures and the thank-you letter from',
    zh: '查看现场交接照片、成效数据，以及来自以下单位的感谢信：',
  },
  'Xem hồ sơ nghiệm thu': {
    en: 'View acceptance report',
    zh: '查看验收报告',
  },
  'Câu chuyện': {
    en: 'Story',
    zh: '故事',
  },
  'Danh sách ủng hộ (': {
    en: 'Supporters (',
    zh: '捐款名单（',
  },
  'Mới': {
    en: 'New',
    zh: '新',
  },
  'Hoạt động được khởi xướng bởi': {
    en: 'This activity was started by',
    zh: '本活动由以下组织发起：',
  },
  'nhằm kết nối sự chung tay của thầy cô, học sinh và các nhà hảo tâm. Toàn bộ đóng góp được sao kê công khai theo mã cú pháp': {
    en: 'to bring together teachers, students and donors. All contributions are published in the public statement under the code',
    zh: '旨在汇聚师生与爱心人士的力量。所有捐款均按代码公开记录在收支明细中，代码为',
  },
  'Các mốc hoạt động thực địa và cập nhật triển khai sẽ được Ban Điều Hành cập nhật liên tục tại đây.': {
    en: 'Field milestones and implementation updates will be posted here by the Executive Board.',
    zh: '现场活动节点和进展将由执行委员会持续在此更新。',
  },
  'Ủng hộ ngay': {
    en: 'Donate now',
    zh: '立即捐款',
  },
  'Hồ sơ nghiệm thu đang được hoàn thiện': {
    en: 'The acceptance report is being completed',
    zh: '验收报告正在整理中',
  },
  'đang tổng hợp hình ảnh bàn giao thực địa, chứng từ giải ngân và thư cảm ơn từ đơn vị tiếp nhận.': {
    en: 'is compiling photos of the on-site handover, disbursement receipts and the thank-you letter from the receiving organization.',
    zh: '正在整理现场交接照片、拨款凭证以及接收单位的感谢信。',
  },
  'Ngày nghiệm thu:': {
    en: 'Acceptance date:',
    zh: '验收日期：',
  },
  'Báo cáo tổng kết:': {
    en: 'Summary report:',
    zh: '总结报告：',
  },
  'Ảnh trao quà và nghiệm thu thực địa (': {
    en: 'Gift handover and on-site acceptance photos (',
    zh: '赠礼与现场验收照片（',
  },
  'Biên bản bàn giao và chứng từ tổng hợp': {
    en: 'Handover record and combined receipts',
    zh: '交接记录与汇总凭证',
  },
  'Tài liệu đối soát chi tiết lưu trữ công khai bởi Ban Điều Hành.': {
    en: 'Detailed reconciliation documents kept publicly by the Executive Board.',
    zh: '执行委员会公开保存的详细核对文件。',
  },
  'Đã đạt được': {
    en: 'Raised so far',
    zh: '已筹得',
  },
  'Số tiền đã kê khai có chứng từ (': {
    en: 'Declared amount with receipts (',
    zh: '已申报且有凭证的金额（',
  },
  'Số tiền đã kê khai chưa chứng từ (': {
    en: 'Declared amount without receipts (',
    zh: '已申报但无凭证的金额（',
  },
  'Chiến dịch hiện chưa ghi nhận chi tiết cơ cấu khoản chi': {
    en: 'This campaign has no breakdown of expenses recorded yet',
    zh: '该项目暂未记录支出明细',
  },
  'Ấn phẩm và workshop gây quỹ': {
    en: 'Fundraising prints and workshops',
    zh: '义卖周边与筹款工作坊',
  },
  'Dự án gây quỹ (': {
    en: 'Fundraising projects (',
    zh: '募捐项目（',
  },
  'Ấn phẩm và workshop (': {
    en: 'Prints and workshops (',
    zh: '周边与工作坊（',
  },
  'Các hoạt động chính thức sẽ được Ban Điều Hành cập nhật tại đây. Trong lúc chờ, bạn vẫn có thể ủng hộ Quỹ chung IGNISIA qua VietQR.': {
    en: 'Official activities will be posted here by the Executive Board. In the meantime you can still donate to the IGNISIA general fund through VietQR.',
    zh: '官方活动将由执行委员会在此发布。在此期间，您仍可通过 VietQR 向 IGNISIA 总基金捐款。',
  },
  'Đang gây quỹ': {
    en: 'Fundraising',
    zh: '筹款中',
  },
  'lượt ủng hộ •': {
    en: 'donations •',
    zh: '次捐款 •',
  },
  'Những nơi IGNISIA PTNK đã đến': {
    en: 'Places IGNISIA PTNK has been',
    zh: 'IGNISIA PTNK 去过的地方',
  },
  'Mỗi': {
    en: 'Each',
    zh: '每个',
  },
  'trên bản đồ là một địa điểm câu lạc bộ đã triển khai chiến dịch. Bấm vào dấu chỉ để xem chiến dịch và hồ sơ giải ngân.': {
    en: 'on the map is a place where the club has run a campaign. Click a pin to see the campaign and its disbursement records.',
    zh: '地图上代表社团开展过项目的地点。点击图钉可查看项目和拨款记录。',
  },
  'Mở bản đồ toàn trang': {
    en: 'Open full-page map',
    zh: '打开全页地图',
  },
  'QĐ. Hoàng Sa (Việt Nam)': {
    en: 'Hoang Sa Islands (Vietnam)',
    zh: '黄沙群岛（越南）',
  },
  'QĐ. Trường Sa (Việt Nam)': {
    en: 'Truong Sa Islands (Vietnam)',
    zh: '长沙群岛（越南）',
  },
  'Đã đạt': {
    en: 'Reached',
    zh: '已达',
  },
  'Không tìm thấy địa điểm phù hợp': {
    en: 'No matching place found',
    zh: '没有找到匹配的地点',
  },
  'Thử đổi bộ lọc hoặc nhập địa chỉ vào thanh tìm kiếm Google Maps phía trên.': {
    en: 'Try changing the filter or enter an address in the Google Maps search bar above.',
    zh: '请尝试更改筛选条件，或在上方的 Google 地图搜索栏中输入地址。',
  },
  'Lưu trực tiếp vào cấu hình bản đồ thiện nguyện trên Supabase': {
    en: 'Save directly to the charity map settings on Supabase',
    zh: '直接保存到 Supabase 上的公益地图配置',
  },
  'Tên địa điểm / Mái ấm / Điểm quyên góp *': {
    en: 'Place / shelter / donation point name *',
    zh: '地点 / 收容所 / 捐赠点名称 *',
  },
  'Từ khóa định vị Google Maps': {
    en: 'Google Maps search keyword',
    zh: 'Google 地图定位关键词',
  },
  'Vĩ độ (Lat, không bắt buộc)': {
    en: 'Latitude (Lat, optional)',
    zh: '纬度（Lat，选填）',
  },
  'Kinh độ (Lng, không bắt buộc)': {
    en: 'Longitude (Lng, optional)',
    zh: '经度（Lng，选填）',
  },
  'Hủy': {
    en: 'Cancel',
    zh: '取消',
  },
  'Tháng': {
    en: 'Month',
    zh: '月份',
  },
  'Hôm nay': {
    en: 'Today',
    zh: '今天',
  },
  'Tất cả ban (': {
    en: 'All departments (',
    zh: '全部部门（',
  },
  'hoạt động khác': {
    en: 'more activities',
    zh: '项其他活动',
  },
  'Hoạt động': {
    en: 'Activities',
    zh: '活动',
  },
  'Cập nhật trực tiếp lên Thời khóa biểu IGNISIA PTNK': {
    en: 'Update the IGNISIA PTNK schedule directly',
    zh: '直接更新 IGNISIA PTNK 日程表',
  },
  'Tên hoạt động / Sự kiện *': {
    en: 'Activity / event name *',
    zh: '活动 / 事件名称 *',
  },
  'Ban phụ trách': {
    en: 'Responsible department',
    zh: '负责部门',
  },
  'Địa điểm / Link họp': {
    en: 'Location / meeting link',
    zh: '地点 / 会议链接',
  },
  'Nội dung chi tiết': {
    en: 'Details',
    zh: '详细内容',
  },
  'Quyên góp qua VietQR': {
    en: 'Donate via VietQR',
    zh: '通过 VietQR 捐款',
  },
  'Hoạt động “': {
    en: 'The activity “',
    zh: '活动“',
  },
  '” đã diễn ra và đã đóng nhận quỹ riêng.': {
    en: '” has taken place and no longer accepts separate donations.',
    zh: '”已举行，不再单独接收捐款。',
  },
  'Nội dung chuyển khoản bên dưới đã đổi sang': {
    en: 'The transfer content below has switched to',
    zh: '下方的转账内容已改为',
  },
  'quỹ chung': {
    en: 'the general fund of',
    zh: '总基金：',
  },
  '. Khoản đóng góp của bạn sẽ dùng cho các hoạt động tiếp theo.': {
    en: '. Your contribution will go to upcoming activities.',
    zh: '。您的捐款将用于后续活动。',
  },
  'Quét bằng app ngân hàng hoặc MoMo': {
    en: 'Scan with your banking app or MoMo',
    zh: '请使用银行 App 或 MoMo 扫码',
  },
  'Sao kê cập nhật từ Google Sheets, định kỳ 15 phút một lần.': {
    en: 'The statement updates from Google Sheets every 15 minutes.',
    zh: '收支明细每 15 分钟从 Google Sheets 更新一次。',
  },
  'Ngân hàng hoặc ví nhận quỹ': {
    en: 'Receiving bank or wallet',
    zh: '收款银行或电子钱包',
  },
  'Số tài khoản': {
    en: 'Account number',
    zh: '账号',
  },
  'Mức đóng góp tham khảo': {
    en: 'Suggested amounts',
    zh: '参考捐款金额',
  },
  'Họ tên và lớp (không bắt buộc)': {
    en: 'Name and class (optional)',
    zh: '姓名与班级（选填）',
  },
  'Nội dung chuyển khoản': {
    en: 'Transfer content',
    zh: '转账内容',
  },
  'Viết không dấu, ví dụ: tên + lớp': {
    en: 'No diacritics, e.g. name + class',
    zh: '不带越南语声调符号，例：姓名 + 班级',
  },
  'Nhật ký hoạt động trên Facebook': {
    en: 'Activity log on Facebook',
    zh: 'Facebook 活动记录',
  },
  'Ảnh chụp tại các chuyến đi, thông báo tuyển thành viên và bài tổng kết sau mỗi đợt trao quà được đăng trên fanpage chính thức của câu lạc bộ.': {
    en: 'Photos from our trips, recruitment announcements and wrap-up posts after each gift handover are published on the club\'s official fanpage.',
    zh: '行程照片、招募通知和每次赠礼后的总结文章，都发布在社团官方粉丝页上。',
  },
  'Khung bên cạnh cuộn được. Nếu trình duyệt đang chặn quảng cáo và khung không hiện, hãy mở fanpage ở tab mới.': {
    en: 'The frame beside this text scrolls. If your browser is blocking ads and the frame does not show, open the fanpage in a new tab.',
    zh: '旁边的窗口可以滚动。如果浏览器拦截了广告导致窗口不显示，请在新标签页打开粉丝页。',
  },
  'Mở fanpage': {
    en: 'Open fanpage',
    zh: '打开粉丝页',
  },
  'Kênh TikTok của CLB': {
    en: 'Club TikTok channel',
    zh: '社团 TikTok 频道',
  },
  'Các mục': {
    en: 'Sections',
    zh: '栏目',
  },
  'Tài khoản nhận quỹ': {
    en: 'Fund account',
    zh: '收款账户',
  },
  'Ngân hàng hoặc ví': {
    en: 'Bank or wallet',
    zh: '银行或电子钱包',
  },
  'Điều hướng chân trang': {
    en: 'Footer navigation',
    zh: '页脚导航',
  },
  'Điều khoản sử dụng và minh bạch quỹ': {
    en: 'Terms of use and fund transparency',
    zh: '使用条款与资金公开',
  },
  'Hướng dẫn ẩn danh và xóa dữ liệu': {
    en: 'How to go anonymous and delete data',
    zh: '匿名与删除数据指南',
  },
  'Quy định, minh bạch và quyền dữ liệu cá nhân': {
    en: 'Rules, transparency and personal data rights',
    zh: '规定、公开透明与个人数据权利',
  },
  '1. Mục đích thu thập và sử dụng thông tin': {
    en: '1. Purpose of collecting and using information',
    zh: '1. 信息收集与使用目的',
  },
  'chỉ thu thập thông tin cơ bản khi bạn tự đăng nhập bằng Google hoặc email (họ tên, địa chỉ email, ảnh đại diện công khai). Thông tin này dùng để xác thực thành viên câu lạc bộ và phân quyền trong không gian nội bộ.': {
    en: 'only collects basic information when you sign in with Google or email (full name, email address, public profile picture). It is used to verify club members and assign permissions in the internal workspace.',
    zh: '仅在您通过 Google 或邮箱登录时收集基本信息（姓名、邮箱地址、公开头像）。这些信息用于验证社团成员，并在内部空间分配权限。',
  },
  '2. Dữ liệu sao kê giao dịch': {
    en: '2. Statement data',
    zh: '2. 收支明细数据',
  },
  'Mục sao kê chỉ hiển thị tên người gửi và nội dung chuyển khoản do ngân hàng hoặc ví điện tử cung cấp, để mọi người đối chiếu được các khoản thu chi. Câu lạc bộ không thu thập số dư tài khoản cá nhân hay mật khẩu ngân hàng, và không bán dữ liệu cho bên thứ ba.': {
    en: 'The statement shows only the sender\'s name and the transfer content provided by the bank or e-wallet, so anyone can cross-check income and expenses. The club does not collect personal account balances or banking passwords, and does not sell data to third parties.',
    zh: '收支明细只显示银行或电子钱包提供的付款人姓名和转账内容，方便大家核对收支。社团不收集个人账户余额或银行密码，也不向第三方出售数据。',
  },
  '3. Lưu trữ và bảo mật': {
    en: '3. Storage and security',
    zh: '3. 存储与安全',
  },
  'Dữ liệu được lưu trên Supabase, truyền qua kết nối HTTPS và giới hạn quyền xem theo vai trò. Phiên đăng nhập trên trình duyệt được xóa khi bạn đăng xuất.': {
    en: 'Data is stored on Supabase, sent over HTTPS, and access is limited by role. The browser sign-in session is cleared when you sign out.',
    zh: '数据存储在 Supabase，通过 HTTPS 传输，并按角色限制查看权限。退出登录后，浏览器中的登录会话会被清除。',
  },
  '1. Nguyên tắc tiếp nhận và giải ngân quỹ': {
    en: '1. Principles for receiving and disbursing funds',
    zh: '1. 资金接收与拨付原则',
  },
  'Các khoản đóng góp vào tài khoản chính thức': {
    en: 'Contributions to the official account',
    zh: '向官方账户',
  },
  ') được ghi vào bảng sao kê công khai và dùng đúng mục đích của từng chiến dịch.': {
    en: ') are recorded in the public statement and used for the stated purpose of each campaign.',
    zh: ') 的捐款会记录在公开收支明细中，并按各项目的既定用途使用。',
  },
  '2. Cú pháp chuyển khoản và xử lý chuyển nhầm': {
    en: '2. Transfer syntax and handling mistaken transfers',
    zh: '2. 转账格式与误转处理',
  },
  'Khi chuyển khoản, bạn ghi mã chiến dịch vào nội dung, ví dụ': {
    en: 'When you transfer, put the campaign code in the transfer content, for example',
    zh: '转账时，请在转账内容中写明项目代码，例如',
  },
  '. Nếu không ghi mã, khoản đóng góp được tính vào Quỹ chung IGNISIA để hỗ trợ các dự án đang triển khai. Nếu chuyển nhầm, bạn nhắn Fanpage trong vòng 48 giờ kèm biên lai để câu lạc bộ đối soát và hoàn trả.': {
    en: '. If you leave out the code, your contribution goes to the IGNISIA general fund for ongoing projects. If you transferred by mistake, message the Fanpage within 48 hours with the receipt so the club can reconcile and refund.',
    zh: '。如未填写代码，捐款将计入 IGNISIA 总基金，用于正在进行的项目。如误转账，请在 48 小时内联系粉丝页并附上回执，社团将核对并退款。',
  },
  '3. Nghiệm thu và chứng từ': {
    en: '3. Acceptance and receipts',
    zh: '3. 验收与凭证',
  },
  'Khi một dự án kết thúc, Ban Điều Hành đăng hóa đơn giải ngân, ảnh trao tặng và thư cảm ơn ở trang chiến dịch tương ứng.': {
    en: 'When a project ends, the Executive Board posts disbursement invoices, handover photos and thank-you letters on the matching campaign page.',
    zh: '项目结束后，执行委员会会在对应项目页面发布拨款发票、赠礼照片和感谢信。',
  },
  '1. Yêu cầu ẩn tên trên bảng sao kê': {
    en: '1. Requesting to hide your name in the statement',
    zh: '1. 申请在收支明细中隐藏姓名',
  },
  'Nếu bạn muốn đóng góp ẩn danh hoặc ẩn họ tên trong lịch sử giao dịch công khai, hãy nhắn Fanpage chính thức của': {
    en: 'If you want to donate anonymously or hide your name in the public transaction history, message the official Fanpage of',
    zh: '如果您希望匿名捐款，或在公开交易记录中隐藏姓名，请联系',
  },
  'kèm mã giao dịch và thời gian chuyển khoản. Ban Điều Hành sẽ đổi tên hiển thị thành': {
    en: 'with the transaction code and the time of transfer. The Executive Board will change the display name to',
    zh: '官方粉丝页，并附上交易编号和转账时间。执行委员会会将显示名称改为',
  },
  'trong vòng 24 giờ.': {
    en: 'within 24 hours.',
    zh: '，处理时间为 24 小时内。',
  },
  '2. Yêu cầu xóa tài khoản và dữ liệu cá nhân': {
    en: '2. Requesting deletion of your account and personal data',
    zh: '2. 申请删除账户和个人数据',
  },
  'Thành viên hoặc người dùng đã đăng ký bằng Google hoặc email có thể yêu cầu xóa hồ sơ đăng nhập bất cứ lúc nào, bằng cách nhắn Fanpage Facebook của câu lạc bộ. Dữ liệu định danh sẽ được gỡ trong vòng 48 giờ làm việc.': {
    en: 'Members and users who registered with Google or email can ask for their sign-in profile to be deleted at any time by messaging the club\'s Facebook Fanpage. Identifying data will be removed within 48 working hours.',
    zh: '通过 Google 或邮箱注册的成员或用户可随时联系社团的 Facebook 粉丝页，申请删除登录档案。身份数据将在 48 个工作小时内删除。',
  },
  'Nhắn Fanpage IGNISIA PTNK': {
    en: 'Message the IGNISIA PTNK Fanpage',
    zh: '联系 IGNISIA PTNK 粉丝页',
  },
  'Trợ lý AI IGNISIA • Sẵn sàng hỗ trợ': {
    en: 'IGNISIA AI assistant • Ready to help',
    zh: 'IGNISIA AI 助手 • 随时为您服务',
  },
  'Bé Lửa đang trả lời': {
    en: 'Little Flame is replying',
    zh: '小火苗正在回复',
  },
  'Xem sao kê công khai ở đâu?': {
    en: 'Where can I see the public statement?',
    zh: '在哪里查看公开收支明细？',
  },
  'Toàn bộ CLB IGNISIA': {
    en: 'The whole IGNISIA club',
    zh: '整个 IGNISIA 社团',
  },
  'Tên ban hoặc tên thành viên được nhắc đến': {
    en: 'Department or member being mentioned',
    zh: '被提及的部门或成员姓名',
  },
  'Tiêu đề thông báo': {
    en: 'Announcement title',
    zh: '公告标题',
  },
  'ví dụ: ten@example.com': {
    en: 'e.g., name@example.com',
    zh: '例：name@example.com',
  },
  'Tiêu đề khung 2 (VD: Sao kê công khai)': {
    en: 'Panel 2 title (e.g., Public statement)',
    zh: '第 2 栏标题（例：公开收支明细）',
  },
  'Tạo chiến dịch': {
    en: 'Create campaign',
    zh: '创建项目',
  },
  '+ Tạo chiến dịch': {
    en: '+ Create campaign',
    zh: '+ 创建项目',
  },
  'Không gian nội bộ': {
    en: 'Internal workspace',
    zh: '内部空间',
  },
  'Drive tổng, bảng tin và công việc của ban': {
    en: 'Main Drive, internal feed and department tasks',
    zh: '总 Drive、内部动态与部门任务',
  },
  'Công việc': {
    en: 'Tasks',
    zh: '任务',
  },
  'Chiến dịch': {
    en: 'Campaigns',
    zh: '公益项目',
  },
  'Về câu lạc bộ': {
    en: 'About the club',
    zh: '关于社团',
  },
  'Khám phá': {
    en: 'Explore',
    zh: '探索',
  },
  'Chiến dịch và sự kiện': {
    en: 'Campaigns and events',
    zh: '项目与活动',
  },
  'Bảng tin Facebook': {
    en: 'Facebook feed',
    zh: 'Facebook 动态',
  },
  'Video và TikTok': {
    en: 'Video and TikTok',
    zh: '视频与 TikTok',
  },
  'Giới thiệu': {
    en: 'About',
    zh: '关于',
  },
  'Về IGNISIA PTNK': {
    en: 'About IGNISIA PTNK',
    zh: '关于 IGNISIA PTNK',
  },
  'Cách câu lạc bộ công khai thu chi': {
    en: 'How the club publishes income and expenses',
    zh: '社团如何公开收支',
  },
  'Cơ cấu và nhân sự': {
    en: 'Structure and people',
    zh: '架构与成员',
  },
  'Pháp lý và dữ liệu cá nhân': {
    en: 'Legal and personal data',
    zh: '法律与个人数据',
  },
  'Đăng xuất': {
    en: 'Sign out',
    zh: '退出登录',
  },
  'Tìm trong sao kê': {
    en: 'Search the statement',
    zh: '在收支明细中搜索',
  },
  'Bảng tin mạng xã hội': {
    en: 'Social media feed',
    zh: '社交媒体动态',
  },
  'Tổng hợp': {
    en: 'Collected:',
    zh: '汇总：',
  },
  'bài viết và ảnh Facebook,': {
    en: 'Facebook posts and photos,',
    zh: '条 Facebook 帖子和照片，',
  },
  'video Facebook và': {
    en: 'Facebook videos and',
    zh: '个 Facebook 视频和',
  },
  'video TikTok': {
    en: 'TikTok videos',
    zh: '个 TikTok 视频',
  },
  'Bài viết và ảnh Facebook (': {
    en: 'Facebook posts and photos (',
    zh: 'Facebook 帖子和照片（',
  },
  'Kênh TikTok (': {
    en: 'TikTok channel (',
    zh: 'TikTok 频道（',
  },
  'Dòng thời gian của fanpage': {
    en: 'Fanpage timeline',
    zh: '粉丝页时间线',
  },
  'Kênh chính thức:': {
    en: 'Official channels:',
    zh: '官方渠道：',
  },
  'Mở video trên TikTok': {
    en: 'Open video on TikTok',
    zh: '在 TikTok 上打开视频',
  },
  'Ghim bài viết / video mới lên web': {
    en: 'Pin a new post / video to the site',
    zh: '将新帖子 / 视频固定到网站',
  },
  'Đường dẫn bài viết / video *': {
    en: 'Post / video link *',
    zh: '帖子 / 视频链接 *',
  },
  'Ghim lên trang': {
    en: 'Pin to page',
    zh: '固定到页面',
  },
  ', mã': {
    en: ', ID',
    zh: '，编号',
  },
  'Xóa từ khóa': {
    en: 'Clear search',
    zh: '清除搜索',
  },
  'Chưa có chứng từ': {
    en: 'No receipt yet',
    zh: '暂无凭证',
  },
};

const NORMALIZED_PHRASE_MAP = new Map(
  Object.entries(AUTO_PHRASES).map(([vi, translations]) => [
    vi.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase(),
    translations,
  ])
);

const DYNAMIC_PATTERNS = [
  {
    regex: /^(.+?)\s*[—|]\s*Chiến dịch IGNISIA PTNK$/i,
    en: (m) => m[1] + ' | IGNISIA PTNK Campaign',
    zh: (m) => m[1] + ' | IGNISIA PTNK 公益项目',
  },
  {
    regex: /^Bản đồ Việt Nam trên Google Maps \((\d+) dấu chỉ đỏ\)$/i,
    en: (m) => 'Vietnam on Google Maps (' + m[1] + ' red pins)',
    zh: (m) => 'Google 地图上的越南（' + m[1] + ' 个红色图钉）',
  },
  {
    regex: /^Quỹ thiện nguyện (.+)$/i,
    en: (m) => 'Charity fund of ' + m[1],
    zh: (m) => m[1] + ' 公益基金',
  },
  {
    regex: /^Chiến dịch: (.+)$/i,
    en: (m) => 'Campaign: ' + m[1],
    zh: (m) => '项目：' + m[1],
  },
  {
    regex: /^Thành viên tích cực thuộc ban (.+?) của Câu lạc bộ Thiện nguyện IGNISIA PTNK (.+)\.$/i,
    en: (m) => 'Active member of the ' + m[1] + ' department of the IGNISIA PTNK Charity Club ' + m[2] + '.',
    zh: (m) => 'IGNISIA PTNK 公益社团 ' + m[2] + ' ' + m[1] + ' 部门的积极成员。',
  },
  {
    regex: /^Google Maps chi tiết - (.+)$/i,
    en: (m) => 'Google Maps details - ' + m[1],
    zh: (m) => 'Google 地图详情 - ' + m[1],
  },
];

const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

function lookupExactWithPunctuation(core, targetLang) {
  const clean = core.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const exact = NORMALIZED_PHRASE_MAP.get(clean.toLowerCase());
  if (exact && targetLang in exact) return exact[targetLang];

  const suffixMatch = clean.match(/^(.+?)(\s*[:*…]+|\s*\.\.\.)$/);
  if (suffixMatch) {
    const baseHit = NORMALIZED_PHRASE_MAP.get(suffixMatch[1].trim().toLowerCase());
    if (baseHit && targetLang in baseHit) {
      return baseHit[targetLang] + suffixMatch[2];
    }
  }
  return null;
}

function translateTextString(rawText, targetLang) {
  if (!rawText || targetLang === 'vi') return rawText;
  const leadingMatch = rawText.match(/^\s*/);
  const trailingMatch = rawText.match(/\s*$/);
  const leadingSpace = leadingMatch ? leadingMatch[0] : '';
  const trailingSpace = trailingMatch ? trailingMatch[0] : '';
  const core = rawText.replace(/\s+/g, ' ').trim();
  if (!core) return rawText;

  const direct = lookupExactWithPunctuation(core, targetLang);
  if (direct !== null) {
    if (direct === '') return '';
    return leadingSpace + direct + trailingSpace;
  }

  if (!VI_DIACRITIC_RE.test(core)) {
    return rawText;
  }

  for (let i = 0; i < DYNAMIC_PATTERNS.length; i += 1) {
    const rule = DYNAMIC_PATTERNS[i];
    const match = core.match(rule.regex);
    if (match && rule[targetLang]) {
      return leadingSpace + rule[targetLang](match) + trailingSpace;
    }
  }

  return rawText;
}

function syncDocumentTitle(targetLang) {
  if (typeof document === 'undefined') return;
  const current = document.title || '';
  if (current && current !== lastAppliedDocumentTitle) {
    baseDocumentTitle = current;
  }
  const source = baseDocumentTitle || current;
  const nextTitle = targetLang === 'vi' ? source : translateTextString(source, targetLang);
  lastAppliedDocumentTitle = nextTitle;
  if (nextTitle && document.title !== nextTitle) {
    document.title = nextTitle;
  }
}

function shouldSkipElement(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
  const tag = el.tagName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE') return true;
  return Boolean(el.closest('[data-no-translate="true"]'));
}

function processTextNode(node, targetLang) {
  if (!node || node.nodeType !== Node.TEXT_NODE) return;
  if (shouldSkipElement(node.parentElement)) return;

  const currentVal = node.nodeValue || '';
  if (!ORIGINAL_NODE_VALUES.has(node)) {
    if (!currentVal.trim()) return;
    ORIGINAL_NODE_VALUES.set(node, currentVal);
  } else if (
    LAST_APPLIED_NODE_VALUES.has(node) &&
    currentVal !== LAST_APPLIED_NODE_VALUES.get(node)
  ) {
    ORIGINAL_NODE_VALUES.set(node, currentVal);
  }

  const sourceVi = ORIGINAL_NODE_VALUES.get(node);
  const nextVal = targetLang === 'vi' ? sourceVi : translateTextString(sourceVi, targetLang);

  LAST_APPLIED_NODE_VALUES.set(node, nextVal);
  if (nextVal !== currentVal) {
    node.nodeValue = nextVal;
  }
}

function processElementAttrs(el, targetLang) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE || shouldSkipElement(el)) return;
  let attrStore = ORIGINAL_ATTRS.get(el);
  if (!attrStore) {
    attrStore = {};
    ORIGINAL_ATTRS.set(el, attrStore);
  }
  let appliedStore = LAST_APPLIED_ATTRS.get(el);
  if (!appliedStore) {
    appliedStore = {};
    LAST_APPLIED_ATTRS.set(el, appliedStore);
  }

  for (let i = 0; i < TRANSLATABLE_ATTRS.length; i += 1) {
    const attr = TRANSLATABLE_ATTRS[i];
    if (!el.hasAttribute(attr)) continue;
    const curAttrVal = el.getAttribute(attr) || '';
    if (!(attr in attrStore)) {
      attrStore[attr] = curAttrVal;
    } else if (attr in appliedStore && curAttrVal !== appliedStore[attr]) {
      attrStore[attr] = curAttrVal;
    }

    const sourceVi = attrStore[attr];
    const nextAttrVal = targetLang === 'vi' ? sourceVi : translateTextString(sourceVi, targetLang);
    appliedStore[attr] = nextAttrVal;
    if (nextAttrVal !== curAttrVal) {
      el.setAttribute(attr, nextAttrVal);
    }
  }
}

function walkTree(rootNode, targetLang) {
  if (!rootNode) return;
  if (rootNode.nodeType === Node.TEXT_NODE) {
    processTextNode(rootNode, targetLang);
    return;
  }
  if (rootNode.nodeType === Node.ELEMENT_NODE) {
    if (shouldSkipElement(rootNode)) return;
    processElementAttrs(rootNode, targetLang);
  }
  const walker = document.createTreeWalker(
    rootNode,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    null
  );
  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      processTextNode(current, targetLang);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(current, targetLang);
    }
    current = walker.nextNode();
  }
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'vi' || saved === 'en' || saved === 'zh') return saved;
    } catch {
      // ignore
    }
    return 'vi';
  });

  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    const currentMeta = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];
    document.documentElement.lang = currentMeta.htmlLang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useLayoutEffect(() => {
    const rootEl = document.getElementById('root');
    if (rootEl) {
      walkTree(rootEl, lang);
    }
    syncDocumentTitle(lang);
  }, [lang]);

  useLayoutEffect(() => {
    const rootEl = document.getElementById('root');
    if (!rootEl) return undefined;

    if (!window.__ignisiaOrigConfirm) {
      window.__ignisiaOrigConfirm = window.confirm.bind(window);
      window.confirm = (msg) =>
        window.__ignisiaOrigConfirm(
          typeof msg === 'string' ? translateTextString(msg, langRef.current) : msg
        );
    }
    if (!window.__ignisiaOrigAlert) {
      window.__ignisiaOrigAlert = window.alert.bind(window);
      window.alert = (msg) =>
        window.__ignisiaOrigAlert(
          typeof msg === 'string' ? translateTextString(msg, langRef.current) : msg
        );
    }

    const observer = new MutationObserver((mutations) => {
      const activeLang = langRef.current;
      for (let i = 0; i < mutations.length; i += 1) {
        const mutation = mutations[i];
        if (mutation.type === 'characterData') {
          processTextNode(mutation.target, activeLang);
        } else if (mutation.type === 'attributes') {
          processElementAttrs(mutation.target, activeLang);
        } else if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((added) => walkTree(added, activeLang));
        }
      }
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRS,
    });

    const titleEl = document.querySelector('title');
    let titleObserver = null;
    if (titleEl) {
      titleObserver = new MutationObserver(() => syncDocumentTitle(langRef.current));
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      if (titleObserver) titleObserver.disconnect();
    };
  }, []);

  const cycleLanguage = () => {
    setLang((prev) => {
      const idx = LANGUAGES.findIndex((item) => item.code === prev);
      return LANGUAGES[(idx + 1) % LANGUAGES.length].code;
    });
  };

  const value = useMemo(() => {
    const currentLangObj = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];
    const t = (key, fallback) =>
      TRANSLATIONS[lang]?.[key] || TRANSLATIONS.vi?.[key] || fallback || key;

    return {
      lang,
      setLang,
      cycleLanguage,
      currentLangObj,
      t,
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}