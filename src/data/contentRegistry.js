/*
 * Danh mục các phần nội dung Ban Điều hành / Ban Dev sửa được trên web.
 *
 * Mỗi mục: { key, group, label, hint, base }.
 *   key   khóa lưu trong bảng site_content (vd 'intro.lead'). Bản sửa thay THẾ cả phần, nên `base` (nội dung gốc trong mã)
 *         vừa là giá trị mặc định vừa là "khuôn" để kiểm tra bản sửa đúng cấu trúc (xem lib/contentCore.sameShape).
 *   group nhóm hiển thị trong trang Quản lý nội dung.
 * Muốn cho phép sửa thêm một phần: thêm một dòng ở đây (và dùng useContentValue(key, base) ở nơi hiển thị).
 */
import { INTRO, RECRUIT_DEFAULT } from './introContent.js';
import { SOCIAL_STATS } from './socialLinks.js';

const T = (vi, en, zh) => ({ vi, en, zh });

export const CONTENT_GROUPS = [
  { id: 'intro', label: T('Trang Giới thiệu', 'About page', '关于页面') },
  { id: 'recruit', label: T('Tuyển thành viên', 'Recruitment', '招新') },
  { id: 'site', label: T('Toàn trang', 'Whole site', '全站') },
  { id: 'home', label: T('Trang chủ và số liệu', 'Home and figures', '首页与数据') },
  { id: 'sponsor', label: T('Nhà tài trợ', 'Sponsors', '赞助商') },
];

const INTRO_LABELS = {
  eyebrow: T('Dòng nhỏ phía trên tiêu đề', 'Small line above the title', '标题上方小字'),
  title: T('Tiêu đề trang Giới thiệu', 'About page title', '关于页标题'),
  lead: T('Đoạn mở đầu', 'Opening paragraph', '开头段落'),
  heroImage: T('Ảnh đầu trang', 'Header image', '页首图片'),
  school: T('Trường PTNK', 'The school (PTNK)', '学校（PTNK）'),
  clubs: T('Câu lạc bộ trong trường', 'Clubs at school', '校内社团'),
  bridge: T('Từ giới thiệu sang chiến dịch', 'From intro to campaigns', '从介绍到项目'),
  transition: T('Chuyển giao Benignity → Ignisia', 'Benignity → Ignisia transition', 'Benignity → Ignisia 交接'),
  who: T('Chúng mình là ai', 'Who we are', '我们是谁'),
  how: T('Chúng mình làm việc thế nào', 'How we work', '我们如何工作'),
  activitiesTitle: T('Tên mục Hoạt động', 'Activities heading', '活动栏标题'),
  activities: T('Danh sách hoạt động', 'Activity list', '活动列表'),
  activitiesNote: T('Ghi chú dưới hoạt động', 'Note under activities', '活动下方备注'),
  galleryTitle: T('Tên mục Ảnh', 'Gallery heading', '相册标题'),
  gallery: T('Bộ ảnh', 'Gallery', '相册'),
  pillars: T('Ba trụ cột', 'Three pillars', '三大支柱'),
  departmentsTitle: T('Tên mục Các ban', 'Departments heading', '部门栏标题'),
  departments: T('Giới thiệu các ban', 'Departments', '部门介绍'),
  generationsTitle: T('Tên mục Các thế hệ', 'Generations heading', '历代栏标题'),
  generations: T('Các thế hệ (Gen 1.0 → nay)', 'Generations (Gen 1.0 → now)', '历代成员（第一代至今）'),
  jd: T('Mô tả công việc các ban', 'Job descriptions', '各部门工作说明'),
  join: T('Khối "Muốn đi cùng"', '"Join us" block', '“加入我们”板块'),
};

const introEntries = Object.keys(INTRO).map((k) => ({
  key: `intro.${k}`,
  group: 'intro',
  label: INTRO_LABELS[k] || T(k, k, k),
  hint: T('Sửa chữ, thêm / bớt mục, đổi ảnh. Bản EN và ZH có nút gợi ý dịch.', 'Edit text, add or remove items, change images. EN and ZH have a suggested-translation button.', '可编辑文字、增删条目、更换图片。英文和中文有“建议翻译”按钮。'),
  base: INTRO[k],
}));

export const SITE_BANNER_DEFAULT = {
  on: false,
  tone: 'info', // info | warning | success
  text: T('', '', ''),
  link: '',
  linkLabel: T('Xem thêm', 'Learn more', '了解更多'),
};

