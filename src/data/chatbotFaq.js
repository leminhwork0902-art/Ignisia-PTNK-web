/*
 * Kho câu hỏi thường gặp của Bé Lửa (3 ngôn ngữ vi / en / zh).
 *
 * Câu hỏi nào khớp đúng MỘT mục dưới đây thì Bé Lửa trả lời ngay trên trình duyệt, không gọi AI (không tốn lượt Groq,
 * không sai số liệu). Câu hỏi gộp nhiều ý, câu hỏi dài, câu nhắc đến một chiến dịch cụ thể thì để AI trả lời.
 *
 * Mỗi mục gồm:
 *   id      tên mục (dùng trong kiểm thử).
 *   match   danh sách "nhóm từ khóa". Câu hỏi khớp mục này khi MỖI nhóm có ít nhất một từ xuất hiện (và trong nhóm
 *           có ít nhất một từ). Từ viết thường, KHÔNG dấu, gộp cả tiếng Việt / Anh / Trung. Thêm * ở cuối để khớp đầu từ.
 *           Cẩn thận với từ ngắn: "ban" cũng là "bạn" khi bỏ dấu, nên dùng cụm như "cac ban", "phong ban".
 *   maxLen  độ dài tối đa của câu hỏi (ký tự) để mục này áp dụng (tùy chọn).
 *   answer  hàm (ngôn ngữ, ngữ cảnh) trả về chữ. Ngữ cảnh: { clubConfig, stats, campaigns }.
 *
 * Muốn thêm câu hỏi mới: thêm một mục vào FAQ_ENTRIES, có đủ vi/en/zh, rồi chạy `npm test`.
 */
import { CLUB_CONFIG } from './clubConfig.js';
import { INTRO, RECRUIT_DEFAULT } from './introContent.js';
import { formatVnd, hasTerm, mentionsCampaign, normalizeText, pickLang } from '../lib/chatText.js';

/**
 * Câu trả lời dự phòng khi máy chủ không phản hồi hoặc đã hết lượt trong ngày (dùng trong IgnisiaChatbot.jsx).
 * Viết sẵn đủ vi/en/zh vì đây là chuỗi ghép từ dữ liệu, bộ dịch giao diện không dịch được.
 */
export const FALLBACK_REPLIES = {
  vi: {
    donate: ({ owner, account }) =>
      `Cảm ơn bạn đã muốn ủng hộ! 🧡 Bấm nút "Ủng hộ ngay" trên web để quét mã VietQR của quỹ nhóm MoMo:\n• Chủ tài khoản: ${owner}\n• Mã quỹ/STK: ${account}\n• Nội dung chuyển khoản: IGNISIA UNG HO QUYCHUNG`,
    ledger: ({ name, totalIn, totalOut, balance }) =>
      `Số liệu công khai ở mục "Sao kê" của ${name} hiện ghi nhận:\n• Tổng thu: ${totalIn}\n• Tổng chi: ${totalOut}\n• Số dư: ${balance}`,
    campaigns: ({ count, titles }) =>
      `Hiện trên web có ${count} chiến dịch: ${titles}. Bạn vào mục Chiến dịch để xem chi tiết nhé.`,
    noCampaigns:
      'Ban Điều Hành đang cập nhật danh sách chiến dịch mới. Bạn có thể theo dõi fanpage, hoặc ủng hộ trước vào quỹ chung IGNISIA qua VietQR.',
    fallback: ({ name }) =>
      `Cảm ơn bạn đã nhắn cho Bé Lửa! Bạn có thể xem mục Sao kê và Chiến dịch trên web của ${name}, hoặc nhắn thẳng fanpage IGNISIA PTNK để được trả lời chi tiết hơn.`,
  },
  en: {
    donate: ({ owner, account }) =>
      `Thank you for wanting to donate! 🧡 Press the "Donate now" button on the site to scan the VietQR code of the MoMo group fund:\n• Account holder: ${owner}\n• Fund code/account no.: ${account}\n• Transfer note: IGNISIA UNG HO QUYCHUNG`,
    ledger: ({ name, totalIn, totalOut, balance }) =>
      `The public "Statement" page of ${name} currently shows:\n• Total income: ${totalIn}\n• Total spent: ${totalOut}\n• Balance: ${balance}`,
    campaigns: ({ count, titles }) =>
      `There are ${count} campaigns on the site right now: ${titles}. Open the Campaigns section for details.`,
    noCampaigns:
      'The club board is still updating the list of new campaigns. You can follow the fanpage, or donate to the general IGNISIA fund through VietQR in the meantime.',
    fallback: ({ name }) =>
      `Thanks for messaging Little Flame! You can check the Statement and Campaigns sections on the ${name} site, or message the IGNISIA PTNK fanpage directly for a more detailed answer.`,
  },
  zh: {
    donate: ({ owner, account }) =>
      `感谢您愿意捐款！🧡 请点击网站上的“立即捐款”按钮，扫描 MoMo 小组基金的 VietQR 二维码：\n• 账户持有人：${owner}\n• 基金代码/账号：${account}\n• 转账备注：IGNISIA UNG HO QUYCHUNG`,
    ledger: ({ name, totalIn, totalOut, balance }) =>
      `${name} 的公开“收支明细”页面目前显示：\n• 收入总额：${totalIn}\n• 支出总额：${totalOut}\n• 余额：${balance}`,
    campaigns: ({ count, titles }) =>
      `网站上目前有 ${count} 个项目：${titles}。请打开“项目”栏目查看详情。`,
    noCampaigns:
      '理事会正在更新新项目列表。您可以关注粉丝页，或先通过 VietQR 捐给 IGNISIA 总基金。',
    fallback: ({ name }) =>
      `感谢您联系小火苗！您可以查看 ${name} 网站上的“收支明细”和“项目”栏目，或直接给 IGNISIA PTNK 粉丝页留言，获得更详细的回答。`,
  },
};

