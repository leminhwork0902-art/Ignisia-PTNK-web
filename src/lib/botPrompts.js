/*
 * Gợi ý nhanh của Bé Lửa theo thời điểm, hạn mức hỏi AI và nhận biết "chưa trả lời được".
 * Thuần JS, không React: kiểm thử được trong tests/botPrompts.test.mjs.
 *
 * Mọi gợi ý đều là câu hỏi có sẵn đáp án trong kho FAQ hoặc bộ trả lời nhanh, nên bấm vào là trả lời ngay,
 * không tốn lượt hỏi AI. Bài kiểm thử khẳng định điều này cho mọi tình huống và cả 3 ngôn ngữ.
 */
import { getWorkshopMerchStatus } from './workshopStatus';

export const QUOTA_DEFAULTS = { guest: 15, member: 40 };
export const QUICK_PROMPT_COUNT = 6;

const P = {
  donate: ['Cách quyên góp qua VietQR?', 'How do I donate via VietQR?', '如何通过 VietQR 捐款？'],
  balance: ['Số dư quỹ hiện tại?', 'What is the current fund balance?', '目前的基金余额是多少？'],
  statement: ['Xem sao kê ở đâu?', 'Where can I see the statement?', '在哪里查看收支明细？'],
  openCampaigns: ['Hiện có chiến dịch nào đang mở?', 'Which campaigns are open right now?', '现在有哪些项目在进行？'],
  workshopJoin: ['Làm sao đăng ký tham gia một workshop?', 'How do I sign up for a workshop?', '怎样报名参加工作坊？'],
  calendar: ['Thêm một sự kiện hoặc workshop vào lịch điện thoại thế nào?', 'How do I add an event or workshop to my phone calendar?', '怎样把活动或工作坊加入手机日历？'],
  sessions: ['Workshop có nhiều ca thì thêm vào lịch thế nào?', 'How do I add a workshop that has several sessions to my calendar?', '工作坊有多个场次时怎样加入日历？'],
  recruitOpen: ['Câu lạc bộ đang mở đơn tuyển thành viên không?', 'Is the club recruiting members right now?', '社团现在在招新吗？'],
  recruitHow: ['Làm sao đăng ký tham gia câu lạc bộ?', 'How do I apply to join the club?', '怎样申请加入社团？'],
  map: ['Dùng bản đồ thiện nguyện thế nào?', 'How do I use the charity map?', '怎样使用公益地图？'],
  thankCard: ['Thiệp cảm ơn là gì và tạo ở đâu?', 'What is the thank-you card and where do I make it?', '感谢卡是什么，在哪里生成？'],
  sponsor: ['Tôi để lại lời nhắn hợp tác cho câu lạc bộ ở đâu?', 'Where do I leave a partnership message for the club?', '我在哪里给社团留下合作留言？'],
  scam: ['Có người nhắn bảo tôi chuyển tiền vào số tài khoản khác thì sao?', 'Someone messaged me to send money to a different account; what should I do?', '有人让我把钱转到别的账户，该怎么办？'],
};

// Nhãn ngắn hiện trên nút; bấm vào thì gửi câu hỏi đầy đủ ở trên.
const L = {
  donate: ['Ủng hộ qua VietQR', 'Donate by VietQR', 'VietQR 捐款'],
  balance: ['Số dư quỹ', 'Fund balance', '基金余额'],
  statement: ['Xem sao kê', 'Statement', '收支明细'],
  openCampaigns: ['Chiến dịch đang mở', 'Open campaigns', '进行中的项目'],
  workshopJoin: ['Đăng ký workshop', 'Join a workshop', '报名工作坊'],
  calendar: ['Thêm vào lịch', 'Add to calendar', '加入日历'],
  sessions: ['Workshop nhiều ca', 'Several sessions', '多个场次'],
  recruitOpen: ['Đang tuyển không?', 'Recruiting now?', '现在招新吗'],
  recruitHow: ['Cách nộp đơn', 'How to apply', '如何申请'],
  map: ['Bản đồ thiện nguyện', 'Charity map', '公益地图'],
  thankCard: ['Thiệp cảm ơn', 'Thank-you card', '感谢卡'],
  sponsor: ['Hợp tác, tài trợ', 'Partnership', '合作赞助'],
  scam: ['Cảnh giác lừa đảo', 'Scam warning', '谨防诈骗'],
};

const LANG_INDEX = { vi: 0, en: 1, zh: 2 };
export const PROMPT_IDS = Object.keys(P);

