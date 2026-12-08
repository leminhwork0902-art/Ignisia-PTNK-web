/* Nhãn dễ hiểu cho các tên trường trong trình sửa nội dung (vi / en / zh). Tên lạ thì hiện nguyên tên trường. */
const L = (vi, en, zh) => ({ vi, en, zh });

const LABELS = {
  eyebrow: L('Dòng nhỏ phía trên', 'Small line above', '上方小字'),
  title: L('Tiêu đề', 'Title', '标题'),
  lead: L('Đoạn mở đầu', 'Opening paragraph', '开头段落'),
  body: L('Nội dung', 'Text', '内容'),
  paragraphs: L('Các đoạn văn', 'Paragraphs', '段落'),
  name: L('Tên', 'Name', '名称'),
  image: L('Ảnh', 'Image', '图片'),
  images: L('Các ảnh', 'Images', '图片集'),
  imageAlt: L('Mô tả ảnh', 'Image description', '图片说明'),
  alt: L('Mô tả ảnh', 'Image description', '图片说明'),
  caption: L('Chú thích', 'Caption', '图注'),
  quote: L('Trích dẫn', 'Quote', '引文'),
  date: L('Thời gian', 'Date', '时间'),
  period: L('Giai đoạn', 'Period', '时期'),
  source: L('Nguồn', 'Source', '来源'),
  facts: L('Con số nổi bật', 'Key figures', '关键数据'),
  value: L('Giá trị', 'Value', '数值'),
  label: L('Nhãn', 'Label', '标签'),
  areas: L('Lĩnh vực', 'Areas', '领域'),
  examples: L('Ví dụ', 'Examples', '示例'),
  youthUnion: L('Đoàn thanh niên', 'Youth Union', '青年团'),
  clubDay: L('Ngày hội CLB', 'Club Day', '社团日'),
  tasks: L('Công việc', 'Tasks', '工作内容'),
  skills: L('Kỹ năng cần có', 'Skills', '所需技能'),
  departments: L('Các ban', 'Departments', '各部门'),
  requirements: L('Yêu cầu', 'Requirements', '要求'),
  requirementsTitle: L('Tên mục yêu cầu', 'Requirements heading', '要求栏标题'),
  benefits: L('Quyền lợi', 'Benefits', '权益'),
  benefitsTitle: L('Tên mục quyền lợi', 'Benefits heading', '权益栏标题'),
  general: L('Yêu cầu và quyền lợi chung', 'General requirements and benefits', '通用要求与权益'),
  term: L('Nhiệm kỳ', 'Term', '任期'),
  note: L('Ghi chú', 'Note', '备注'),
  open: L('Đang mở đơn', 'Applications open', '开放报名'),
  on: L('Đang bật', 'Switched on', '已开启'),
  tone: L('Màu thông báo (info / warning / success)', 'Tone (info / warning / success)', '提示颜色（info / warning / success）'),
  text: L('Nội dung thông báo', 'Message', '公告内容'),
  link: L('Đường dẫn', 'Link', '链接'),
  linkLabel: L('Chữ trên nút', 'Button text', '按钮文字'),
  formUrl: L('Link đơn đăng ký', 'Application form link', '报名表链接'),
  jdUrl: L('Link mô tả công việc', 'Job description link', '工作说明链接'),
  deadline: L('Hạn nộp đơn (YYYY-MM-DD)', 'Deadline (YYYY-MM-DD)', '截止日期（YYYY-MM-DD）'),
  closedNote: L('Câu hiện khi chưa mở đơn', 'Text shown while closed', '未开放时显示的文字'),
  email: L('Email', 'Email', '邮箱'),
  amountIn: L('Tổng thu trước khi có web (đồng)', 'Total received before the site (VND)', '网站上线前的总收入（越南盾）'),
  amountOut: L('Tổng chi trước khi có web (đồng)', 'Total spent before the site (VND)', '网站上线前的总支出（越南盾）'),
  campaigns: L('Số chiến dịch', 'Campaigns', '项目数'),
  people: L('Số người được giúp', 'People helped', '受助人数'),
  meals: L('Số suất ăn', 'Meals', '餐食数'),
  gifts: L('Số phần quà', 'Gifts', '礼品数'),
  asOf: L('Cập nhật đến ngày (YYYY-MM-DD)', 'As of (YYYY-MM-DD)', '更新至（YYYY-MM-DD）'),
  facebook: L('Facebook', 'Facebook', 'Facebook'),
  tiktok: L('TikTok', 'TikTok', 'TikTok'),
  followers: L('Người theo dõi', 'Followers', '关注者'),
  followersApprox: L('Số làm tròn (khoảng)', 'Rounded figure (approx.)', '约数'),
  following: L('Đang theo dõi', 'Following', '关注中'),
  likes: L('Lượt thích', 'Likes', '获赞'),
  likesApprox: L('Lượt thích là số làm tròn', 'Likes is rounded', '获赞为约数'),
  tiers: L('Hình thức đồng hành', 'Ways to partner', '合作方式'),
  transparencyTitle: L('Tên mục minh bạch', 'Transparency heading', '透明栏标题'),
  transparency: L('Nội dung minh bạch', 'Transparency text', '透明说明'),
  contactTitle: L('Tên mục liên hệ', 'Contact heading', '联系栏标题'),
  contactNote: L('Lời mời liên hệ', 'Contact note', '联系说明'),
  heroImage: L('Ảnh đầu trang', 'Header image', '页首图片'),
  id: L('Mã', 'ID', '编号'),
};

export function fieldLabel(key, tr) {
  const l = LABELS[key];
  if (!l) return String(key);
  return tr(l.vi, l.en, l.zh);
}

export function looksLikeImageKey(key) {
  return /^(image|img|photo|logo|avatar|cover)$/i.test(String(key)) || /image$/i.test(String(key));
}

export function looksLikeUrlKey(key) {
  return /(url|link|href)$/i.test(String(key));
}

/** Tên dễ đọc cho một phần tử trong mảng (để thu gọn danh sách): ưu tiên name / title / caption / label. */
export function itemTitle(item, index, lang = 'vi') {
  const pick = (v) => {
    if (typeof v === 'string') return v;
    if (v && typeof v === 'object') return v[lang] || v.vi || v.en || '';
    return '';
  };
  if (item && typeof item === 'object' && !Array.isArray(item)) {
    for (const k of ['name', 'title', 'caption', 'label', 'value', 'alt']) {
      const t = pick(item[k]);
      if (t) return t.length > 60 ? `${t.slice(0, 57)}…` : t;
    }
    return `#${index + 1}`;
  }
  const t = pick(item);
  return t ? (t.length > 60 ? `${t.slice(0, 57)}…` : t) : `#${index + 1}`;
}
