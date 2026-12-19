// MỘT nguồn dữ liệu cho thanh điều hướng trên cùng, thanh bên (side panel) và chân trang.
// Thêm / sửa / đổi tên một mục ở đây là cả ba nơi đều khớp, không còn cảnh chỗ có chỗ thiếu.
import {
  BookOpen,
  CalendarDays,
  FileSpreadsheet,
  HandHeart,
  HardDrive,
  HeartHandshake,
  Info,
  ListChecks,
  Lock,
  MapPin,
  Megaphone,
  MessagesSquare,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  FileText,
  UserX,
  HelpCircle,
  Handshake,
  Landmark,
  Building2,
  Settings2,
} from 'lucide-react';

/**
 * Mỗi mục: { id, label, desc, icon, page, subTab, href, subGroup?, subGroupLabel? }  (chuyển trang)
 *      hoặc { id, label, desc, icon, action: 'donate' | 'chat' | 'search' }  (mở hộp thoại)
 * where: ['top', 'side', 'footer'] cho biết mục hiện ở đâu.
 */
export function buildNavGroups(tr, { isMember = false, isAdmin = false } = {}) {
  const aboutGroupLabel = tr('Về chúng tôi', 'About us', '关于我们');
  const communityGroupLabel = tr('Cộng đồng & Hỗ trợ', 'Community & support', '社区与支持');

  const groups = [
    {
      key: 'campaigns',
      label: tr('Chiến dịch', 'Campaigns', '公益项目'),
      pages: ['campaigns', 'map', 'statement', 'charity'],
      items: [
        {
          id: 'campaigns',
          label: tr('Chiến dịch gây quỹ', 'Fundraising campaigns', '募捐公益项目'),
          desc: tr('Các dự án thiện nguyện đang mở', 'Active community & charity projects', '正在进行的公益与社区项目'),
          icon: HeartHandshake,
          page: 'campaigns',
          subTab: 'list',
          href: '/chien-dich',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'map',
          label: tr('Bản đồ thiện nguyện', 'Charity map', '公益地图'),
          desc: tr('Vị trí các điểm trao quà và chiến dịch', 'Gift handover points and campaign locations', '赠礼地点与项目所在地'),
          icon: MapPin,
          page: 'map',
          subTab: null,
          href: '/ban-do-thien-nguyen',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'schedule',
          label: tr('Thời khóa biểu CLB', 'Club schedule', '社团日程表'),
          desc: tr('Lịch hoạt động và sự kiện sắp tới', 'Upcoming activities and events', '近期活动与事件'),
          icon: CalendarDays,
          page: 'campaigns',
          subTab: 'schedule',
          href: '/thoi-khoa-bieu',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'statement',
          label: tr('Sao kê thu chi', 'Income and expense statement', '收支明细'),
          desc: tr('Từng khoản thu và chi, kèm chứng từ', 'Every income and expense, with receipts', '每一笔收支及凭证'),
          icon: FileSpreadsheet,
          page: 'statement',
          subTab: null,
          href: '/sao-ke',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'charity',
          label: tr('Tài khoản thiện nguyện', 'Charity account', '公益账户'),
          desc: tr('Tài khoản quỹ công khai và cách tự kiểm chứng', 'The public fund account and how to verify it', '公开基金账户与核对方法'),
          icon: Landmark,
          page: 'charity',
          subTab: null,
          href: '/tai-khoan-thien-nguyen',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'donate',
          label: tr('Quyên góp qua VietQR', 'Donate via VietQR', '通过 VietQR 捐赠'),
          desc: tr('Chuyển khoản nhanh, có mã nội dung riêng', 'Quick transfer with your own reference code', '快速转账，附专属备注码'),
          icon: HandHeart,
          action: 'donate',
          where: ['side', 'footer'],
        },
      ],
    },
    {
      key: 'club',
      label: tr('CLB Ignisia.ptnk', 'Ignisia.ptnk club', 'Ignisia.ptnk 社团'),
      shortLabel: 'Ignisia.ptnk', // tên riêng, giữ nguyên ở cả ba ngôn ngữ
      pages: ['intro', 'about', 'social', 'leaderboard', 'faq'],
      items: [
        {
          id: 'intro',
          label: tr('Giới thiệu', 'About us', '社团简介'),
          desc: tr('Câu chuyện từ Benignity đến Ignisia', 'The story from Benignity to Ignisia', '从 Benignity 到 Ignisia 的故事'),
          icon: BookOpen,
          page: 'intro',
          subTab: null,
          href: '/gioi-thieu',
          subGroup: 'about',
          subGroupLabel: aboutGroupLabel,
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'about',
          label: tr('Tổ chức & Nhân sự', 'Organisation & team', '组织与成员'),
          desc: tr('Sứ mệnh, cơ cấu và nhân sự', 'Mission, structure and the team', '使命、架构与成员'),
          icon: Users,
          page: 'about',
          subTab: null,
          href: '/ve-ignisia',
          subGroup: 'about',
          subGroupLabel: aboutGroupLabel,
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'social',
          label: tr('Bảng tin MXH', 'Social feed', '社交动态'),
          desc: tr('Hoạt động Facebook và TikTok của CLB', 'The club’s Facebook and TikTok activity', '社团的 Facebook 和 TikTok 动态'),
          icon: Share2,
          page: 'social',
          subTab: null,
          href: '/mang-xa-hoi',
          subGroup: 'community',
          subGroupLabel: communityGroupLabel,
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'leaderboard',
          label: tr('Bảng xếp hạng', 'Leaderboard', '排行榜'),
          desc: tr('Điểm đóng góp của các chiến sĩ', 'Contribution points of our volunteers', '志愿者贡献积分'),
          icon: Trophy,
          page: 'leaderboard',
          subTab: null,
          href: '/bang-xep-hang',
          subGroup: 'community',
          subGroupLabel: communityGroupLabel,
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'faq',
          label: tr('Hỏi đáp thường gặp', 'FAQ', '常见问题'),
          desc: tr('Giải đáp nhanh, có tìm kiếm', 'Quick answers with search', '带搜索的快速解答'),
          icon: HelpCircle,
          page: 'faq',
          subTab: null,
          href: '/hoi-dap',
          subGroup: 'community',
          subGroupLabel: communityGroupLabel,
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'chat',
          label: tr('Hỏi đáp cùng Bé Lửa AI', 'Ask Bé Lửa AI', '向小火苗 AI 提问'),
          desc: tr('Trợ lý trả lời về CLB, chiến dịch và sao kê', 'Assistant for the club, campaigns and statements', '解答社团、项目与收支问题的助手'),
          icon: Sparkles,
          action: 'chat',
          subGroup: 'community',
          subGroupLabel: communityGroupLabel,
          where: ['top', 'side'],
        },
      ],
    },
    {
      key: 'partners',
      label: tr('Đối tác & Cộng đồng', 'Partners & Community', '合作与社区'),
      shortLabel: tr('Đồng hành', 'Partners', '合作'),
      pages: ['companion', 'sponsor', 'orgs'],
      items: [
        {
          id: 'companion',
          label: tr('Đồng hành gây quỹ', 'Fundraise with us', '同行筹款'),
          desc: tr('Rủ bạn bè cùng góp cho một chiến dịch', 'Invite friends to give to a campaign', '邀请朋友一起支持项目'),
          icon: HandHeart,
          page: 'companion',
          subTab: null,
          href: '/dong-hanh',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'sponsor',
          label: tr('Dành cho nhà tài trợ', 'For sponsors', '赞助合作'),
          desc: tr('Các cách đồng hành cùng câu lạc bộ', 'Ways to partner with the club', '与社团合作的方式'),
          icon: Handshake,
          page: 'sponsor',
          subTab: null,
          href: '/nha-tai-tro',
          where: ['top', 'side', 'footer'],
        },
        {
          id: 'orgs',
          label: tr('Tổ chức tin tưởng', 'Organisations that trust us', '信任我们的组织'),
          desc: tr('Các trường ĐHQG-HCM và CLB PTNK', 'VNU-HCM universities and PTNK clubs', '胡志明市国家大学各校与 PTNK 社团'),
          icon: Building2,
          page: 'orgs',
          subTab: null,
          href: '/to-chuc-tin-tuong',
          where: ['top', 'side', 'footer'],
        },
      ],
    },
  ];

  if (isMember) {
    groups.push({
      key: 'internal',
      label: tr('Nội bộ CLB', 'Club workspace', '社团内部'),
      shortLabel: tr('Nội bộ', 'Internal', '内部'),
      pill: true,
      memberOnly: true,
      pages: ['internal'],
      items: [
        {
          id: 'internal-drive',
          label: tr('Lưu trữ (Drive tổng)', 'Storage (main Drive)', '云端资料库 (Drive)'),
          desc: tr('Tài liệu, biểu mẫu và kho ảnh các ban', 'Documents, templates and photo archives of each department', '各部门的文档、表格与照片库'),
          icon: HardDrive,
          page: 'internal',
          subTab: 'drive',
          href: '/noi-bo',
          where: ['top', 'side'],
        },
        {
          id: 'internal-feed',
          label: tr('Bảng tin nội bộ', 'Internal feed', '内部公告栏'),
          desc: tr('Đăng bài, chia sẻ và thông báo CLB', 'Posts, sharing and club announcements', '发帖、分享与社团公告'),
          icon: Megaphone,
          page: 'internal',
          subTab: 'feed',
          href: '/noi-bo',
          where: ['top', 'side'],
        },
        {
          id: 'internal-tasks',
          label: tr('Công việc & nộp bài', 'Tasks & submissions', '任务与提交'),
          desc: tr('Tiến độ đầu việc, nộp sản phẩm, nhận xét', 'Progress, submissions and feedback', '进度、成果提交与反馈'),
          icon: ListChecks,
          page: 'internal',
          subTab: 'tasks',
          href: '/noi-bo',
          where: ['top', 'side'],
        },
      ],
    });
  }
  if (isAdmin) {
    groups.push({
      key: 'manage',
      label: tr('Quản lý', 'Manage', '管理'),
      pill: true,
      memberOnly: true,
      pages: ['manage'],
      items: [
        {
          id: 'manage',
          label: tr('Quản lý nội dung', 'Content management', '内容管理'),
          desc: tr('Sửa nội dung, hỏi đáp, thông báo, nhật ký và thùng rác', 'Edit content, FAQ, notices, audit log and trash', '编辑内容、问答、通知、日志与回收站'),
          icon: Settings2,
          page: 'manage',
          subTab: null,
          href: '/quan-ly',
          where: ['side'], // thanh trên cùng không còn chỗ cho Ban Điều hành; mục này nằm ở thanh bên và ô tìm kiếm
        },
      ],
    });
  }
  return groups;
}