const T = (vi, en, zh) => ({ vi, en, zh });

/** Ba nút gợi ý nhanh trong khung chat. Cả ba đều thuộc kho FAQ bên dưới nên trả lời ngay, không gọi AI (có kiểm thử). */
export const QUICK_PROMPTS = {
  vi: ['Cách quyên góp qua VietQR?', 'Số dư quỹ hiện tại?', 'Xem sao kê ở đâu?'],
  en: ['How do I donate via VietQR?', 'What is the current fund balance?', 'Where can I see the statement?'],
  zh: ['如何通过 VietQR 捐款？', '目前的基金余额是多少？', '在哪里查看收支明细？'],
};

const GREETING = T(
  'Chào bạn! Mình là Bé Lửa của IGNISIA PTNK 🔥 Bạn muốn hỏi về cách quyên góp qua VietQR, sao kê thu chi hay hoạt động của câu lạc bộ?',
  'Hi there! I am Little Flame, the assistant of IGNISIA PTNK 🔥 Would you like to ask about donating through VietQR, the income and expense statement, or the club activities?',
  '你好！我是 IGNISIA PTNK 的小火苗 🔥 你想了解 VietQR 捐款方式、收支明细，还是社团活动呢？'
);

const THANKS = T(
  'Không có gì nha! 🧡 Cần hỏi thêm về IGNISIA thì cứ nhắn Bé Lửa nhé.',
  "You're welcome! 🧡 Message Little Flame any time you want to know more about IGNISIA.",
  '不客气！🧡 想了解更多 IGNISIA 的信息，随时找小火苗哦。'
);

const ABOUT_BOT = T(
  'Mình là Bé Lửa, trợ lý AI của IGNISIA PTNK 🔥 Mình trả lời về cách quyên góp, sao kê thu chi, chiến dịch, lịch hoạt động, nhân sự và cách liên hệ, dựa trên thông tin đang có trên website. Điều gì mình chưa biết thì mình sẽ nói thẳng và mời bạn nhắn fanpage nhé.',
  'I am Little Flame, the AI assistant of IGNISIA PTNK 🔥 I answer questions about donating, the income and expense statement, campaigns, the activity schedule, members and how to contact us, based on what is on the website. If I do not know something I will say so and point you to our fanpage.',
  '我是小火苗，IGNISIA PTNK 的 AI 助手 🔥 我根据网站上现有的信息，回答关于捐款方式、收支明细、项目、活动日程、成员和联系方式的问题。我不知道的内容会直接告诉你，并请你联系粉丝页。'
);

function copyOf(lang) {
  return FALLBACK_REPLIES[lang] || FALLBACK_REPLIES.vi;
}