export const SITE_MAINTENANCE_DEFAULT = {
  on: false,
  title: T('Web đang bảo trì', 'The site is under maintenance', '网站维护中'),
  body: T(
    'Mình đang nâng cấp một chút và sẽ quay lại ngay. Bạn vẫn xem được sao kê công khai và theo dõi fanpage trong lúc chờ nhé.',
    'We are making a quick upgrade and will be right back. You can still follow our Fanpage in the meantime.',
    '我们正在进行升级，很快回来。期间您仍可关注我们的粉丝专页。'
  ),
};

/** Số liệu LỊCH SỬ nhập tay (trước khi có web) — cộng thêm vào số tự tính ở trang chủ. */
export const HOME_MANUAL_DEFAULT = {
  on: false,
  amountIn: 0,
  amountOut: 0,
  campaigns: 0,
  people: 0,
  meals: 0,
  gifts: 0,
  asOf: '',
  note: T('', '', ''),
};

export const SITE_CONTACT_DEFAULT = {
  email: '',
  note: T('', '', ''),
};

export const SPONSOR_PAGE_DEFAULT = {
  title: T('Dành cho nhà tài trợ', 'For sponsors', '致赞助商'),
  lead: T(
    'IGNISIA PTNK là câu lạc bộ thiện nguyện của học sinh, mọi khoản thu chi đều công khai. Dưới đây là các hình thức đồng hành bạn có thể chọn.',
    'IGNISIA PTNK is a student-run charity club and every income and expense is public. Here are the ways you can work with us.',
    'IGNISIA PTNK 是学生自主运营的公益社团，所有收支均公开。以下是您可以选择的合作方式。'
  ),
  tiers: [
    {
      name: T('Đồng hành chiến dịch', 'Campaign partner', '项目合作伙伴'),
      body: T(
        'Đồng hành với một chiến dịch cụ thể: logo trên ấn phẩm của chiến dịch, bài cảm ơn trên Fanpage và báo cáo chi tiết sau chiến dịch.',
        'Support one specific campaign: logo on its materials, a thank-you post on the Fanpage and a detailed report afterwards.',
        '支持某个具体项目：项目物料上展示标志、粉丝专页致谢帖以及项目结束后的详细报告。'
      ),
    },
    {
      name: T('Tài trợ hiện vật', 'In-kind sponsor', '实物赞助'),
      body: T(
        'Đóng góp quà, nhu yếu phẩm, địa điểm hoặc dịch vụ cho chuyến đi và sự kiện.',
        'Contribute gifts, supplies, venues or services for trips and events.',
        '为出行和活动提供礼品、物资、场地或服务。'
      ),
    },
    {
      name: T('Đối tác truyền thông', 'Media partner', '媒体合作伙伴'),
      body: T(
        'Cùng lan tỏa chiến dịch trên các kênh truyền thông của đối tác.',
        'Help spread our campaigns on your media channels.',
        '在合作方的媒体渠道上共同传播我们的项目。'
      ),
    },
  ],
  transparencyTitle: T('Minh bạch tài chính', 'Financial transparency', '财务透明'),
  transparency: T(
    'Sao kê được đồng bộ từ tài khoản quỹ và công khai trên web. Sau mỗi chiến dịch có báo cáo thu chi để mọi người kiểm tra.',
    'The ledger is synced from the fund account and shown publicly on the web. Every campaign ends with an income and expense report anyone can check.',
    '账目从基金账户同步并在网站上公开。每个项目结束后都有收支报告供大家查阅。'
  ),
  tiersNote: T(
    'Tụi mình chưa niêm yết mức tài trợ cố định. Hình thức và quyền lợi được thống nhất riêng theo từng chiến dịch hoặc workshop.',
    'We do not publish fixed sponsorship prices. The format and benefits are agreed separately for each campaign or workshop.',
    '我们没有公布固定的赞助价格。合作形式与权益将按每个项目或工作坊单独商定。'
  ),
  impactTitle: T('Những gì tụi mình đã làm được', 'What we have done so far', '我们已经做成的事'),
  impactNote: T(
    'Chỉ gồm các con số có trong ấn phẩm và bài tổng kết trên Fanpage của câu lạc bộ. Chưa có số liệu thì tụi mình để trống, không ước chừng.',
    'Only figures that appear in the club’s publications and Fanpage wrap-up posts. Where a figure is missing we leave it out rather than guess.',
    '仅包含社团出版物和粉丝专页总结帖中出现过的数字。没有数据的地方我们宁可留空，也不估算。'
  ),
  mediaKitUrl: '',
  contactTitle: T('Liên hệ', 'Contact', '联系我们'),
  contactNote: T(
    'Điền biểu mẫu bên dưới hoặc nhắn Fanpage IGNISIA PTNK. Ban Điều hành sẽ liên hệ lại qua email hoặc số điện thoại bạn để lại.',
    'Fill in the form below or message the IGNISIA PTNK Fanpage. The Executive Board will get back to you by the email or phone number you leave.',
    '请填写下方表单或给 IGNISIA PTNK 粉丝专页留言。执行委员会会通过您留下的邮箱或电话联系您。'
  ),
};