/**
 * Mục Pháp lý: CHỈ hiện ở thanh bên và chân trang (không đưa lên thanh trên cùng cho đỡ rối).
 * Đủ cả 6 tab của hộp thoại pháp lý, khớp src/data/legal/constants.js.
 */
export function buildLegalLinks(tr) {
  return [
    { tab: 'summary', icon: Sparkles, label: tr('Tóm tắt 1 phút', '1-minute summary', '一分钟摘要') },
    { tab: 'privacy', icon: Lock, label: tr('Chính sách quyền riêng tư', 'Privacy policy', '隐私政策') },
    { tab: 'rights', icon: UserX, label: tr('Quyền của bạn, ẩn danh & xóa dữ liệu', 'Your rights, anonymity & data deletion', '您的权利、匿名与数据删除') },
    { tab: 'minors', icon: ShieldCheck, label: tr('Dành cho bạn dưới 18 tuổi', 'For people under 18', '18岁以下用户须知') },
    { tab: 'terms', icon: FileText, label: tr('Điều khoản & minh bạch quỹ', 'Terms & fund transparency', '条款与基金透明度') },
    { tab: 'faq', icon: Info, label: tr('Hỏi & đáp', 'Q&A', '常见问题') },
  ];
}

export const ACTION_ICONS = { chat: MessagesSquare };

/** Trang nào thuộc nhóm nào, để tô sáng nhóm đang mở trên thanh trên cùng. */
export function groupIsActive(group, activePage) {
  return group.pages.includes(activePage);
}

/** Kiểm tra một mục con có khớp trang hiện tại không, dùng để tô sáng ở Header và SidePanel. */
export function isNavItemActive(item, activePage, pathname = '', activeSubTab = '') {
  if (!item || item.action || !activePage) return false;
  if (item.page === 'campaigns' && item.subTab === 'schedule') {
    return activePage === 'campaigns' && pathname.startsWith('/thoi-khoa-bieu');
  }
  if (item.page === 'campaigns' && item.subTab === 'list') {
    return activePage === 'campaigns' && !pathname.startsWith('/thoi-khoa-bieu');
  }
  if (item.page === 'internal' && item.subTab && activeSubTab) {
    return activePage === 'internal' && item.subTab === activeSubTab;
  }
  return item.page === activePage;
}