function accountOf(ctx) {
  const cfg = ctx.clubConfig || CLUB_CONFIG;
  const f = cfg.fundAccount || CLUB_CONFIG.fundAccount;
  return { owner: f.owner, account: f.accountNumber, name: cfg.name || CLUB_CONFIG.name };
}

const DONATE_EXTRA = T(
  '\n• Ủng hộ riêng cho một chiến dịch: ghi IGNISIA UNG HO + mã chiến dịch (xem mã ở mục Chiến dịch).',
  '\n• To support one specific campaign: write IGNISIA UNG HO + the campaign code (see the code in the Campaigns section).',
  '\n• 若要支持某个具体项目：备注写 IGNISIA UNG HO + 项目代码（项目代码见“项目”栏目）。'
);

const LEDGER_NOTE = T(
  '\nSố liệu lấy từ Google Sheets của câu lạc bộ, cập nhật lên web mỗi 15 phút. Bạn mở mục "Sao kê" để xem từng giao dịch.',
  '\nThe figures come from the club\'s Google Sheets and reach the site every 15 minutes. Open the "Statement" section to see every transaction.',
  '\n数据来自社团的 Google Sheets，每 15 分钟更新到网站。打开“收支明细”栏目可查看每一笔交易。'
);

const LEDGER_NO_STATS = T(
  'Bạn mở mục "Sao kê" trên web để xem tổng thu, tổng chi, số dư và từng giao dịch. Số liệu lấy từ Google Sheets của câu lạc bộ và cập nhật lên web mỗi 15 phút.',
  'Open the "Statement" section on the site to see total income, total spent, the balance and every transaction. The figures come from the club\'s Google Sheets and reach the site every 15 minutes.',
  '请打开网站上的“收支明细”栏目查看收入总额、支出总额、余额和每一笔交易。数据来自社团的 Google Sheets，每 15 分钟更新到网站。'
);

function contactAnswer(lang, ctx) {
  const cfg = ctx.clubConfig || CLUB_CONFIG;
  const s = { ...CLUB_CONFIG.socials, ...(cfg.socials || {}) };
  const contacts = Array.isArray(cfg.executiveContacts) && cfg.executiveContacts.length
    ? cfg.executiveContacts
    : CLUB_CONFIG.executiveContacts || [];
  const head = pickLang(
    T('Bạn có thể liên hệ IGNISIA PTNK qua:', 'You can reach IGNISIA PTNK through:', '你可以通过以下方式联系 IGNISIA PTNK：'),
    lang
  );
  const execTitle = pickLang(
    T('Đầu mối Ban Điều Hành:', 'Executive Board contacts:', '执行委员会联系人：'),
    lang
  );
  const lines = [
    s.facebook && `• Fanpage Facebook: ${s.facebook}`,
    s.email && `• Email: ${s.email}`,
    s.tiktok && `• TikTok: ${s.tiktok}`,
    s.instagram && `• Instagram: ${s.instagram}`,
    s.instagramHandmade && `• Instagram Handmade: ${s.instagramHandmade}`,
    ...(contacts.length
      ? [execTitle, ...contacts.map((p) => `• ${p.name}${p.role ? ` (${p.role})` : ''}: ${p.phone}`)]
      : []),
  ].filter(Boolean);
  return [head, ...lines].join('\n');
}

function safeHttps(u) {
  const t = String(u || '').trim();
  return /^https:\/\/[^\s]+$/.test(t) ? t : '';
}

// Tình trạng tuyển thành viên lấy từ nội dung động `recruit` (ctx.recruit); mặc định ĐÓNG cho tới khi Ban Điều hành bật.
function joinAnswer(lang, ctx = {}) {
  const r = { ...RECRUIT_DEFAULT, ...(ctx.recruit && typeof ctx.recruit === 'object' ? ctx.recruit : {}) };
  const join = (ctx.intro && ctx.intro.join) || INTRO.join;
  const parts = [pickLang(join && join.body, lang)];
  if (r.term) parts.push(pickLang(r.term, lang));
  if (r.open === true && safeHttps(r.formUrl)) {
    parts.push(pickLang(T('Đơn tuyển thành viên đang mở', 'Member applications are open', '招新报名正在进行'), lang) + (r.deadline ? ` (${r.deadline})` : ''));
    parts.push(pickLang(T('Form đăng ký', 'Sign-up form', '报名表'), lang) + `: ${safeHttps(r.formUrl)}`);
  } else {
    parts.push(pickLang(r.closedNote, lang));
  }
  if (safeHttps(r.jdUrl)) {
    parts.push(pickLang(T('Mô tả công việc từng ban', 'Job descriptions for each department', '各部门工作说明'), lang) + `: ${safeHttps(r.jdUrl)}`);
  }
  return parts.filter(Boolean).join('\n');
}

