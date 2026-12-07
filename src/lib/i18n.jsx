import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { EXTRA_AUTO_PHRASES } from './i18nV2';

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
    'nav.statement': 'Sao kê thu chi',
    'nav.statementDesc': 'Từng khoản thu và chi, kèm chứng từ',
    'nav.clubIgnisia': 'CLB Ignisia PTNK',
    'nav.social': 'Bảng tin MXH',
    'nav.socialDesc': 'Hoạt động Facebook và TikTok của CLB',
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
    'hero.clubPrefix': 'CLB Thiện nguyện',
    'hero.titleBefore': 'Thiện nguyện học sinh PTNK,',
    'hero.titleHighlight': 'công khai',
    'hero.titleAfter': 'từng khoản thu chi',
    'hero.subtitle':
      'IGNISIA là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Chúng mình nhận đóng góp qua VietQR, cập nhật thu chi từ Google Sheets và công khai biên bản bàn giao sau mỗi chuyến đi.',
    'hero.ctaDonate': 'Quyên góp qua VietQR',
    'hero.ctaStatement': 'Xem sao kê',
    'hero.ctaMenu': 'Danh mục',
    'hero.accountLabel': 'Tài khoản quỹ:',
    'hero.copyAccount': 'Sao chép',
    'hero.copied': 'Đã chép',
    'hero.fundPrefix': 'Quỹ Thiện nguyện',
    'hero.fundSync': 'Cập nhật từ Google Sheets mỗi 15 phút',
    'hero.statIn': 'Tổng thu vào',
    'hero.statInSub': 'lượt đóng góp ghi nhận',
    'hero.statOut': 'Tổng đã giải ngân',
    'hero.statOutSub': 'đợt chi công khai',
    'hero.statBalance': 'Số dư quỹ hiện tại',
    'hero.statBalanceSub': 'Số dư thực tế theo sao kê',
    'hero.statTransparency': 'Sao kê công khai',
    'hero.statPublic': 'giao dịch công khai',
    'hero.statPublicSub': 'Lấy từ Google Sheets của CLB',
    'hero.exploreTitle': 'Khám phá các phân mục',
    'hero.exploreSub': 'Chọn từng chuyên mục để xem thông tin chi tiết',
    'hero.cardCampTitle': 'Chiến dịch gây quỹ',
    'hero.cardCampSub': 'chiến dịch đang mở',
    'hero.cardCampDesc':
      'Theo dõi tiến độ quyên góp và lịch hoạt động thiện nguyện của IGNISIA PTNK.',
    'hero.cardStmtTitle': 'Sao kê thu chi',
    'hero.cardStmtSub': 'giao dịch công khai',
    'hero.cardStmtDesc': 'Xem từng khoản thu và chi, lấy từ Google Sheets của câu lạc bộ.',
    'hero.cardSocialTitle': 'Bảng tin và hoạt động',
    'hero.cardSocialSub': 'Facebook và TikTok chính thức',
    'hero.cardSocialDesc': 'Ảnh, video và nhật ký các chuyến đi thiện nguyện của CLB.',
    'hero.cardAboutTitle': 'Tổ chức và nhân sự',
    'hero.cardAboutSub': 'thành viên, 8 ban',
    'hero.cardAboutDesc':
      'Giới thiệu câu lạc bộ, Ban Điều Hành và danh sách thành viên IGNISIA PTNK.',
    'stmt.badge': 'Sao kê thu chi',
    'stmt.title': 'Dòng tiền thu chi và chứng từ công khai',
    'stmt.subtitle':
      'Dữ liệu lấy từ Google Sheets (Apps Script) của câu lạc bộ, cập nhật định kỳ mỗi 15 phút.',
    'stmt.liveBadge': 'Đang đồng bộ Google Sheets',
    'stmt.emptyBadge': 'Chưa có giao dịch trên Sheet',
    'stmt.exportCsv': 'Xuất CSV',
    'stmt.refresh': 'Làm mới',
    'stmt.chartTitle': 'Biểu đồ thu chi theo ngày',
    'stmt.updatedAt': 'Cập nhật lúc:',
    'stmt.chartIn': 'Thu vào (VNĐ)',
    'stmt.chartOut': 'Chi ra (VNĐ)',
    'stmt.searchPlaceholder': 'Tìm tên người ủng hộ, nội dung CK, mã GD...',
    'stmt.all': 'Tất cả',
    'stmt.in': 'Thu vào (+)',
    'stmt.out': 'Chi ra (-)',
    'stmt.campaignPrefix': 'Chiến dịch:',
    'stmt.reset': 'Đặt lại',
    'stmt.summaryIn': 'Thu',
    'stmt.summaryOut': 'Chi',
    'stmt.summaryDiff': 'Chênh lệch',
    'stmt.colTime': 'Thời gian / Mã GD',
    'stmt.colSender': 'Người gửi / Đơn vị',
    'stmt.colNote': 'Nội dung giao dịch',
    'stmt.colCampaign': 'Chiến dịch',
    'stmt.colReceipt': 'Chứng từ',
    'stmt.colAmount': 'Số tiền',
    'stmt.emptyFiltered': 'Không tìm thấy giao dịch phù hợp với điều kiện lọc hiện tại.',
    'stmt.emptyDefault':
      'Chưa có giao dịch nào trên bảng sao kê. Dữ liệu sẽ hiện ra khi câu lạc bộ cập nhật Google Sheets.',
    'stmt.viewReceipt': 'Xem hóa đơn',
    'stmt.loadMore': 'Xem thêm giao dịch',
    'stmt.receiptModalTitle': 'Chứng từ giao dịch',
    'stmt.openNewTab': 'Mở tab mới',
    'stmt.receiptPdfTitle': 'Chứng từ dạng PDF hoặc thư mục Drive',
    'stmt.receiptPdfDesc':
      'Trình duyệt không hiển thị trực tiếp định dạng tệp này. Bấm nút bên dưới để mở toàn bộ hồ sơ chứng từ.',
    'stmt.openDrive': 'Mở chứng từ trên Google Drive',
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
    'nav.statement': 'Income and expense statement',
    'nav.statementDesc': 'Every income and expense, with receipts',
    'nav.clubIgnisia': 'IGNISIA PTNK',
    'nav.social': 'Social Feed',
    'nav.socialDesc': 'The club’s Facebook and TikTok activity',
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
    'hero.clubPrefix': 'Charity Club',
    'hero.titleBefore': 'PTNK student charity with',
    'hero.titleHighlight': 'every donation',
    'hero.titleAfter': 'and expense made public',
    'hero.subtitle':
      'IGNISIA is a charity club run by students of the VNU-HCM High School for the Gifted (PTNK). We accept donations through VietQR, update income and expenses from Google Sheets, and publish a handover report after every trip.',
    'hero.ctaDonate': 'Donate via VietQR',
    'hero.ctaStatement': 'View the statement',
    'hero.ctaMenu': 'Directory',
    'hero.accountLabel': 'Fund account:',
    'hero.copyAccount': 'Copy',
    'hero.copied': 'Copied',
    'hero.fundPrefix': 'Charity Fund',
    'hero.fundSync': 'Updated from Google Sheets every 15 minutes',
    'hero.statIn': 'Total Received',
    'hero.statInSub': 'donations recorded',
    'hero.statOut': 'Total Disbursed',
    'hero.statOutSub': 'public disbursements',
    'hero.statBalance': 'Current Balance',
    'hero.statBalanceSub': 'Actual balance per ledger',
    'hero.statTransparency': 'Public statement',
    'hero.statPublic': 'public transactions',
    'hero.statPublicSub': 'Taken from the club’s Google Sheets',
    'hero.exploreTitle': 'Explore Sections',
    'hero.exploreSub': 'Select any category to view full details',
    'hero.cardCampTitle': 'Fundraising Campaigns',
    'hero.cardCampSub': 'active campaigns',
    'hero.cardCampDesc':
      'Track fundraising progress and upcoming charity activities of IGNISIA PTNK.',
    'hero.cardStmtTitle': 'Income and expense statement',
    'hero.cardStmtSub': 'public transactions',
    'hero.cardStmtDesc': 'See every income and expense, taken from the club’s Google Sheets.',
    'hero.cardSocialTitle': 'News feed and activities',
    'hero.cardSocialSub': 'Official Facebook and TikTok',
    'hero.cardSocialDesc': 'Photos, videos and logs from the club’s charity trips.',
    'hero.cardAboutTitle': 'Organization and members',
    'hero.cardAboutSub': 'members, 8 departments',
    'hero.cardAboutDesc':
      'Meet our club, Executive Board, and student members at IGNISIA PTNK.',
    'stmt.badge': 'Income and expense statement',
    'stmt.title': 'Income, expenses and public receipts',
    'stmt.subtitle':
      'Data comes from the club’s Google Sheets (Apps Script) and refreshes every 15 minutes.',
    'stmt.liveBadge': 'Synced with Google Sheets',
    'stmt.emptyBadge': 'No sheet transactions yet',
    'stmt.exportCsv': 'Export CSV',
    'stmt.refresh': 'Refresh',
    'stmt.chartTitle': 'Daily income and expense chart',
    'stmt.updatedAt': 'Updated at:',
    'stmt.chartIn': 'Income (VND)',
    'stmt.chartOut': 'Expense (VND)',
    'stmt.searchPlaceholder': 'Search donor name, transfer note, or TX ID...',
    'stmt.all': 'All',
    'stmt.in': 'Income (+)',
    'stmt.out': 'Expense (-)',
    'stmt.campaignPrefix': 'Campaign:',
    'stmt.reset': 'Reset',
    'stmt.summaryIn': 'Income',
    'stmt.summaryOut': 'Expense',
    'stmt.summaryDiff': 'Net Balance',
    'stmt.colTime': 'Date / TX ID',
    'stmt.colSender': 'Sender / Payee',
    'stmt.colNote': 'Transaction Note',
    'stmt.colCampaign': 'Campaign',
    'stmt.colReceipt': 'Receipt',
    'stmt.colAmount': 'Amount',
    'stmt.emptyFiltered': 'No transactions match your current filter criteria.',
    'stmt.emptyDefault':
      'No transactions on the statement yet. Data will appear once the club updates its Google Sheets.',
    'stmt.viewReceipt': 'View Receipt',
    'stmt.loadMore': 'Load more transactions',
    'stmt.receiptModalTitle': 'Transaction Receipt',
    'stmt.openNewTab': 'Open in new tab',
    'stmt.receiptPdfTitle': 'PDF Document or Drive Folder',
    'stmt.receiptPdfDesc':
      'Browser preview is unavailable for this file type. Click below to view the full receipt archive.',
    'stmt.openDrive': 'Open Receipt on Google Drive',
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
    'nav.statement': '收支明细',
    'nav.statementDesc': '每一笔收支及凭证',
    'nav.clubIgnisia': 'IGNISIA PTNK 社团',
    'nav.social': '社交动态',
    'nav.socialDesc': '社团的 Facebook 和 TikTok 动态',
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
    'hero.clubPrefix': '学生公益社团',
    'hero.titleBefore': 'PTNK 学生公益，',
    'hero.titleHighlight': '每一笔收支',
    'hero.titleAfter': '都公开可查',
    'hero.subtitle':
      'IGNISIA 是胡志明市国家大学附属天才高中（PTNK）学生的公益社团。我们通过 VietQR 接收捐款，收支从 Google Sheets 更新，并在每次行程结束后公开交接报告。',
    'hero.ctaDonate': '通过 VietQR 捐赠',
    'hero.ctaStatement': '查看收支明细',
    'hero.ctaMenu': '功能目录',
    'hero.accountLabel': '公益账户：',
    'hero.copyAccount': '复制账号',
    'hero.copied': '已复制',
    'hero.fundPrefix': '公益基金',
    'hero.fundSync': '每 15 分钟从 Google Sheets 更新',
    'hero.statIn': '累计收入',
    'hero.statInSub': '笔已记录捐赠',
    'hero.statOut': '累计支出',
    'hero.statOutSub': '笔公开拨款',
    'hero.statBalance': '当前基金余额',
    'hero.statBalanceSub': '账目实时实际余额',
    'hero.statTransparency': '公开收支明细',
    'hero.statPublic': '笔公开交易',
    'hero.statPublicSub': '来自社团的 Google Sheets',
    'hero.exploreTitle': '探索板块',
    'hero.exploreSub': '选择任意板块查看详细信息',
    'hero.cardCampTitle': '募捐公益项目',
    'hero.cardCampSub': '个进行中项目',
    'hero.cardCampDesc': '查看 IGNISIA PTNK 募捐进度与公益活动日程。',
    'hero.cardStmtTitle': '收支明细',
    'hero.cardStmtSub': '笔公开交易',
    'hero.cardStmtDesc': '查看每一笔收入和支出，数据来自社团的 Google Sheets。',
    'hero.cardSocialTitle': '动态与活动',
    'hero.cardSocialSub': '官方 Facebook 和 TikTok',
    'hero.cardSocialDesc': '社团公益行程的照片、视频和日志。',
    'hero.cardAboutTitle': '组织与成员',
    'hero.cardAboutSub': '名成员，8 个部门',
    'hero.cardAboutDesc': '介绍社团宗旨、理事会及 IGNISIA PTNK 成员名录。',
    'stmt.badge': '收支明细',
    'stmt.title': '公开的收支与凭证',
    'stmt.subtitle': '数据来自社团的 Google Sheets（Apps Script），每 15 分钟刷新一次。',
    'stmt.liveBadge': '已与 Google Sheets 同步',
    'stmt.emptyBadge': '表格暂无交易记录',
    'stmt.exportCsv': '导出 CSV',
    'stmt.refresh': '刷新',
    'stmt.chartTitle': '每日收支图表',
    'stmt.updatedAt': '更新时间：',
    'stmt.chartIn': '收入 (VND)',
    'stmt.chartOut': '支出 (VND)',
    'stmt.searchPlaceholder': '搜索捐赠人、转账备注或交易编号...',
    'stmt.all': '全部',
    'stmt.in': '收入 (+)',
    'stmt.out': '支出 (-)',
    'stmt.campaignPrefix': '项目：',
    'stmt.reset': '重置',
    'stmt.summaryIn': '收入',
    'stmt.summaryOut': '支出',
    'stmt.summaryDiff': '收支结余',
    'stmt.colTime': '时间 / 交易编号',
    'stmt.colSender': '捐赠人 / 收款方',
    'stmt.colNote': '交易备注',
    'stmt.colCampaign': '所属项目',
    'stmt.colReceipt': '凭证',
    'stmt.colAmount': '金额',
    'stmt.emptyFiltered': '未找到符合当前筛选条件的交易记录。',
    'stmt.emptyDefault': '收支明细中暂无交易。社团更新 Google Sheets 后数据会显示在这里。',
    'stmt.viewReceipt': '查看凭证',
    'stmt.loadMore': '查看更多交易',
    'stmt.receiptModalTitle': '交易凭证',
    'stmt.openNewTab': '在新标签页打开',
    'stmt.receiptPdfTitle': 'PDF 文件或 Google Drive 文件夹',
    'stmt.receiptPdfDesc': '浏览器无法直接预览此格式，请点击下方按钮打开完整凭证档案。',
    'stmt.openDrive': '在 Google Drive 中打开凭证',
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
  'Xem ảnh': { en: 'View photo', zh: '查看照片' },
  'Xem video': { en: 'Watch video', zh: '观看视频' },
  'Chào mừng': { en: 'Welcome', zh: '欢迎' },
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
  'Mục tiêu (VNĐ) *': { en: 'Goal (VND) *', zh: '目标金额 (VND) *' },
  'Đã nhận (VNĐ)': { en: 'Raised (VND)', zh: '已筹金额 (VND)' },
  'Số tiền (VNĐ)': { en: 'Amount (VND)', zh: '金额 (VND)' },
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
    zh: '支持金额（例：55,000 VND）',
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
  // Đợt chỉnh sửa câu chữ và bổ sung bản dịch (2026-12)
  'Sao kê thu chi': {
    en: 'Income and expense statement',
    zh: '收支明细',
  },
  'Thiện nguyện và sao kê công khai': {
    en: 'Charity work and a public statement',
    zh: '公益活动与公开收支明细',
  },
  'Trang sao kê chỉ lấy tên người gửi và nội dung chuyển khoản do ngân hàng hoặc ví điện tử cung cấp, để đối soát thu chi. Chúng tôi không thu thập số dư tài khoản cá nhân hay mật khẩu ngân hàng, và không bán dữ liệu cho bên thứ ba.': {
    en: 'The statement page only shows the sender name and transfer note provided by the bank or e-wallet, so that income and expenses can be reconciled. We do not collect personal account balances or banking passwords, and we do not sell data to third parties.',
    zh: '收支明细页面只显示银行或电子钱包提供的付款人姓名和转账备注，用于核对收支。我们不收集个人账户余额或银行密码，也不向第三方出售数据。',
  },
  'Mọi khoản đóng góp qua tài khoản chính thức': {
    en: 'Every donation made to the official account',
    zh: '通过官方账户收到的每一笔捐款',
  },
  '1. Yêu cầu ẩn tên trên bảng sao kê': {
    en: '1. Request to hide your name on the statement',
    zh: '1. 申请在收支明细中隐藏姓名',
  },
  '1. Mục đích thu thập và sử dụng thông tin': {
    en: '1. Purpose of collecting and using information',
    zh: '1. 信息收集与使用目的',
  },
  '3. Lưu trữ và bảo mật': {
    en: '3. Storage and security',
    zh: '3. 存储与安全',
  },
  '1. Nguyên tắc tiếp nhận và giải ngân quỹ': {
    en: '1. Principles for receiving and disbursing funds',
    zh: '1. 基金接收与支出原则',
  },
  '2. Cú pháp chuyển khoản và xử lý chuyển nhầm': {
    en: '2. Transfer note format and handling wrong transfers',
    zh: '2. 转账备注格式与误转处理',
  },
  '3. Nghiệm thu và chứng từ': {
    en: '3. Acceptance and receipts',
    zh: '3. 验收与凭证',
  },
  '2. Yêu cầu xóa tài khoản và dữ liệu cá nhân': {
    en: '2. Request to delete your account and personal data',
    zh: '2. 申请删除账户与个人数据',
  },
  'Quét QR': {
    en: 'Scan QR',
    zh: '扫码',
  },
  'Câu lạc bộ Thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu (Gen 4.0)': {
    en: 'IGNISIA Charity Club, High School for the Gifted (Gen 4.0)',
    zh: 'IGNISIA 公益社团，天才高中（Gen 4.0）',
  },
  'Học sinh PTNK làm thiện nguyện và công khai từng khoản thu chi': {
    en: 'PTNK students doing charity work and publishing every income and expense',
    zh: 'PTNK 学生做公益，并公开每一笔收支',
  },
  'IGNISIA PTNK (Gen 4.0) là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu (ĐHQG-HCM). Chúng mình gây quỹ cho trẻ em và các cộng đồng khó khăn, nhận đóng góp qua VietQR và công khai sao kê thu chi cập nhật từ Google Sheets.': {
    en: 'IGNISIA PTNK (Gen 4.0) is a charity club run by students of the High School for the Gifted (VNU-HCM). We raise funds for children and disadvantaged communities, accept donations through VietQR, and publish an income and expense statement updated from Google Sheets.',
    zh: 'IGNISIA PTNK（Gen 4.0）是天才高中（胡志明市国家大学）学生的公益社团。我们为儿童和困难社区筹款，通过 VietQR 接收捐款，并公开从 Google Sheets 更新的收支明细。',
  },
  'Đưa học sinh Phổ thông Năng khiếu đến với các hoạt động thiện nguyện cụ thể, có người chịu trách nhiệm và có báo cáo sau mỗi chuyến đi.': {
    en: 'Bringing PTNK students into specific charity activities, each with someone accountable and a report after every trip.',
    zh: '让 PTNK 学生参与具体的公益活动，每项活动都有负责人，每次行程后都有报告。',
  },
  'Sao kê công khai': {
    en: 'Public statement',
    zh: '公开收支明细',
  },
  'Các khoản thu và chi được ghi vào Google Sheets của câu lạc bộ, rồi cập nhật lên website mỗi 15 phút.': {
    en: 'Income and expenses are recorded in the club’s Google Sheets, then updated on this website every 15 minutes.',
    zh: '收入与支出先记录在社团的 Google Sheets 中，再每 15 分钟更新到本网站。',
  },
  'Nhân sự Gen 4.0 chia thành 8 ban: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography và PR.': {
    en: 'The Gen 4.0 team is split into 8 departments: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography and PR.',
    zh: 'Gen 4.0 团队分为 8 个部门：Executive、Web Developer、HR-ER、Content、Logs、Design、Photography 和 PR。',
  },
  'Trường Phổ thông Năng khiếu, Cơ sở 1 (Quận 5)': {
    en: 'High School for the Gifted, Campus 1 (District 5)',
    zh: '天才高中第一校区（第五郡）',
  },
  'Trường Phổ thông Năng khiếu, Cơ sở 2 (Thủ Đức)': {
    en: 'High School for the Gifted, Campus 2 (Thu Duc)',
    zh: '天才高中第二校区（守德）',
  },
  'CLB Thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu': {
    en: 'IGNISIA Charity Club, High School for the Gifted',
    zh: 'IGNISIA 公益社团，天才高中',
  },
  'Đăng nhập để theo dõi chiến dịch, xem không gian nội bộ và quản lý nội dung nếu bạn có quyền.': {
    en: 'Sign in to follow campaigns, open the internal workspace and manage content if you have permission.',
    zh: '登录后可关注项目、进入内部工作区，有权限的话还能管理内容。',
  },
  'Tiêu đề khung 2 (VD: Sao kê công khai)': {
    en: 'Title of box 2 (e.g. Public statement)',
    zh: '第 2 栏标题（例如：公开收支明细）',
  },
  'VD: “150” và “Phần quà trao tận tay”; “12” và “Hộ gia đình được hỗ trợ”.': {
    en: 'e.g. “150” and “Gifts handed over in person”; “12” and “Households supported”.',
    zh: '例如：“150”和“当面送出的礼物”；“12”和“获得帮助的家庭”。',
  },
  '🌟 háo hức cho chuyến đi sắp tới': {
    en: '🌟 excited for the next trip',
    zh: '🌟 期待下一次行程',
  },
  'VD: Chiến dịch Mùa Hè Xanh đã đủ quỹ!': {
    en: 'e.g. The Green Summer campaign has reached its funding goal!',
    zh: '例如：绿色夏天项目已筹满资金！',
  },
  'Trường PTNK, Cơ sở 1 (Quận 5)': {
    en: 'PTNK School, Campus 1 (District 5)',
    zh: 'PTNK 学校第一校区（第五郡）',
  },
  'Trường PTNK, Cơ sở 2 (Thủ Đức)': {
    en: 'PTNK School, Campus 2 (Thu Duc)',
    zh: 'PTNK 学校第二校区（守德）',
  },
  'nhằm kết nối sự chung tay của thầy cô, học sinh và các nhà hảo tâm. Toàn bộ đóng góp được sao kê công khai theo mã cú pháp': {
    en: 'to bring teachers, students and donors together. Every donation is listed publicly under the transfer code',
    zh: '为凝聚老师、学生和爱心人士的力量而发起。所有捐款都按转账代码公开列出，代码为',
  },
  'Báo cáo tổng kết hoạt động:': {
    en: 'Activity summary report:',
    zh: '活动总结报告：',
  },
  'Hoạt động đã diễn ra, đã khóa mã QR chuyển khoản': {
    en: 'Activity has taken place, the transfer QR code is locked',
    zh: '活动已举行，转账二维码已锁定',
  },
  'Hoạt động đã diễn ra, đã khóa chuyển khoản': {
    en: 'Activity has taken place, transfers are locked',
    zh: '活动已举行，转账已锁定',
  },
  'Những nơi IGNISIA PTNK đã đến': {
    en: 'Where IGNISIA PTNK has been',
    zh: 'IGNISIA PTNK 去过的地方',
  },
  'Bản đồ Google Maps các điểm thiện nguyện của IGNISIA PTNK': {
    en: 'Google Maps of IGNISIA PTNK charity locations',
    zh: 'IGNISIA PTNK 公益地点的 Google 地图',
  },
  'VD: Điểm tiếp nhận hiện vật, Trường PTNK Cơ sở 1': {
    en: 'e.g. In-kind donation point, PTNK Campus 1',
    zh: '例如：实物捐赠接收点，PTNK 第一校区',
  },
  'Vĩ độ (Lat, tùy chọn)': {
    en: 'Latitude (Lat, optional)',
    zh: '纬度（Lat，可选）',
  },
  'Kinh độ (Lng, tùy chọn)': {
    en: 'Longitude (Lng, optional)',
    zh: '经度（Lng，可选）',
  },
  'Lưu ý nhanh cho Ban': {
    en: 'Quick notes for the',
    zh: '给以下部门的提示：',
  },
  'Chủ nhiệm IGNISIA PTNK Gen 4.0, điều hành chung các chiến dịch thiện nguyện.': {
    en: 'President of IGNISIA PTNK Gen 4.0, overseeing all charity campaigns.',
    zh: 'IGNISIA PTNK Gen 4.0 社长，统筹所有公益项目。',
  },
  'Head Web Developer và thành viên Ban Logs, xây dựng website thiện nguyện IGNISIA PTNK.': {
    en: 'Head Web Developer and Logs member, building the IGNISIA PTNK charity website.',
    zh: 'Web Developer 部长兼 Logs 成员，负责搭建 IGNISIA PTNK 公益网站。',
  },
  'Chiến dịch và lịch hoạt động': {
    en: 'Campaigns and activity schedule',
    zh: '项目与活动日程',
  },
  'Bảng tin và hoạt động': {
    en: 'News feed and activities',
    zh: '动态与活动',
  },
  'Tổ chức và nhân sự': {
    en: 'Organization and members',
    zh: '组织与成员',
  },
  'Không gian nội bộ': {
    en: 'Internal workspace',
    zh: '内部工作区',
  },
  'Mọi khoản thu, chi và chứng từ giải ngân, cập nhật từ Google Sheets mỗi 15 phút': {
    en: 'Every income, expense and disbursement receipt, updated from Google Sheets every 15 minutes',
    zh: '每一笔收入、支出和拨款凭证，每 15 分钟从 Google Sheets 更新',
  },
  'Ảnh, bài viết fanpage và video từ các chuyến đi thiện nguyện của IGNISIA PTNK': {
    en: 'Photos, fanpage posts and videos from IGNISIA PTNK charity trips',
    zh: 'IGNISIA PTNK 公益行程的照片、粉丝页帖子和视频',
  },
  'Vị trí các chiến dịch, mái ấm và điểm tiếp nhận quyên góp của IGNISIA PTNK trên Google Maps': {
    en: 'Locations of IGNISIA PTNK campaigns, shelters and donation points on Google Maps',
    zh: 'IGNISIA PTNK 的项目、收容所和捐赠接收点在 Google 地图上的位置',
  },
  'IGNISIA PTNK | Thiện nguyện và sao kê thu chi công khai': {
    en: 'IGNISIA PTNK | Charity work with a public income and expense statement',
    zh: 'IGNISIA PTNK | 公益活动与公开收支明细',
  },
  'Chiến dịch gây quỹ | IGNISIA PTNK': {
    en: 'Fundraising campaigns | IGNISIA PTNK',
    zh: '筹款项目 | IGNISIA PTNK',
  },
  'Thời khóa biểu và lịch hoạt động | IGNISIA PTNK': {
    en: 'Schedule and club activities | IGNISIA PTNK',
    zh: '课表与社团活动日程 | IGNISIA PTNK',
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
    en: 'Organization and members | IGNISIA PTNK',
    zh: '组织与成员 | IGNISIA PTNK',
  },
  'Không gian nội bộ | IGNISIA PTNK': {
    en: 'Internal workspace | IGNISIA PTNK',
    zh: '内部工作区 | IGNISIA PTNK',
  },
  'Hủy': {
    en: 'Cancel',
    zh: '取消',
  },
  'Đóng': {
    en: 'Close',
    zh: '关闭',
  },
  'Tất cả': {
    en: 'All',
    zh: '全部',
  },
  'Hoạt động': {
    en: 'Activities',
    zh: '活动',
  },
  'Mới': {
    en: 'New',
    zh: '新',
  },
  'Hiển thị': {
    en: 'Showing',
    zh: '显示',
  },
  'Ban Điều Hành & Thành viên': {
    en: 'Executive Board and Members',
    zh: '理事会与成员',
  },
  'hồ sơ nhân sự': {
    en: 'member profiles',
    zh: '份成员档案',
  },
  'Không tìm thấy thành viên phù hợp với từ khóa "': {
    en: 'No members match the keyword "',
    zh: '没有找到符合关键词 "',
  },
  'Xóa bộ lọc': {
    en: 'Clear filters',
    zh: '清除筛选',
  },
  'Thắp sáng ngọn lửa sẻ chia': {
    en: 'Light the flame of sharing',
    zh: '点亮分享的火焰',
  },
  'Trường Phổ thông Năng khiếu • ĐHQG-HCM': {
    en: 'High School for the Gifted • VNU-HCM',
    zh: '天才高中 • 胡志明市国家大学',
  },
  'Đăng nhập tài khoản Ban Điều Hành / Thành viên CLB để tiếp tục': {
    en: 'Sign in with your Executive Board or club member account to continue',
    zh: '请使用理事会或社团成员账号登录后继续',
  },
  'hoặc': {
    en: 'or',
    zh: '或',
  },
  'Bạn chưa có tài khoản?': {
    en: 'Don’t have an account yet?',
    zh: '还没有账号？',
  },
  'Bằng việc tiếp tục, bạn đã đồng ý với': {
    en: 'By continuing, you agree to the',
    zh: '继续即表示您同意',
  },
  'của': {
    en: 'for',
    zh: '适用于',
  },
  'Lớp / Đơn vị (hoặc Ban nếu là thành viên CLB)': {
    en: 'Class / Unit (or department, if you are a club member)',
    zh: '班级 / 单位（社团成员请填所在部门）',
  },
  'Xác nhận mật khẩu *': {
    en: 'Confirm password *',
    zh: '确认密码 *',
  },
  'Đã có tài khoản?': {
    en: 'Already have an account?',
    zh: '已有账号？',
  },
  'Nhập địa chỉ email đã đăng ký tài khoản, hệ thống sẽ gửi liên kết đặt lại mật khẩu mới.': {
    en: 'Enter the email address you registered with and we will send you a link to reset your password.',
    zh: '请输入注册账号时使用的邮箱，我们会发送重设密码的链接。',
  },
  '← Quay lại Đăng nhập': {
    en: '← Back to sign in',
    zh: '← 返回登录',
  },
  'Mã CK:': {
    en: 'Transfer code:',
    zh: '转账代码：',
  },
  'Hồ sơ Tổng kết & Nghiệm thu đã công bố': {
    en: 'Final report and completion dossier published',
    zh: '总结报告与验收档案已公布',
  },
  'Xem hình ảnh bàn giao thực địa, số liệu tác động và Thư cảm ơn từ': {
    en: 'See the on-site handover photos, impact figures and the thank-you letter from',
    zh: '查看现场交接照片、成效数据和感谢信，来源：',
  },
  'Xem hồ sơ nghiệm thu': {
    en: 'View completion dossier',
    zh: '查看验收档案',
  },
  'Câu chuyện': {
    en: 'Story',
    zh: '故事',
  },
  'Danh sách ủng hộ (': {
    en: 'Supporters (',
    zh: '捐赠名单 (',
  },
  'Hoạt động được khởi xướng bởi': {
    en: 'This activity was started by',
    zh: '本活动由',
  },
  'Các mốc hoạt động thực địa và cập nhật triển khai sẽ được Ban Điều Hành cập nhật liên tục tại đây.': {
    en: 'Field milestones and progress updates will be posted here by the Executive Board.',
    zh: '实地活动节点与进展将由理事会在此持续更新。',
  },
  'Ủng hộ ngay': {
    en: 'Donate now',
    zh: '立即捐赠',
  },
  'Hồ sơ nghiệm thu đang được hoàn thiện': {
    en: 'The completion dossier is being prepared',
    zh: '验收档案正在整理中',
  },
  'Ban Điều Hành & Ban Đối Ngoại': {
    en: 'The Executive Board and External Relations team of',
    zh: '',
  },
  'đang tổng hợp hình ảnh bàn giao thực địa, chứng từ giải ngân và Thư cảm ơn từ đơn vị tiếp nhận.': {
    en: 'are gathering the on-site handover photos, disbursement receipts and the thank-you letter from the recipient.',
    zh: '理事会与外联部正在整理现场交接照片、拨款凭证和接收单位的感谢信。',
  },
  'Ngày nghiệm thu:': {
    en: 'Completion date:',
    zh: '验收日期：',
  },
  'Hình ảnh trao quà & Nghiệm thu thực địa (': {
    en: 'Gift handover and on-site completion photos (',
    zh: '赠礼与实地验收照片 (',
  },
  'Biên bản bàn giao & Chứng từ tổng hợp': {
    en: 'Handover report and combined receipts',
    zh: '交接报告与凭证汇总',
  },
  'Tài liệu đối soát chi tiết lưu trữ công khai bởi Ban Điều Hành.': {
    en: 'Detailed reconciliation documents stored publicly by the Executive Board.',
    zh: '详细的对账资料由理事会公开存档。',
  },
  'Đã đạt được': {
    en: 'Raised so far',
    zh: '已筹得',
  },
  'Số tiền đã kê khai có chứng từ (': {
    en: 'Declared amount with receipts (',
    zh: '已申报且有凭证的金额 (',
  },
  'Số tiền đã kê khai chưa chứng từ (': {
    en: 'Declared amount without receipts (',
    zh: '已申报但无凭证的金额 (',
  },
  'Chiến dịch hiện chưa ghi nhận chi tiết cơ cấu khoản chi': {
    en: 'No expense breakdown has been recorded for this campaign yet',
    zh: '该项目暂未记录支出明细',
  },
  'TP. Hồ Chí Minh': {
    en: 'Ho Chi Minh City',
    zh: '胡志明市',
  },
  '2. Câu chuyện & Khối chi tiết': {
    en: '2. Story and detail blocks',
    zh: '2. 故事与详情板块',
  },
  '3. Hoạt động & Cơ cấu chi (': {
    en: '3. Activities and expense breakdown (',
    zh: '3. 活动与支出构成 (',
  },
  '4. Nghiệm thu & Thư cảm ơn': {
    en: '4. Completion and thank-you letter',
    zh: '4. 验收与感谢信',
  },
  'Hiển thị ở thẻ *': {
    en: 'Shown on the card *',
    zh: '卡片上显示 *',
  },
  'Trạng thái hoạt động *': {
    en: 'Activity status *',
    zh: '活动状态 *',
  },
  'Tên chiến dịch / Workshop / Ấn phẩm *': {
    en: 'Campaign / workshop / publication name *',
    zh: '项目 / 工作坊 / 出版物名称 *',
  },
  'Địa điểm thực hiện': {
    en: 'Location',
    zh: '举办地点',
  },
  'Tổ chức / Đơn vị tiếp nhận quỹ': {
    en: 'Organization / fund recipient',
    zh: '接收善款的组织 / 单位',
  },
  'Link Form đăng ký Workshop / Đặt Merch (nếu có)': {
    en: 'Workshop sign-up / merch order form link (if any)',
    zh: '工作坊报名 / 周边订购表单链接（如有）',
  },
  'Ngày kết thúc': {
    en: 'End date',
    zh: '结束日期',
  },
  'Không bắt buộc. Nếu điền, số ngày còn lại tự tính theo giờ Việt Nam.': {
    en: 'Optional. If filled in, the days left are counted automatically in Vietnam time.',
    zh: '选填。填写后，剩余天数会按越南时间自动计算。',
  },
  'Ảnh bìa chiến dịch (Dán link ảnh hoặc tải lên Cloudinary)': {
    en: 'Campaign cover image (paste an image link or upload to Cloudinary)',
    zh: '项目封面图（粘贴图片链接或上传到 Cloudinary）',
  },
  'Tóm tắt ngắn hiển thị trên thẻ chiến dịch': {
    en: 'Short summary shown on the campaign card',
    zh: '显示在项目卡片上的简短介绍',
  },
  'Tiêu đề câu chuyện (Hiển thị đầu tab Câu chuyện)': {
    en: 'Story title (shown at the top of the Story tab)',
    zh: '故事标题（显示在“故事”标签页顶部）',
  },
  'Nội dung câu chuyện chi tiết (Nhấn Enter để xuống đoạn mới)': {
    en: 'Full story (press Enter for a new paragraph)',
    zh: '完整故事（按 Enter 换段）',
  },
  'Khối #': {
    en: 'Block #',
    zh: '板块 #',
  },
  'Nội dung': {
    en: 'Content',
    zh: '内容',
  },
  'Các mốc hoạt động & Tiến trình': {
    en: 'Activity milestones and progress',
    zh: '活动节点与进展',
  },
  'Hiển thị trong tab "Hoạt động" trên trang chi tiết chiến dịch': {
    en: 'Shown in the "Activities" tab on the campaign detail page',
    zh: '显示在项目详情页的“活动”标签页中',
  },
  'Chưa có mốc hoạt động nào. Bấm "Thêm mốc" để nhập chặng triển khai.': {
    en: 'No milestones yet. Click "Add Milestone" to enter a stage of the rollout.',
    zh: '还没有活动节点。点击“添加里程碑”填写实施阶段。',
  },
  'Tự động vẽ biểu đồ tỷ lệ phân bổ ngân sách ở cột phải trang chi tiết': {
    en: 'The budget allocation chart is drawn automatically in the right column of the detail page',
    zh: '预算分配比例图会自动显示在详情页右侧',
  },
  'Chưa có hạng mục ngân sách nào. VD: Quà tặng hiện vật (12.000.000), Học bổng (8.000.000).': {
    en: 'No budget items yet. e.g. In-kind gifts (12,000,000), Scholarships (8,000,000).',
    zh: '还没有预算项目。例如：实物礼品 (12.000.000)，奖学金 (8.000.000)。',
  },
  'Hồ sơ Nghiệm thu & Minh bạch sau chiến dịch': {
    en: 'Completion and transparency dossier after the campaign',
    zh: '项目结束后的验收与公开档案',
  },
  'Khi nhập thông tin tại đây, thẻ chiến dịch sẽ gắn huy hiệu "Đã nghiệm thu" và hiển thị trang Hồ sơ Nghiệm thu cho nhà tài trợ.': {
    en: 'Once you fill this in, the campaign card gets a "Verified & Handed Over" badge and the Completion Dossier page is shown to donors.',
    zh: '填写后，项目卡片会显示“已验收”徽章，并向捐赠者展示验收档案页面。',
  },
  'Ngày hoàn thành / Trao quà thực tế': {
    en: 'Actual completion / gift handover date',
    zh: '实际完成 / 赠礼日期',
  },
  'Tiêu đề / Lời trích Thư cảm ơn': {
    en: 'Thank-you letter title / quote',
    zh: '感谢信标题 / 摘录',
  },
  'Báo cáo tổng kết kết quả & Lời tri ân': {
    en: 'Results summary and words of thanks',
    zh: '成果总结与致谢',
  },
  'Chỉ số tác động thực tế (Impact Numbers)': {
    en: 'Actual impact figures (Impact Numbers)',
    zh: '实际成效指标（Impact Numbers）',
  },
  'Thư cảm ơn / Giấy xác nhận tiếp nhận từ đơn vị thụ hưởng': {
    en: 'Thank-you letter / receipt confirmation from the beneficiary',
    zh: '受益单位的感谢信 / 接收确认书',
  },
  'Thư viện ảnh nghiệm thu thực địa (': {
    en: 'On-site completion photo gallery (',
    zh: '实地验收照片库 (',
  },
  'Có thể chọn cùng lúc nhiều ảnh trao quà, hóa đơn, khoảnh khắc thực tế để tải lên Cloudinary': {
    en: 'You can select several handover photos, invoices and real moments at once to upload to Cloudinary',
    zh: '可一次选择多张赠礼照片、发票和现场瞬间上传到 Cloudinary',
  },
  'Chưa có ảnh nghiệm thu nào. Bấm "Tải nhiều ảnh nghiệm thu" để thêm hình ảnh trao quà thực tế.': {
    en: 'No completion photos yet. Click "Upload several completion photos" to add real gift handover photos.',
    zh: '还没有验收照片。点击“批量上传验收照片”添加实际赠礼照片。',
  },
  'Thời gian': {
    en: 'Time',
    zh: '时间',
  },
  'Ảnh được lưu trên Cloudinary, tải nhanh hơn và không làm nặng website.': {
    en: 'Images are stored on Cloudinary, so they load faster and keep the site light.',
    zh: '图片保存在 Cloudinary 上，加载更快，也不会拖慢网站。',
  },
  'Hoạt động gây quỹ công khai': {
    en: 'Public fundraising activities',
    zh: '公开筹款活动',
  },
  'Dự án gây quỹ (': {
    en: 'Fundraising projects (',
    zh: '筹款项目 (',
  },
  'Ấn phẩm & Workshop (': {
    en: 'Publications and workshops (',
    zh: '出版物与工作坊 (',
  },
  'Toàn bộ hoạt động chính thức sẽ được Ban Điều Hành & Ban Dev IGNISIA PTNK cập nhật tại đây. Bạn vẫn có thể ủng hộ trực tiếp vào Quỹ chung IGNISIA qua VietQR.': {
    en: 'All official activities will be posted here by the IGNISIA PTNK Executive Board and Dev Team. You can still donate directly to the IGNISIA general fund via VietQR.',
    zh: 'IGNISIA PTNK 理事会与开发组将在此更新所有官方活动。您仍可通过 VietQR 直接向 IGNISIA 总基金捐款。',
  },
  'Đang gây quỹ': {
    en: 'Fundraising',
    zh: '筹款中',
  },
  'lượt ủng hộ •': {
    en: 'donations •',
    zh: '次捐赠 •',
  },
  'Mỗi': {
    en: 'Each',
    zh: '每个',
  },
  'trên bản đồ Google Maps là một địa điểm câu lạc bộ đã triển khai chiến dịch. Bấm trực tiếp vào dấu chỉ đỏ để xem chi tiết chiến dịch và hồ sơ giải ngân.': {
    en: 'on the Google Maps map is a place where the club has run a campaign. Click a red pin to see the campaign details and disbursement records.',
    zh: '在 Google 地图上都代表社团开展过项目的地点。点击红色图钉可查看项目详情和拨款记录。',
  },
  'Bản đồ Việt Nam trên Google Maps (': {
    en: 'Vietnam on Google Maps (',
    zh: '越南 Google 地图 (',
  },
  'dấu chỉ đỏ)': {
    en: 'red pins)',
    zh: '个红色图钉)',
  },
  'QĐ. Hoàng Sa (Việt Nam)': {
    en: 'Hoang Sa Archipelago (Vietnam)',
    zh: '黄沙群岛（越南）',
  },
  'QĐ. Trường Sa (Việt Nam)': {
    en: 'Truong Sa Archipelago (Vietnam)',
    zh: '长沙群岛（越南）',
  },
  'Đã đạt': {
    en: 'Raised',
    zh: '已筹得',
  },
  'Không tìm thấy địa điểm phù hợp': {
    en: 'No matching location found',
    zh: '没有找到合适的地点',
  },
  'Thử đổi bộ lọc hoặc nhập địa chỉ vào thanh tìm kiếm Google Maps phía trên.': {
    en: 'Try changing the filter or enter an address in the Google Maps search bar above.',
    zh: '请尝试更换筛选条件，或在上方的 Google 地图搜索栏输入地址。',
  },
  'Lưu trực tiếp vào cấu hình Bản đồ thiện nguyện trên Supabase': {
    en: 'Saved directly to the Charity Map settings on Supabase',
    zh: '直接保存到 Supabase 上的公益地图配置',
  },
  'Tên địa điểm / Mái ấm / Điểm quyên góp *': {
    en: 'Place / shelter / donation point name *',
    zh: '地点 / 福利院 / 捐赠点名称 *',
  },
  'Từ khóa định vị Google Maps': {
    en: 'Google Maps search keyword',
    zh: 'Google 地图定位关键词',
  },
  'Chưa gắn ban': {
    en: 'Not assigned',
    zh: '未分配',
  },
  'Mở thư mục Drive': {
    en: 'Open Drive folder',
    zh: '打开 Drive 文件夹',
  },
  'Tháng': {
    en: 'Month',
    zh: '月',
  },
  'Hôm nay': {
    en: 'Today',
    zh: '今天',
  },
  'Tất cả ban (': {
    en: 'All departments (',
    zh: '全部部门 (',
  },
  'hoạt động khác': {
    en: 'more events',
    zh: '项其他活动',
  },
  'Cập nhật trực tiếp lên Thời khóa biểu IGNISIA PTNK': {
    en: 'Updates the IGNISIA PTNK schedule directly',
    zh: '直接更新到 IGNISIA PTNK 日程表',
  },
  'Tên hoạt động / Sự kiện *': {
    en: 'Activity / event name *',
    zh: '活动 / 事件名称 *',
  },
  'Ban phụ trách': {
    en: 'Department in charge',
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
  'Cài đặt thông tin chung CLB': {
    en: 'General club settings',
    zh: '社团基本信息设置',
  },
  'Chỉnh sửa trực tiếp nội dung hiển thị và quyền quản trị trên toàn trang web IGNISIA PTNK': {
    en: 'Edit the content shown and the admin permissions across the whole IGNISIA PTNK website',
    zh: '直接编辑 IGNISIA PTNK 全站显示的内容和管理权限',
  },
  'Tên viết tắt CLB': {
    en: 'Club short name',
    zh: '社团简称',
  },
  'Nhiệm kỳ (Gen)': {
    en: 'Term (Gen)',
    zh: '届别 (Gen)',
  },
  'Tên đầy đủ tổ chức': {
    en: 'Full organization name',
    zh: '组织全称',
  },
  'Khẩu hiệu (Slogan)': {
    en: 'Slogan',
    zh: '口号 (Slogan)',
  },
  'Mô tả tổng quan CLB (hiển thị ở Trang chủ & Giới thiệu)': {
    en: 'Club overview (shown on the Home and About pages)',
    zh: '社团简介（显示在首页和“关于”页面）',
  },
  '3 Khung giá trị cốt lõi (Trang Tổ chức & Nhân sự)': {
    en: '3 core value boxes (Organization and Members page)',
    zh: '3 个核心价值栏（“组织与成员”页面）',
  },
  'Ảnh bìa Banner chính thức': {
    en: 'Official banner cover image',
    zh: '官方横幅封面图',
  },
  'Tài khoản công khai trên Trang chủ & Hộp thoại Quyên góp VietQR': {
    en: 'Public account shown on the Home page and the VietQR donation dialog',
    zh: '首页和 VietQR 捐赠窗口中公开显示的账户',
  },
  'Tên chủ tài khoản nhận quỹ': {
    en: 'Fund account holder name',
    zh: '收款账户户名',
  },
  'Ngân hàng / Ví điện tử': {
    en: 'Bank / e-wallet',
    zh: '银行 / 电子钱包',
  },
  'Cú pháp chuyển khoản mặc định': {
    en: 'Default transfer note',
    zh: '默认转账备注',
  },
  'Đường dẫn Fanpage Facebook chính thức': {
    en: 'Official Facebook fanpage link',
    zh: '官方 Facebook 粉丝页链接',
  },
  'Đường dẫn kênh TikTok chính thức': {
    en: 'Official TikTok channel link',
    zh: '官方 TikTok 频道链接',
  },
  'Bàn giao & Phân quyền Ban Điều Hành (Gen 4.0 → Gen 5.0+)': {
    en: 'Handover and permissions for the Executive Board (Gen 4.0 → Gen 5.0+)',
    zh: '理事会交接与权限分配（Gen 4.0 → Gen 5.0+）',
  },
  'Các tài khoản đăng nhập bằng email thuộc danh sách dưới đây sẽ có quyền thêm/sửa/xóa Chiến dịch, Thời khóa biểu CLB, Nhân sự, Cài đặt chung và Ghim bài MXH.': {
    en: 'Accounts that sign in with an email in the list below can add, edit and delete campaigns, the club schedule, members, general settings and pinned social posts.',
    zh: '使用下方名单中的邮箱登录的账号，可以添加、编辑和删除项目、社团日程、成员、基本设置和置顶的社交媒体帖子。',
  },
  'Thêm email quản trị viên mới': {
    en: 'Add a new admin email',
    zh: '添加新的管理员邮箱',
  },
  'Danh sách Email Admin lưu trên web (': {
    en: 'Admin emails saved on the website (',
    zh: '网站上保存的管理员邮箱列表 (',
  },
  'Chưa có email nào được thêm trực tiếp trên web.': {
    en: 'No emails have been added on the website yet.',
    zh: '网站上还没有直接添加的邮箱。',
  },
  'Quyên góp minh bạch qua VietQR': {
    en: 'Transparent donations via VietQR',
    zh: '通过 VietQR 公开透明地捐赠',
  },
  'Hoạt động “': {
    en: 'The activity “',
    zh: '活动“',
  },
  '” đã diễn ra & đóng nhận quỹ riêng.': {
    en: '” has taken place and no longer takes its own donations.',
    zh: '”已举行，不再单独接收善款。',
  },
  'Hệ thống đã tự động chuyển sang mã cú pháp': {
    en: 'The system has automatically switched to the transfer code for the',
    zh: '系统已自动切换为转账代码：',
  },
  'Quỹ chung': {
    en: 'General Fund',
    zh: '总基金',
  },
  'để đảm bảo đóng góp của bạn được phân bổ cho các dự án kế tiếp.': {
    en: 'so that your donation goes to upcoming projects.',
    zh: '，以便您的捐款用于后续的项目。',
  },
  'Quét bằng App Ngân hàng hoặc MoMo': {
    en: 'Scan with your banking app or MoMo',
    zh: '用银行 App 或 MoMo 扫码',
  },
  'Sao kê cập nhật mỗi 15 phút': {
    en: 'Statement updated every 15 minutes',
    zh: '收支明细每 15 分钟更新',
  },
  'Mức đóng góp tham khảo': {
    en: 'Suggested amounts',
    zh: '参考捐款金额',
  },
  'đ': {
    en: 'VND',
    zh: '越南盾',
  },
  'Tên / Lớp của bạn (tùy chọn)': {
    en: 'Your name / class (optional)',
    zh: '您的姓名 / 班级（选填）',
  },
  'Nội dung chuyển khoản:': {
    en: 'Transfer note:',
    zh: '转账备注：',
  },
  'Nhật ký hoạt động': {
    en: 'Activity log',
    zh: '活动日志',
  },
  'Theo dõi những hình ảnh thực tế, thông báo tuyển thành viên và các đợt trao quà thiện nguyện mới nhất được cập nhật liên tục trên Fanpage chính thức của câu lạc bộ.': {
    en: 'See real photos, recruitment notices and the latest charity handovers, updated regularly on the club’s official fanpage.',
    zh: '在社团官方粉丝页上查看最新的现场照片、招新通知和公益赠礼动态，内容会定期更新。',
  },
  'Bạn có thể cuộn trực tiếp bên trong khung bên cạnh để đọc bài đăng, hoặc bấm nút bên dưới để mở trang Facebook đầy đủ nếu trình duyệt đang bật chặn quảng cáo.': {
    en: 'You can scroll inside the frame next to this to read posts, or click the button below to open the full Facebook page if your browser has an ad blocker on.',
    zh: '您可以直接在旁边的窗口内滚动阅读帖子；如果浏览器开启了广告拦截，请点击下方按钮打开完整的 Facebook 页面。',
  },
  'Quy định, Minh bạch & Quyền dữ liệu cá nhân': {
    en: 'Rules, transparency and personal data rights',
    zh: '规定、公开透明与个人数据权利',
  },
  'Cổng thông tin': {
    en: 'The',
    zh: '',
  },
  'chỉ thu thập thông tin cơ bản khi bạn chủ động đăng nhập bằng Google/Email (họ tên, địa chỉ email, ảnh đại diện công khai) để xác thực thành viên câu lạc bộ và phân quyền quản trị nội bộ.': {
    en: 'portal only collects basic information when you choose to sign in with Google or email (full name, email address, public profile picture), to verify club members and manage internal permissions.',
    zh: '门户网站仅在您主动使用 Google 或邮箱登录时收集基本信息（姓名、邮箱地址、公开头像），用于验证社团成员身份和分配内部管理权限。',
  },
  '2. Dữ liệu sao kê giao dịch cộng đồng': {
    en: '2. Community transaction statement data',
    zh: '2. 社区交易明细数据',
  },
  'Dữ liệu được lưu trữ có phân quyền bảo mật trên hạ tầng Supabase và kết nối mã hóa HTTPS. Phiên đăng nhập cá nhân tự động xóa khỏi bộ nhớ tạm khi bạn đăng xuất.': {
    en: 'Data is stored on Supabase with access controls and an encrypted HTTPS connection. Your personal sign-in session is cleared from temporary storage when you sign out.',
    zh: '数据存放在 Supabase 上并设有访问权限控制，连接使用 HTTPS 加密。您退出登录时，个人登录会话会从临时存储中清除。',
  },
  ') được ghi nhận trên bảng sao kê công khai và sử dụng đúng mục đích thiện nguyện của từng chiến dịch.': {
    en: ') is recorded on the public statement and used only for the charity purpose of its campaign.',
    zh: ')会记录在公开的收支明细中，并只用于各项目的公益用途。',
  },
  'Nhà hảo tâm vui lòng ghi đúng mã chiến dịch (VD:': {
    en: 'Donors, please write the correct campaign code (e.g.',
    zh: '捐赠者请填写正确的项目代码（例如：',
  },
  '). Trường hợp chuyển khoản không ghi mã chiến dịch, khoản đóng góp sẽ được phân bổ vào Quỹ chung IGNISIA để hỗ trợ các dự án cộng đồng đang triển khai. Nếu chuyển nhầm số tiền, vui lòng liên hệ Fanpage trong vòng 48 giờ kèm biên lai giao dịch để được đối soát hoàn trả.': {
    en: '). If a transfer has no campaign code, the donation goes to the IGNISIA general fund to support ongoing community projects. If you sent the wrong amount, contact the fanpage within 48 hours with the transaction receipt so we can check and refund it.',
    zh: '）。如果转账时没有填写项目代码，这笔捐款将计入 IGNISIA 总基金，用于支持正在进行的社区项目。如果转错了金额，请在 48 小时内带上转账凭证联系粉丝页，我们核对后会退还。',
  },
  'Sau khi kết thúc mỗi dự án, Ban Điều Hành công bố đầy đủ hóa đơn giải ngân, hình ảnh trao tặng và thư cảm ơn tại thẻ chiến dịch tương ứng.': {
    en: 'After each project ends, the Executive Board publishes the disbursement invoices, handover photos and thank-you letters on the matching campaign card.',
    zh: '每个项目结束后，理事会会在相应的项目卡片上公布完整的拨款发票、赠礼照片和感谢信。',
  },
  'Nếu bạn muốn đóng góp ẩn danh hoặc ẩn họ tên hiển thị trên lịch sử giao dịch công khai, vui lòng nhắn tin trực tiếp tới Fanpage chính thức của': {
    en: 'If you want to donate anonymously or hide your name in the public transaction history, message the official fanpage of',
    zh: '如果您想匿名捐款，或在公开交易记录中隐藏姓名，请私信',
  },
  'kèm mã giao dịch và thời gian chuyển khoản. Ban Điều Hành sẽ cập nhật sang trạng thái': {
    en: 'with your transaction code and transfer time. The Executive Board will switch the status to',
    zh: '的官方粉丝页，并附上交易编号和转账时间。理事会会把状态更新为',
  },
  'trong vòng 24 giờ.': {
    en: 'within 24 hours.',
    zh: '，24 小时内完成。',
  },
  'Thành viên hoặc người dùng đã đăng ký tài khoản bằng Google/Email có quyền yêu cầu xóa vĩnh viễn hồ sơ đăng nhập khỏi hệ thống bất cứ lúc nào bằng cách gửi yêu cầu qua Fanpage Facebook chính thức của CLB. Toàn bộ dữ liệu định danh sẽ được gỡ bỏ trong vòng 48 giờ làm việc.': {
    en: 'Members and users who signed up with Google or email can ask for their sign-in profile to be permanently deleted at any time by sending a request through the club’s official Facebook fanpage. All identifying data will be removed within 48 working hours.',
    zh: '使用 Google 或邮箱注册的成员和用户，可随时通过社团官方 Facebook 粉丝页提交请求，永久删除自己的登录档案。所有可识别身份的数据将在 48 个工作小时内删除。',
  },
  '+ Tạo chiến dịch': {
    en: '+ Create campaign',
    zh: '+ 创建项目',
  },
  'Drive tổng, bảng tin & công việc ban': {
    en: 'Main Drive, news feed and department tasks',
    zh: '总 Drive、动态与各部门任务',
  },
  'Nội bộ': {
    en: 'Internal',
    zh: '内部',
  },
  'Chiến dịch': {
    en: 'Campaigns',
    zh: '项目',
  },
  'Lịch': {
    en: 'Schedule',
    zh: '日程',
  },
  'Quyên góp qua VietQR': {
    en: 'Donate via VietQR',
    zh: '通过 VietQR 捐赠',
  },
  'Tổ chức gây quỹ': {
    en: 'Organize a fundraiser',
    zh: '组织筹款',
  },
  'Khám phá': {
    en: 'Explore',
    zh: '探索',
  },
  'Bản đồ điểm thiện nguyện': {
    en: 'Charity location map',
    zh: '公益地点地图',
  },
  'Sự kiện thiện nguyện': {
    en: 'Charity events',
    zh: '公益活动',
  },
  'Bảng tin Facebook': {
    en: 'Facebook feed',
    zh: 'Facebook 动态',
  },
  'Giới thiệu': {
    en: 'About',
    zh: '关于',
  },
  'Về IGNISIA PTNK (': {
    en: 'About IGNISIA PTNK (',
    zh: '关于 IGNISIA PTNK (',
  },
  'Hỏi đáp cùng Bé Lửa AI': {
    en: 'Ask Little Flame AI',
    zh: '向 AI 小火苗提问',
  },
  'Quy tắc minh bạch quỹ': {
    en: 'Fund transparency rules',
    zh: '基金公开透明规则',
  },
  'Cơ cấu & Nhân sự CLB': {
    en: 'Club structure and members',
    zh: '社团架构与成员',
  },
  'Pháp lý & Quyền dữ liệu': {
    en: 'Legal and data rights',
    zh: '法律与数据权利',
  },
  'Đăng xuất': {
    en: 'Sign out',
    zh: '退出登录',
  },
  'Bảng tin Mạng xã hội': {
    en: 'Social media feed',
    zh: '社交媒体动态',
  },
  'Tổng hợp': {
    en: 'Includes',
    zh: '共收录',
  },
  'bài viết & hình ảnh Facebook,': {
    en: 'Facebook posts and photos,',
    zh: '条 Facebook 帖子和图片，',
  },
  'video Facebook và': {
    en: 'Facebook videos and',
    zh: '个 Facebook 视频和',
  },
  'thước phim TikTok': {
    en: 'TikTok clips',
    zh: '个 TikTok 短片',
  },
  'Bài viết & Ảnh FB (': {
    en: 'Posts and photos on FB (',
    zh: 'FB 帖子与图片 (',
  },
  'Kênh TikTok (': {
    en: 'TikTok channel (',
    zh: 'TikTok 频道 (',
  },
  'Dòng thời gian trực tiếp Fanpage': {
    en: 'Live Fanpage timeline',
    zh: '粉丝页实时时间线',
  },
  'Kênh chính thức:': {
    en: 'Official channel:',
    zh: '官方频道：',
  },
  'Mở video trên TikTok ↗': {
    en: 'Open video on TikTok ↗',
    zh: '在 TikTok 打开视频 ↗',
  },
  'Ghim bài viết / video mới lên web': {
    en: 'Pin a new post / video to the website',
    zh: '把新帖子 / 视频置顶到网站',
  },
  'Đường dẫn bài viết / video *': {
    en: 'Post / video link *',
    zh: '帖子 / 视频链接 *',
  },
  'Ghim lên trang': {
    en: 'Pin to page',
    zh: '置顶到页面',
  },
  'Trợ lý AI của IGNISIA': {
    en: 'IGNISIA AI assistant',
    zh: 'IGNISIA AI 助手',
  },
  'Bé Lửa đang gõ... 🔥': {
    en: 'Little Flame is typing... 🔥',
    zh: '小火苗正在输入… 🔥',
  },
  'Ban Điều Hành / Head': {
    en: 'Executive Board / Head',
    zh: '理事会 / 部长',
  },
  'Điều phối Công việc & Hoạt động Các Ban': {
    en: 'Coordinating department tasks and activities',
    zh: '统筹各部门的工作与活动',
  },
  'Khu vực làm việc nội bộ dành riêng cho thành viên': {
    en: 'Internal workspace for members of',
    zh: '仅供',
  },
  '). Người bên ngoài không thể truy cập trang này.': {
    en: '). Outsiders cannot access this page.',
    zh: ')成员使用的内部工作区。外部人员无法访问此页面。',
  },
  'Cấp quyền thành viên (': {
    en: 'Member access (',
    zh: '成员权限 (',
  },
  'cùng với': {
    en: 'with',
    zh: '与',
  },
  'tại': {
    en: 'at',
    zh: '在',
  },
  'Toàn CLB': {
    en: 'Whole club',
    zh: '全社团',
  },
  'Cột mốc:': {
    en: 'Milestone:',
    zh: '里程碑：',
  },
  'Cột mốc': {
    en: 'Milestone',
    zh: '里程碑',
  },
  'lượt thả tim': {
    en: 'hearts',
    zh: '个爱心',
  },
  'Chưa có đầu việc nào trong mục này': {
    en: 'No tasks in this section yet',
    zh: '这个栏目里还没有任务',
  },
  'Bấm "Giao công việc mới" ở góc trên để tạo task cho các ban.': {
    en: 'Click "Assign New Task" in the top corner to create a task for the departments.',
    zh: '点击右上角的“分配新任务”，为各部门创建任务。',
  },
  'Làm việc tại chỗ': {
    en: 'Work in this page',
    zh: '在页面内编辑',
  },
  'Bởi:': {
    en: 'By:',
    zh: '提交人：',
  },
  'Nộp link sản phẩm hoàn thiện': {
    en: 'Submit the finished work link',
    zh: '提交成品链接',
  },
  'Đang mở trực tiếp tài liệu nội bộ • Nếu chưa đăng nhập Google trên khung này, hãy bấm "Mở tab mới".': {
    en: 'Opening the internal document directly • If you are not signed in to Google in this frame, click "Open in New Tab".',
    zh: '正在直接打开内部文档 • 如果此窗口中尚未登录 Google，请点击“在新标签页打开”。',
  },
  'Đính kèm hình ảnh (Lưu trực tiếp Cloudinary)': {
    en: 'Attach images (saved directly to Cloudinary)',
    zh: '附加图片（直接保存到 Cloudinary）',
  },
  'Đăng': {
    en: 'Post',
    zh: '发布',
  },
  'Dùng thanh công cụ dấu': {
    en: 'Use the',
    zh: '使用右侧的',
  },
  'bên phải để thêm checklist, ảnh mẫu hoặc link Google Sheet/Docs.': {
    en: 'toolbar on the right to add a checklist, sample images or Google Sheet/Docs links.',
    zh: '工具栏添加清单、示例图片或 Google Sheet/Docs 链接。',
  },
  'Người thực hiện (Chọn nhanh hoặc nhập tên)': {
    en: 'Assignee (pick quickly or type a name)',
    zh: '负责人（快速选择或输入姓名）',
  },
  'Email thành viên nhận việc (nếu có)': {
    en: 'Assignee email (if any)',
    zh: '接收任务的成员邮箱（如有）',
  },
  'Link làm việc chính (Google Sheets / Google Docs / Canva / Drive)': {
    en: 'Main working link (Google Sheets / Google Docs / Canva / Drive)',
    zh: '主要工作链接（Google Sheets / Google Docs / Canva / Drive）',
  },
  'Link sản phẩm đã nộp (nếu có)': {
    en: 'Submitted work link (if any)',
    zh: '已提交的成品链接（如有）',
  },
  'Ghi chú bài nộp': {
    en: 'Submission note',
    zh: '提交备注',
  },
  'Mô tả yêu cầu chung': {
    en: 'General requirements',
    zh: '总体要求说明',
  },
  'Mục #': {
    en: 'Item #',
    zh: '条目 #',
  },
  'Lưu công việc': {
    en: 'Save task',
    zh: '保存任务',
  },
  'Quản lý quyền truy cập Nội bộ CLB': {
    en: 'Manage internal workspace access',
    zh: '管理社团内部空间的访问权限',
  },
  'Thêm email (Gmail) của thành viên từng ban. Khi đăng nhập đúng email này, thành viên sẽ mở khóa không gian Nội bộ CLB; chọn vai trò': {
    en: 'Add the email (Gmail) of each department member. When they sign in with that email, they unlock the club’s internal workspace; choose the role',
    zh: '添加各部门成员的邮箱（Gmail）。成员用该邮箱登录后即可进入社团内部空间；如需授予布置任务的权限，请选择',
  },
  'nếu muốn cấp quyền giao việc.': {
    en: 'if you want them to be able to assign tasks.',
    zh: '角色。',
  },
  'Chưa có email thành viên nào được thêm thủ công.': {
    en: 'No member emails have been added manually yet.',
    zh: '还没有手动添加的成员邮箱。',
  },
  'Thành viên': {
    en: 'Member',
    zh: '成员',
  },
  'Chế độ Ban Điều Hành • Nếu để trống ảnh, hệ thống tự dùng Logo IGNISIA': {
    en: 'Executive Board mode • If you leave the photo empty, the IGNISIA logo is used automatically',
    zh: '理事会模式 • 如果不填头像，系统会自动使用 IGNISIA 标志',
  },
  'Công khai hồ sơ trên trang Tổ chức': {
    en: 'Show profile on the Organization page',
    zh: '在“组织”页面公开该档案',
  },
  'Bảo vệ quyền riêng tư học sinh dưới 18 tuổi: khi tắt, ảnh đại diện và tiểu sử chỉ hiển thị trong nội bộ CLB. Mã số học sinh luôn được ẩn với khách ngoài.': {
    en: 'Protecting the privacy of students under 18: when turned off, the profile photo and bio are only visible inside the club. Student IDs are always hidden from outside visitors.',
    zh: '保护 18 岁以下学生的隐私：关闭后，头像和简介仅在社团内部可见。学号对外部访客始终隐藏。',
  },
  'Ảnh đại diện (Dán link ảnh hoặc tải ảnh từ máy)': {
    en: 'Profile photo (paste an image link or upload from your device)',
    zh: '头像（粘贴图片链接或从设备上传）',
  },
  'Mã số học sinh (chỉ hiện nội bộ)': {
    en: 'Student ID (internal only)',
    zh: '学号（仅内部可见）',
  },
  'Chức vụ (tự phân màu thẻ)': {
    en: 'Position (sets the card color automatically)',
    zh: '职务（自动决定卡片颜色）',
  },
  'Mô tả bản thân / Vai trò trong CLB': {
    en: 'About you / Role in the club',
    zh: '自我介绍 / 在社团中的角色',
  },
  'Công khai': {
    en: 'Public',
    zh: '公开',
  },
  'Phân ban của bạn: Chưa gắn ban': {
    en: 'Your department: Not assigned',
    zh: '您的部门：未分配',
  },
  'Tạo chiến dịch': {
    en: 'Create campaign',
    zh: '创建项目',
  },
  'Xem thêm bài viết & ảnh Facebook (còn': {
    en: 'See more Facebook posts and photos (',
    zh: '查看更多 Facebook 帖子和图片（还剩',
  },
  'Xem thêm video Facebook (còn': {
    en: 'See more Facebook videos (',
    zh: '查看更多 Facebook 视频（还剩',
  },
  'Xem thêm video TikTok (còn': {
    en: 'See more TikTok videos (',
    zh: '查看更多 TikTok 视频（还剩',
  },
  'bài)': {
    en: 'left)',
    zh: '篇）',
  },
  'Chào bạn! Mình là Bé Lửa của IGNISIA PTNK 🔥 Bạn muốn hỏi về cách quyên góp qua VietQR, sao kê thu chi hay hoạt động của câu lạc bộ?': {
    en: 'Hi there! I’m Little Flame from IGNISIA PTNK 🔥 Want to ask about donating through VietQR, the income and expense statement, or what the club is up to?',
    zh: '你好！我是 IGNISIA PTNK 的小火苗 🔥 想了解如何通过 VietQR 捐款、收支明细，还是社团的活动呢？',
  },
  'Cách quyên góp qua VietQR?': {
    en: 'How do I donate via VietQR?',
    zh: '如何通过 VietQR 捐款？',
  },
  'Xem sao kê ở đâu?': {
    en: 'Where can I see the statement?',
    zh: '在哪里查看收支明细？',
  },
  'Bạn': {
    en: 'You',
    zh: '你',
  },
  'Lưu trữ (Drive tổng)': {
    en: 'Archive (main Drive)',
    zh: '存档（总 Drive）',
  },
  'Xem thêm công việc (': {
    en: 'See more tasks (',
    zh: '查看更多任务（还有',
  },
  'Xem trước ảnh mẫu': {
    en: 'Preview sample image',
    zh: '预览示例图片',
  },
  'việc nữa)': {
    en: 'more)',
    zh: '项）',
  },
  '🔒 Riêng Ban': {
    en: '🔒 Department only',
    zh: '🔒 仅限本部门',
  },
  'Loại': {
    en: 'Type',
    zh: '类型',
  },
  'Mã GD': {
    en: 'Transaction ID',
    zh: '交易编号',
  },
  'Người gửi / Đơn vị': {
    en: 'Sender / Organization',
    zh: '付款人 / 单位',
  },
  'Thu vào': {
    en: 'Income',
    zh: '收入',
  },
  'Xem thêm (': {
    en: 'See more (',
    zh: '查看更多（还有',
  },
  'lượt ủng hộ nữa)': {
    en: 'more donations)',
    zh: '次捐赠）',
  },
  'Ảnh': {
    en: 'Photo',
    zh: '图片',
  },
  '• Dùng phím ← / → để chuyển ảnh': {
    en: '• Use the ← / → keys to switch photos',
    zh: '• 使用 ← / → 键切换照片',
  },
  'Đăng ký chưa được cấu hình trên trang này. Vui lòng liên hệ Ban Điều Hành.': {
    en: 'Sign-up is not set up on this site yet. Please contact the Executive Board.',
    zh: '此网站尚未启用注册功能，请联系理事会。',
  },
  'Đăng nhập chưa được cấu hình trên trang này. Vui lòng liên hệ Ban Điều Hành.': {
    en: 'Sign-in is not set up on this site yet. Please contact the Executive Board.',
    zh: '此网站尚未启用登录功能，请联系理事会。',
  },
  'Email Admin cố định từ biến môi trường (.env):': {
    en: 'Fixed admin emails from environment variables (.env):',
    zh: '来自环境变量 (.env) 的固定管理员邮箱：',
  },
  'Mạng xã hội': {
    en: 'Social media',
    zh: '社交媒体',
  },
  '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh': {
    en: '153 Nguyen Chi Thanh Street, Ward 9, District 5, Ho Chi Minh City',
    zh: '胡志明市第五郡第九坊阮志清街 153 号',
  },
  'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM': {
    en: 'VNU-HCM High School for the Gifted, 153 Nguyen Chi Thanh Street, District 5, HCMC',
    zh: '胡志明市国家大学附属天才高中，第五郡阮志清街 153 号，胡志明市',
  },
  'Ấn phẩm': {
    en: 'Publications',
    zh: '出版物',
  },
  'Khác': {
    en: 'Other',
    zh: '其他',
  },
  'Nội dung giao dịch': {
    en: 'Transaction note',
    zh: '交易备注',
  },
  'mục nữa)': {
    en: 'more items)',
    zh: '个项目）',
  },
  'Mọi đầu việc của các ban (Executive, Web Developer, HR-ER, Content, Logs, Design, Photography, PR) được cập nhật tập trung tại đây. Thành viên chủ động cập nhật tiến độ công việc trước deadline nhé!': {
    en: 'All department tasks (Executive, Web Developer, HR-ER, Content, Logs, Design, Photography, PR) are tracked here in one place. Members, please update your progress before the deadline!',
    zh: '各部门（Executive、Web Developer、HR-ER、Content、Logs、Design、Photography、PR）的所有任务都集中在这里更新。请各位成员在截止日期前主动更新进度！',
  },
  'Đảm bảo mọi giao dịch thử nghiệm hiển thị chính xác mã cú pháp và link hóa đơn trên mục Sao kê.': {
    en: 'Make sure every test transaction shows the correct transfer code and invoice link in the Statement section.',
    zh: '确保所有测试交易在“收支明细”栏目中正确显示转账代码和发票链接。',
  },
  'Khu đô thị Đại học Quốc gia TP.HCM, Phường Linh Trung, TP. Thủ Đức': {
    en: 'VNU-HCM Urban Area, Linh Trung Ward, Thu Duc City',
    zh: '胡志明市国家大学城区，凌中坊，守德市',
  },
  'Trường Phổ thông Năng khiếu Cơ sở 2, Khu đô thị ĐHQG-HCM, Thủ Đức, TP. Hồ Chí Minh': {
    en: 'High School for the Gifted, Campus 2, VNU-HCM Urban Area, Thu Duc, Ho Chi Minh City',
    zh: '天才高中第二校区，国家大学城区，守德，胡志明市',
  },
  'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP. Hồ Chí Minh': {
    en: 'VNU-HCM High School for the Gifted, 153 Nguyen Chi Thanh Street, District 5, Ho Chi Minh City',
    zh: '胡志明市国家大学附属天才高中，第五郡阮志清街 153 号，胡志明市',
  },
  'video)': {
    en: 'left)',
    zh: '个）',
  },
  'Hộp thoại quyên góp': {
    en: 'Donation dialog',
    zh: '捐赠窗口',
  },
  'Hộp thoại đăng nhập': {
    en: 'Sign-in dialog',
    zh: '登录窗口',
  },
  'Hộp thoại chỉnh sửa chiến dịch': {
    en: 'Campaign editor dialog',
    zh: '项目编辑窗口',
  },
  'Hộp thoại hồ sơ thành viên': {
    en: 'Member profile dialog',
    zh: '成员档案窗口',
  },
  'Hộp thoại cài đặt câu lạc bộ': {
    en: 'Club settings dialog',
    zh: '社团设置窗口',
  },
  'Hộp thoại quy định và quyền dữ liệu': {
    en: 'Rules and data rights dialog',
    zh: '规定与数据权利窗口',
  },
  'Trang gặp lỗi khi hiển thị': {
    en: 'Something went wrong while showing this page',
    zh: '页面显示时出错了',
  },
  'Bạn thử tải lại trang nhé. Nếu lỗi vẫn còn, hãy nhắn cho Fanpage của câu lạc bộ.': {
    en: 'Please try reloading the page. If the problem continues, message the club’s fanpage.',
    zh: '请尝试重新加载页面。如果问题仍然存在，请给社团粉丝页留言。',
  },
  'Tải lại trang': {
    en: 'Reload page',
    zh: '重新加载页面',
  },
  'vd: ten.quantri@example.com': {
    en: 'e.g. admin.name@example.com',
    zh: '例如：admin.name@example.com',
  },
};