const otherEntries = [
  {
    key: 'recruit',
    group: 'recruit',
    label: T('Đơn tuyển thành viên', 'Recruitment form', '招新表'),
    hint: T('Bật "open" để hiện nút đăng ký. Khi tắt, web hiện câu thông báo chưa mở đơn.', 'Turn “open” on to show the apply button. When off, the site shows the closed notice.', '开启“open”即显示报名按钮；关闭时显示未开放提示。'),
    base: RECRUIT_DEFAULT,
  },
  {
    key: 'site.banner',
    group: 'site',
    label: T('Thanh thông báo đầu trang', 'Top announcement bar', '顶部公告条'),
    hint: T('Dùng cho tin quan trọng (vd chiến dịch sắp đóng). Bật "on" để hiện.', 'For important news (e.g. a campaign about to close). Turn “on” to show it.', '用于重要消息（如项目即将截止）。开启“on”即显示。'),
    base: SITE_BANNER_DEFAULT,
  },
  {
    key: 'site.maintenance',
    group: 'site',
    label: T('Chế độ bảo trì', 'Maintenance mode', '维护模式'),
    hint: T('Bật "on" thì khách thấy màn hình bảo trì. Ban Điều hành vẫn vào sửa được.', 'With “on”, visitors see a maintenance screen. Admins can still get in.', '开启“on”后访客看到维护页面，管理员仍可进入。'),
    base: SITE_MAINTENANCE_DEFAULT,
  },
  {
    key: 'site.contact',
    group: 'site',
    label: T('Liên hệ của CLB', 'Club contact', '社团联系方式'),
    hint: T('Email liên hệ mới của CLB (để trống thì dùng email trong cấu hình).', 'The club’s new contact email (leave empty to use the configured one).', '社团新的联系邮箱（留空则使用配置中的邮箱）。'),
    base: SITE_CONTACT_DEFAULT,
  },
  {
    key: 'home.manual',
    group: 'home',
    label: T('Số liệu lịch sử nhập tay', 'Manual historical figures', '手动录入的历史数据'),
    hint: T('Số này được CỘNG thêm vào số tự tính từ sao kê, dùng cho thời gian trước khi có web.', 'Added on top of the figures computed from the ledger, for the time before the site existed.', '会累加到根据账目自动计算的数字上，用于网站上线之前的时期。'),
    base: HOME_MANUAL_DEFAULT,
  },
  {
    key: 'social.stats',
    group: 'home',
    label: T('Số người theo dõi Fanpage / TikTok', 'Fanpage / TikTok followers', '粉丝专页 / TikTok 关注数'),
    hint: T('Nhập tay số người theo dõi và ngày cập nhật (YYYY-MM-DD).', 'Enter followers by hand with the update date (YYYY-MM-DD).', '手动填写关注人数及更新日期（YYYY-MM-DD）。'),
    base: SOCIAL_STATS,
  },
  {
    key: 'sponsor.page',
    group: 'sponsor',
    label: T('Trang Dành cho nhà tài trợ', 'Sponsor page', '赞助商页面'),
    hint: T('Chỉ tóm tắt các hình thức đồng hành, không nêu tên công ty.', 'Summarises the ways to partner; no company names.', '仅概述合作方式，不列公司名称。'),
    base: SPONSOR_PAGE_DEFAULT,
  },
];

export const CONTENT_SECTIONS = [...otherEntries.filter((e) => e.group === 'recruit'), ...introEntries, ...otherEntries.filter((e) => e.group !== 'recruit')];

const BY_KEY = new Map(CONTENT_SECTIONS.map((s) => [s.key, s]));
export function getSection(key) {
  return BY_KEY.get(key) || null;
}

/** Khuôn cho mục MỚI trong các mảng đang rỗng (không suy ra được từ phần tử đầu). */
export const ARRAY_TEMPLATES = {
  'sponsor.page.tiers': SPONSOR_PAGE_DEFAULT.tiers[0],
};