function aboutAnswer(lang) {
  const more = pickLang(
    T('Bạn xem thêm ở mục Giới thiệu trên web nhé.', 'See the About section on the site for more.', '更多内容请见网站的“简介”栏目。'),
    lang
  );
  return `${pickLang(INTRO.lead, lang)}\n\n${more}`;
}

function departmentsAnswer(lang) {
  const title = pickLang(INTRO.departmentsTitle, lang);
  const lines = (INTRO.departments || []).map((d) => `• ${d.name}: ${pickLang(d.body, lang)}`);
  return [title, ...lines].join('\n');
}

function generationsAnswer(lang) {
  const title = pickLang(INTRO.generationsTitle, lang);
  const lines = (INTRO.generations || []).map((g) => `• ${g.name} (${pickLang(g.period, lang)})`);
  const more = pickLang(
    T('Chi tiết từng thế hệ có ở mục Giới thiệu trên web.', 'Details of each generation are in the About section on the site.', '各届的详细内容见网站的“简介”栏目。'),
    lang
  );
  return [title, ...lines, more].join('\n');
}

function campaignsAnswer(lang, ctx) {
  const copy = copyOf(lang);
  const open = (Array.isArray(ctx.campaigns) ? ctx.campaigns : []).filter((c) => c && c.title && Number(c.daysLeft) > 0);
  if (!open.length) return copy.noCampaigns;
  const titles = open
    .slice(0, 6)
    .map((c) => c.title)
    .join(', ');
  return copy.campaigns({ count: open.length, titles });
}

function ledgerAnswer(lang, ctx) {
  const stats = ctx.stats || {};
  const hasData = Number(stats.inCount) + Number(stats.outCount) > 0;
  if (!hasData) return pickLang(LEDGER_NO_STATS, lang);
  const { name } = accountOf(ctx);
  return (
    copyOf(lang).ledger({
      name,
      totalIn: formatVnd(stats.totalIn),
      totalOut: formatVnd(stats.totalOut),
      balance: formatVnd(stats.balance),
    }) + pickLang(LEDGER_NOTE, lang)
  );
}