const NORMALIZED_PHRASE_MAP = new Map(
  Object.entries({ ...AUTO_PHRASES, ...EXTRA_AUTO_PHRASES }).map(([vi, translations]) => [
    vi.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase(),
    translations,
  ])
);

const DYNAMIC_PATTERNS = [
  {
    regex: /^(.+?)\s*[|—]\s*Chiến dịch IGNISIA PTNK$/i,
    en: (m) => m[1] + ' | IGNISIA PTNK Campaign',
    zh: (m) => m[1] + ' | IGNISIA PTNK 公益项目',
  },
  {
    regex: /^Bản đồ Việt Nam — Google Maps \((\d+) dấu chỉ đỏ\)$/i,
    en: (m) => 'Vietnam Map — Google Maps (' + m[1] + ' red pins)',
    zh: (m) => '越南地图 — Google 地图 (' + m[1] + ' 个红色图钉)',
  },
  {
    regex: /^Google Maps chi tiết - (.+)$/i,
    en: (m) => 'Detailed Google Maps - ' + m[1],
    zh: (m) => '详细 Google 地图 - ' + m[1],
  },
  {
    regex: /^Đang chọn:\s*(.+)$/i,
    en: (m) => 'Selected: ' + m[1],
    zh: (m) => '当前选中：' + m[1],
  },
  {
    regex: /^Chiến dịch gây quỹ\s*\((\d+)\)$/i,
    en: (m) => 'Fundraising Campaigns (' + m[1] + ')',
    zh: (m) => '募捐公益项目 (' + m[1] + ')',
  },
  {
    regex: /^Thời khóa biểu câu lạc bộ\s*\((\d+)\)$/i,
    en: (m) => 'Club Schedule (' + m[1] + ')',
    zh: (m) => '社团日程表 (' + m[1] + ')',
  },
  {
    regex: /^Bảng tin CLB\s*\((\d+)\)$/i,
    en: (m) => 'Club Feed (' + m[1] + ')',
    zh: (m) => '社团动态 (' + m[1] + ')',
  },
  {
    regex: /^Quản lý Task\s*\((\d+)\)$/i,
    en: (m) => 'Task Manager (' + m[1] + ')',
    zh: (m) => '任务管理 (' + m[1] + ')',
  },
  {
    regex: /^Tất cả\s*\((\d+)\)$/i,
    en: (m) => 'All (' + m[1] + ')',
    zh: (m) => '全部 (' + m[1] + ')',
  },
  {
    regex: /^Đã diễn ra\s*\((\d+)\)$/i,
    en: (m) => 'Completed (' + m[1] + ')',
    zh: (m) => '已结束 (' + m[1] + ')',
  },
  {
    regex: /^Đã nghiệm thu\s*\((\d+)\)$/i,
    en: (m) => 'Verified (' + m[1] + ')',
    zh: (m) => '已验收 (' + m[1] + ')',
  },
  {
    regex: /^Tất cả dấu chỉ\s*\((\d+)\)$/i,
    en: (m) => 'All Pins (' + m[1] + ')',
    zh: (m) => '全部标记 (' + m[1] + ')',
  },
  {
    regex: /^Chiến dịch đã đi\s*\((\d+)\)$/i,
    en: (m) => 'Campaigns (' + m[1] + ')',
    zh: (m) => '公益项目 (' + m[1] + ')',
  },
  {
    regex: /^Điểm tiếp nhận\s*\((\d+)\)$/i,
    en: (m) => 'Drop-off Hubs (' + m[1] + ')',
    zh: (m) => '接收点 (' + m[1] + ')',
  },
  {
    regex: /^Hoạt động\s*\((\d+)\)$/i,
    en: (m) => 'Events (' + m[1] + ')',
    zh: (m) => '活动 (' + m[1] + ')',
  },
  {
    regex: /^\((\d+)\s+ảnh\)$/i,
    en: (m) => '(' + m[1] + ' photos)',
    zh: (m) => '(' + m[1] + ' 张图片)',
  },
  {
    regex: /^(\d+)\s+chiến dịch đang mở$/i,
    en: (m) => m[1] + ' active campaigns',
    zh: (m) => m[1] + ' 个进行中项目',
  },
  {
    regex: /^(\d+)\s+giao dịch công khai$/i,
    en: (m) => m[1] + ' public transactions',
    zh: (m) => m[1] + ' 笔公开交易',
  },
  {
    regex: /^(\d+)\s+thành viên\s*•\s*(\d+)\s+ban$/i,
    en: (m) => m[1] + ' members • ' + m[2] + ' departments',
    zh: (m) => m[1] + ' 名成员 • ' + m[2] + ' 个部门',
  },
  {
    regex: /^Còn\s+(\d+)\s+ngày$/i,
    en: (m) => m[1] + ' days left',
    zh: (m) => '剩余 ' + m[1] + ' 天',
  },
  {
    regex: /^(\d+)\s+lượt ủng hộ$/i,
    en: (m) => m[1] + ' supporters',
    zh: (m) => m[1] + ' 人次支持',
  },
  {
    regex: /^Ủng hộ\s+(.+)$/i,
    en: (m) => 'Support ' + m[1],
    zh: (m) => '支持 ' + m[1],
  },
  {
    regex: /^Chiến dịch:\s*(.+)$/i,
    en: (m) => 'Campaign: ' + m[1],
    zh: (m) => '项目：' + m[1],
  },
  {
    regex: /^Thư cảm ơn từ\s+(.+)$/i,
    en: (m) => 'Thank-You Letter from ' + m[1],
    zh: (m) => '来自 ' + m[1] + ' 的感谢信',
  },
  {
    regex: /^Hành trình sẻ chia cùng\s+(.+)$/i,
    en: (m) => 'Sharing Journey with ' + m[1],
    zh: (m) => '与 ' + m[1] + ' 同行的公益旅程',
  },
  {
    regex: /^Ảnh bìa Câu lạc bộ Thiện nguyện\s+(.+)$/i,
    en: (m) => m[1] + ' Charity Club Cover Photo',
    zh: (m) => m[1] + ' 学生公益社团封面图',
  },
  {
    regex: /^Ảnh bìa\s+(.+)$/i,
    en: (m) => 'Cover Photo of ' + m[1],
    zh: (m) => m[1] + ' 封面图',
  },
  {
    regex: /^Ảnh đại diện\s+(.+)$/i,
    en: (m) => 'Avatar of ' + m[1],
    zh: (m) => m[1] + ' 头像',
  },
  {
    regex: /^Sứ mệnh\s+(.+)$/i,
    en: (m) => 'Mission — ' + m[1],
    zh: (m) => m[1] + ' 使命',
  },
  {
    regex: /^Quỹ Thiện nguyện\s+(.+)$/i,
    en: (m) => m[1] + ' Charity Fund',
    zh: (m) => m[1] + ' 公益基金',
  },
  {
    regex: /^Đội ngũ nhân sự\s+(.+?)\s+hoạt động chuyên nghiệp qua 8 ban chuyên môn trực thuộc CLB\.$/i,
    en: (m) => 'Our ' + m[1] + ' team operates professionally across 8 specialized departments.',
    zh: (m) => m[1] + ' 团队通过社团下属的 8 个专业部门高效运作。',
  },
  {
    regex: /^Thành viên tích cực thuộc ban\s+(.+?)\s+của Câu lạc bộ Thiện nguyện IGNISIA PTNK\s+(.+)\.$/i,
    en: (m) => 'Active member of ' + m[1] + ' at IGNISIA PTNK Charity Club (' + m[2] + ').',
    zh: (m) => 'IGNISIA PTNK 学生公益社团 (' + m[2] + ') ' + m[1] + ' 活跃成员。',
  },
  {
    regex: /^Đồng hành cùng các chiến dịch gây quỹ và hoạt động cộng đồng của IGNISIA PTNK\s+(.+)\.$/i,
    en: (m) =>
      'Contributing to fundraising campaigns and community activities of IGNISIA PTNK (' +
      m[1] +
      ').',
    zh: (m) => '积极参与 IGNISIA PTNK (' + m[1] + ') 的募捐项目与社区公益活动。',
  },
  {
    regex: /^Hình ảnh nghiệm thu #(\d+)\s*[:—]\s*(.+)$/i,
    en: (m) => 'Completion photo #' + m[1] + ': ' + m[2],
    zh: (m) => '验收照片 #' + m[1] + '：' + m[2],
  },
  {
    regex: /^Ảnh nghiệm thu\s*#?(\d+)$/i,
    en: (m) => 'Verification Photo #' + m[1],
    zh: (m) => '验收照片 #' + m[1],
  },
  {
    regex: /^Tài liệu #(\d+)$/i,
    en: (m) => 'Document #' + m[1],
    zh: (m) => '文档 #' + m[1],
  },
  {
    regex: /^Bài đăng & Hình ảnh IGNISIA #(\d+)$/i,
    en: (m) => 'IGNISIA Post & Photo #' + m[1],
    zh: (m) => 'IGNISIA 动态与图片 #' + m[1],
  },
  {
    regex: /^Thước phim Facebook IGNISIA #(\d+)$/i,
    en: (m) => 'IGNISIA Facebook Reel #' + m[1],
    zh: (m) => 'IGNISIA Facebook 短视频 #' + m[1],
  },
  {
    regex: /^Đầu việc nhỏ\s+(\d+)\.\.\.$/i,
    en: (m) => 'Subtask ' + m[1] + '...',
    zh: (m) => '子任务 ' + m[1] + '...',
  },
  {
    regex: /^Mục \/ Quyền lợi\s+(\d+)\.\.\.$/i,
    en: (m) => 'Item / Perk ' + m[1] + '...',
    zh: (m) => '项目 / 权益 ' + m[1] + '...',
  },
  {
    regex: /^Thành viên ban\s+(.+)$/i,
    en: (m) => 'Member of ' + translateTextString(m[1], 'en'),
    zh: (m) => translateTextString(m[1], 'zh') + ' 成员',
  },
  {
    regex: /^Phân ban của bạn:\s*(.+)$/i,
    en: (m) => 'Your Department: ' + translateTextString(m[1], 'en'),
    zh: (m) => '您的所属部门：' + translateTextString(m[1], 'zh'),
  },
  {
    regex: /^Phạm vi truy cập:\s*Ban Điều Hành \(BOD\) & Thành viên Ban\s+(.+)$/i,
    en: (m) => 'Access Scope: BOD & ' + m[1] + ' Dept. Members',
    zh: (m) => '访问范围：理事会 (BOD) 与 ' + m[1] + ' 部门成员',
  },
  {
    regex: /^Quyền Quản lý\s*•\s*(.+)$/i,
    en: (m) => 'Manager Access • ' + translateTextString(m[1], 'en'),
    zh: (m) => '管理员权限 • ' + translateTextString(m[1], 'zh'),
  },
  {
    regex: /^Thành viên CLB\s*•\s*(.+)$/i,
    en: (m) => 'Club Member • ' + translateTextString(m[1], 'en'),
    zh: (m) => '社团成员 • ' + translateTextString(m[1], 'zh'),
  },
  {
    regex: /^Thành viên\s*•\s*(.+)$/i,
    en: (m) => 'Member • ' + translateTextString(m[1], 'en'),
    zh: (m) => '成员 • ' + translateTextString(m[1], 'zh'),
  },
  {
    regex: /^(.+?)\s+ơi, bạn đang nghĩ gì thế\?$/i,
    en: (m) => "What's on your mind, " + m[1] + '?',
    zh: (m) => m[1] + '，你现在在想什么？',
  },
  {
    regex: /^Hoạt động\s*•\s*(.+)$/i,
    en: (m) => 'Event • ' + translateTextString(m[1], 'en'),
    zh: (m) => '活动 • ' + translateTextString(m[1], 'zh'),
  },
  {
    regex: /^Câu chuyện về\s+(.+)$/i,
    en: (m) => 'The story of ' + m[1],
    zh: (m) => m[1] + ' 的故事',
  },
  {
    regex: /^Nhân sự\s+(.+?)\s+chia thành 8 ban: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography và PR\.$/i,
    en: (m) =>
      'The ' + m[1] + ' team is split into 8 departments: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography and PR.',
    zh: (m) =>
      m[1] + ' 团队分为 8 个部门：Executive、Web Developer、HR-ER、Content、Logs、Design、Photography 和 PR。',
  },
  {
    regex: /^Tài khoản của bạn hiện thuộc ban\s+(.+?)\.\s*Vui lòng chọn đúng mục INS \| PHÂN BAN \|\s*(.+?)\s+ở thanh phía trên\.$/i,
    en: (m) =>
      'Your account currently belongs to the ' + m[1] + ' department. Please choose the INS | PHÂN BAN | ' + m[2] + ' item in the bar above.',
    zh: (m) => '您的账号目前属于 ' + m[1] + ' 部门。请在上方栏中选择 INS | PHÂN BAN | ' + m[2] + ' 项目。',
  },
  {
    regex: /^(.+?)\s+ơi, bạn đang nghĩ gì thế\? Chia sẻ hoạt động cùng CLB nhé\.\.\.$/i,
    en: (m) => m[1] + ', what’s on your mind? Share what you’re up to with the club...',
    zh: (m) => m[1] + '，你在想什么？和社团分享一下近况吧……',
  },
  {
    regex: /^Chưa ghi nhận giao dịch chuyển khoản chứa mã\s+(.+?)\s+trên bảng sao kê tự động\. Hãy là người đầu tiên đồng hành cùng hoạt động!$/i,
    en: (m) =>
      'No transfer containing the code ' + m[1] + ' has been recorded on the automatic statement yet. Be the first to join this activity!',
    zh: (m) => '自动收支明细中还没有包含代码 ' + m[1] + ' 的转账。成为第一个加入这项活动的人吧！',
  },
  {
    regex: /^Hoạt động đã tổng kết\. Không ghi nhận giao dịch mới chứa mã\s+(.+?)\s+trên bảng sao kê tự động\.$/i,
    en: (m) =>
      'This activity has been wrapped up. No new transactions containing the code ' + m[1] + ' are recorded on the automatic statement.',
    zh: (m) => '该活动已总结完毕。自动收支明细中不再记录包含代码 ' + m[1] + ' 的新交易。',
  },
  {
    regex: /^(.+?)\s+\(bấm để xem chi tiết chiến dịch\)$/i,
    en: (m) => m[1] + ' (click to view campaign details)',
    zh: (m) => m[1] + '（点击查看项目详情）',
  },
  {
    regex: /^Hoạt động do\s+(.+?)\s+tổ chức tại\s+(.+?)\.$/i,
    en: (m) =>
      'Activity organized by ' +
      (/^toàn clb$/i.test(m[1]) ? 'the whole club' : translateTextString(m[1], 'en')) +
      ' at ' +
      m[2] +
      '.',
    zh: (m) => '该活动由' + translateTextString(m[1], 'zh') + '在 ' + m[2] + ' 举办。',
  },
  {
    regex: /^Điểm triển khai chiến dịch\s+(.+?)\s+\((.+?)\)\.$/i,
    en: (m) => 'Campaign site: ' + m[1] + ' (' + m[2] + ').',
    zh: (m) => '项目地点：' + m[1] + '（' + m[2] + '）。',
  },
  {
    regex: /^Chứng từ\s+(.+)$/i,
    en: (m) => 'Receipt ' + m[1],
    zh: (m) => '凭证 ' + m[1],
  },
  {
    regex: /^Đang mở\s*\((\d+)\)$/i,
    en: (m) => 'Open (' + m[1] + ')',
    zh: (m) => '进行中 (' + m[1] + ')',
  },
  {
    regex: /^Đang gây quỹ\s*\((\d+)\)$/i,
    en: (m) => 'Fundraising (' + m[1] + ')',
    zh: (m) => '筹款中 (' + m[1] + ')',
  },
  {
    regex: /^Thêm\s+(.+)$/i,
    en: (m) => 'Add ' + m[1],
    zh: (m) => '添加 ' + m[1],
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
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'TEXTAREA' ||
    tag === 'NOSCRIPT'
  ) {
    return true;
  }
  return Boolean(el.closest('[data-no-translate="true"], [translate="no"]'));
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
      // Tiếng Việt là bản gốc nên không cần dịch gì: bỏ qua để khỏi tốn công theo dõi từng thay đổi.
      // Khi người dùng đổi sang EN/ZH, walkTree ở trên sẽ ghi nhận lại bản gốc của mọi nút mới.
      if (activeLang === 'vi') return;

      // Gom và loại trùng trước khi dịch, bỏ qua nút đã bị gỡ khỏi trang.
      const trees = new Set();
      const texts = new Set();
      const elements = new Set();
      for (let i = 0; i < mutations.length; i += 1) {
        const mutation = mutations[i];
        if (mutation.type === 'characterData') {
          texts.add(mutation.target);
        } else if (mutation.type === 'attributes') {
          elements.add(mutation.target);
        } else if (mutation.type === 'childList') {
          const added = mutation.addedNodes;
          for (let j = 0; j < added.length; j += 1) trees.add(added[j]);
        }
      }
      trees.forEach((node) => {
        if (node.isConnected) walkTree(node, activeLang);
      });
      texts.forEach((node) => {
        if (node.isConnected) processTextNode(node, activeLang);
      });
      elements.forEach((el) => {
        if (el.isConnected) processElementAttrs(el, activeLang);
      });
      // Bỏ các ghi nhận do chính việc dịch vừa tạo ra, tránh chạy lại một vòng nữa vô ích.
      observer.takeRecords();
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

/** Dịch ngay một câu theo ngôn ngữ đang chọn. Dùng cho alert/confirm, nơi bộ quan sát DOM không với tới. */
export function translateNow(text) {
  let current = 'vi';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') current = saved;
  } catch {
    // ignore
  }
  return current === 'vi' ? text : translateTextString(String(text ?? ''), current);
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}