/** Nội dung một gợi ý theo ngôn ngữ (dùng cho kiểm thử). */
export function promptText(id, lang = 'vi') {
  const row = P[id];
  return row ? row[LANG_INDEX[lang] ?? 0] : '';
}

const isWorkshopLike = (c) =>
  c && (c.itemType === 'workshop' || c.itemType === 'merch_workshop' || /workshop/i.test(`${c.category || ''} ${c.title || ''}`));

/**
 * Chọn đúng 6 gợi ý theo tình hình hiện tại:
 *  - luôn có cách ủng hộ và số dư quỹ;
 *  - có workshop đang mở (còn vé hoặc Early Bird) thì thêm cách đăng ký và cách thêm vào lịch;
 *  - đang tuyển thành viên thì hỏi cách nộp đơn, chưa tuyển thì hỏi có đang tuyển không;
 *  - phần còn lại lấy từ các câu hay hỏi về sao kê, bản đồ, thiệp cảm ơn, tài trợ và cảnh báo lừa đảo.
 */
export function pickPromptIds({ campaigns = [], recruit = null, today } = {}) {
  const ids = ['donate', 'balance'];
  const list = Array.isArray(campaigns) ? campaigns : [];
  const openWorkshops = list.filter((c) => {
    if (!isWorkshopLike(c)) return false;
    const st = getWorkshopMerchStatus(c, today);
    return st && st.canRegister;
  });
  const anyOpenCampaign = list.some((c) => !isWorkshopLike(c) && getWorkshopMerchStatus(c, today)?.code !== 'closed');
  if (openWorkshops.length) ids.push('workshopJoin', 'calendar');
  else if (anyOpenCampaign) ids.push('openCampaigns');
  ids.push(recruit && recruit.open === true ? 'recruitHow' : 'recruitOpen');
  ['statement', 'map', 'thankCard', 'sponsor', 'scam', 'openCampaigns', 'sessions'].forEach((id) => {
    if (ids.length < QUICK_PROMPT_COUNT && !ids.includes(id)) ids.push(id);
  });
  return ids.slice(0, QUICK_PROMPT_COUNT);
}

/** Nhãn ngắn của một gợi ý theo ngôn ngữ. */
export function promptLabel(id, lang = 'vi') {
  const row = L[id];
  return row ? row[LANG_INDEX[lang] ?? 0] : '';
}

export function buildQuickPrompts(lang, ctx = {}) {
  return pickPromptIds(ctx).map((id) => ({ id, label: promptLabel(id, lang), text: promptText(id, lang) }));
}

/**
 * Dòng hiển thị hạn mức ở chân khung chat. `quota` = { used, limit, member } do máy chủ báo, hoặc null khi chưa biết.
 * Chưa biết thì nói mức mặc định, để người dùng biết trước giới hạn thay vì chờ tới lúc bị chặn.
 */
export function quotaLine(quota, tr) {
  if (quota && Number(quota.limit) > 0) {
    const left = Math.max(0, quota.limit - (Number(quota.used) || 0));
    return tr(
      `Còn ${left}/${quota.limit} lượt hỏi AI hôm nay`,
      `${left}/${quota.limit} AI questions left today`,
      `今天还剩 ${left}/${quota.limit} 次 AI 提问`
    );
  }
  const { guest, member } = QUOTA_DEFAULTS;
  return tr(
    `Mỗi ngày hỏi AI tối đa ${guest} lượt (thành viên ${member} lượt)`,
    `Up to ${guest} AI questions a day (${member} for members)`,
    `每天最多 ${guest} 次 AI 提问（成员 ${member} 次）`
  );
}

const UNANSWERED = [
  /chưa có thông tin|không có thông tin|chưa có dữ liệu|mình chưa biết|mình chưa rõ|chưa thể xác nhận|không chắc/i,
  /(do not|don't|do n't) (currently )?have (that |this |any |enough )?(information|details|data)|i('m| am) not sure|not (yet )?(available|listed) (on|in)/i,
  /没有(相关|这方面的|具体)?(信息|资料|数据)|暂时没有|不确定|我不清楚|无法确认/,
];

/** Câu trả lời của AI có thừa nhận "mình chưa có thông tin" không? Khi đó nên mời người dùng gửi câu hỏi cho CLB. */
export function looksUnanswered(text) {
  const t = String(text || '');
  return UNANSWERED.some((re) => re.test(t));
}
