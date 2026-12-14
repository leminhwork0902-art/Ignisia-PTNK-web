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
    'hero.h1': 'Tụi mình là học sinh PTNK, gây quỹ cho trẻ em và đăng công khai từng khoản thu chi.',
    'hero.numLabel': 'Quỹ đã nhận được',
    'hero.numPending': 'Đang cập nhật từ sao kê ngân hàng',
    'hero.pendingShort': 'Đang cập nhật',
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
    'hero.statPublic': 'giao dịch',
    'hero.statPublicSub': 'Lấy từ Google Sheets của CLB',
    'hero.exploreTitle': 'Xem tiếp:',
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
    'hero.h1': "We're PTNK students raising money for children, and we post every donation and expense publicly.",
    'hero.numLabel': 'Received by the fund',
    'hero.numPending': 'Updating from the bank statement',
    'hero.pendingShort': 'Updating',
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
    'hero.statPublic': 'transactions',
    'hero.statPublicSub': 'Taken from the club’s Google Sheets',
    'hero.exploreTitle': 'Keep exploring:',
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
    'hero.h1': '我们是 PTNK 的学生，为孩子们筹款，并公开每一笔收支。',
    'hero.numLabel': '基金已收到',
    'hero.numPending': '正在根据银行账单更新',
    'hero.pendingShort': '更新中',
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
    'hero.statPublic': '笔交易',
    'hero.statPublicSub': '来自社团的 Google Sheets',
    'hero.exploreTitle': '继续浏览：',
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

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

/*
 * Từ điển dịch của bộ dịch DOM nằm ở i18nDict.js (~3.000 dòng) và chỉ được tải khi cần EN hoặc ZH.
 * Người dùng tiếng Việt (bản gốc, không phải dịch) không tải file đó. Trong lúc từ điển chưa về,
 * translateTextString trả nguyên văn tiếng Việt; khi về xong LanguageProvider dịch lại toàn trang.
 */
let dictTranslate = null;
let dictPromise = null;

export function loadTranslationDict() {
  if (!dictPromise) {
    dictPromise = import('./i18nDict.js')
      .then((mod) => {
        dictTranslate = mod.translateTextString;
        return mod;
      })
      .catch((err) => {
        dictPromise = null; // lần sau thử tải lại
        throw err;
      });
  }
  return dictPromise;
}

function translateTextString(rawText, targetLang) {
  if (!rawText || targetLang === 'vi') return rawText;
  if (!dictTranslate) {
    loadTranslationDict().catch(() => {});
    return rawText;
  }
  return dictTranslate(rawText, targetLang);
}

// Đã chọn EN/ZH từ lần trước: bắt đầu tải từ điển ngay khi file này chạy, song song với việc dựng giao diện.
try {
  if (typeof window !== 'undefined') {
    const savedLang = window.localStorage.getItem(STORAGE_KEY);
    if (savedLang === 'en' || savedLang === 'zh') loadTranslationDict().catch(() => {});
  }
} catch {
  // ignore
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

  // Tăng lên mỗi khi từ điển dịch tải xong, để dịch lại trang đang hiển thị.
  const [dictTick, setDictTick] = useState(0);
  useEffect(() => {
    if (lang === 'vi') return undefined;
    let alive = true;
    loadTranslationDict()
      .then(() => {
        if (alive) setDictTick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [lang]);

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
  }, [lang, dictTick]);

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