export const FAQ_ENTRIES = [
  {
    id: 'greeting',
    match: [['xin chao', 'chao ban', 'chao be lua', 'chao', 'hello', 'hi', 'hey', 'alo', '你好', '您好', '嗨']],
    maxLen: 24,
    answer: (lang) => pickLang(GREETING, lang),
  },
  {
    id: 'thanks',
    match: [['cam on', 'thanks', 'thank you', 'thank', '谢谢', '感谢', '多谢']],
    maxLen: 32,
    answer: (lang) => pickLang(THANKS, lang),
  },
  {
    id: 'bot',
    match: [
      ['be lua', 'little flame', '小火苗'],
      ['la ai', 'la gi', 'ten gi', 'lam duoc gi', 'who are', 'what are', 'what can', 'what do', '是谁', '是什么', '能做什么', '做什么'],
    ],
    answer: (lang) => pickLang(ABOUT_BOT, lang),
  },
  {
    id: 'donate',
    match: [
      ['ung ho', 'quyen gop', 'dong gop', 'donat*', 'contribut*', 'chuyen khoan', 'gui tien', '捐', '赞助', '转账', '汇款'],
      [
        'cach', 'lam sao', 'lam the nao', 'the nao', 'o dau', 'qr', 'vietqr', 'stk', 'so tai khoan', 'tai khoan', 'noi dung',
        'how', 'where', 'account', 'syntax', 'transfer note', 'qr code', '怎么', '如何', '哪里', '二维码', '账号', '备注',
      ],
    ],
    answer: (lang, ctx) => {
      const { owner, account } = accountOf(ctx);
      return copyOf(lang).donate({ owner, account }) + pickLang(DONATE_EXTRA, lang);
    },
  },
  {
    id: 'ledger',
    match: [
      [
        'sao ke', 'so du', 'minh bach', 'thu chi', 'tong thu', 'tong chi', 'statement', 'balance', 'ledger', 'transparen*',
        'income', 'expense', '收支', '余额', '明细', '透明', '账目',
      ],
      [
        'hien tai', 'bao nhieu', 'o dau', 'xem', 'cap nhat', 'cach', 'the nao', 'how much', 'where', 'see', 'check', 'current',
        'now', 'update', '多少', '哪里', '查看', '现在', '更新', '怎么',
      ],
    ],
    answer: (lang, ctx) => ledgerAnswer(lang, ctx),
  },
  {
    id: 'campaigns',
    match: [
      ['chien dich', 'du an', 'workshop', 'campaign*', 'projects', '项目', '工作坊'],
      [
        'hien nay', 'hien tai', 'dang', 'co nhung', 'nhung', 'nao', 'danh sach', 'list', 'which', 'what', 'current', 'ongoing',
        'open', 'active', 'now', '有哪些', '哪些', '现在', '正在', '目前',
      ],
    ],
    answer: (lang, ctx) => campaignsAnswer(lang, ctx),
  },
  {
    id: 'join',
    match: [
      ['tham gia', 'gia nhap', 'tuyen', 'dang ky', 'ung tuyen', 'vao clb', 'join', 'recruit*', 'apply', 'sign up', 'membership', 'become a member', '加入', '招新', '报名', '入社'],
      ['clb', 'cau lac bo', 'thanh vien', 'member', 'members', 'club', 'ignisia', 'gen', '社团', '成员', '社'],
    ],
    answer: (lang, ctx) => joinAnswer(lang, ctx),
  },
  {
    id: 'contact',
    match: [
      ['lien he', 'lien lac', 'email', 'mail', 'fanpage', 'sdt', 'so dien thoai', 'contact', 'reach', 'phone', '联系', '邮箱', '粉丝页', '电话'],
      ['o dau', 'la gi', 'the nao', 'nhu the nao', 'lam sao', 'cach', 'link', 'kenh', 'how', 'where', 'what', 'address', 'dia chi', '怎么', '哪里', '链接', '地址'],
    ],
    answer: (lang, ctx) => contactAnswer(lang, ctx),
  },
  {
    id: 'about',
    match: [
      ['ignisia la', 'ignisia ptnk la', 'cau lac bo la', 'clb la', 'gioi thieu ve', 'gioi thieu clb', 'about ignisia', 'what is ignisia', 'who is ignisia', 'ignisia是', '介绍一下'],
    ],
    answer: (lang) => aboutAnswer(lang),
  },
  {
    id: 'departments',
    match: [['cac ban', 'may ban', 'bao nhieu ban', 'nhung ban', 'phong ban', '8 ban', 'ban nao', 'department*', 'how many teams', '部门', '几个部门']],
    answer: (lang) => departmentsAnswer(lang),
  },
  {
    id: 'generations',
    match: [
      ['lich su', 'the he', 'benignity', 'doi ten', 'thanh lap', 'ra doi', 'gen 1', 'gen 2', 'gen 3', 'history', 'generation*', 'founded', 'renamed', 'formerly', '历史', '成立', '改名', '前身'],
    ],
    answer: (lang) => generationsAnswer(lang),
  },
];

/**
 * Tìm câu trả lời trong kho FAQ. Chỉ trả về khi câu hỏi khớp ĐÚNG một mục; hỏi gộp nhiều ý, hỏi dài, hay nhắc đến
 * một chiến dịch cụ thể thì trả về null để AI xử lý.
 * @returns {{id: string, text: string} | null}
 */
export function matchFaq(text, lang = 'vi', ctx = {}) {
  const raw = String(text ?? '').trim();
  if (!raw || raw.length > 140) return null;
  const norm = normalizeText(raw);
  const campaigns = Array.isArray(ctx.campaigns) ? ctx.campaigns : [];
  if (campaigns.some((c) => mentionsCampaign(norm, c))) return null;
  const hits = FAQ_ENTRIES.filter(
    (e) => (!e.maxLen || raw.length <= e.maxLen) && e.match.every((group) => group.length === 0 || group.some((term) => hasTerm(norm, term)))
  );
  if (hits.length !== 1) return null;
  const answer = hits[0].answer(lang, ctx);
  return answer ? { id: hits[0].id, text: answer } : null;
}