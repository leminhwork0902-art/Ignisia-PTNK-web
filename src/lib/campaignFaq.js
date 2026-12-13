/*
 * Hỏi đáp riêng của từng chiến dịch, soạn từ dữ liệu chiến dịch (mã, hạn, mục tiêu, có hồ sơ nghiệm thu hay chưa).
 * Không hứa điều gì ngoài dữ liệu đang có. Thuần JS để kiểm thử được.
 * `tr(vi, en, zh)` chọn chữ theo ngôn ngữ đang bật.
 */
import { formatVnd } from './format.js';

/**
 * @param {{ campaign: object, tr: Function, isEnded: boolean, isCompanion: boolean, hasReport: boolean, hasExpenseBreakdown?: boolean, clubName?: string }} p
 * @returns {{ id: string, q: string, a: string }[]}
 */
export function buildCampaignFaq({ campaign, tr, isEnded, isCompanion, hasReport, hasExpenseBreakdown = false, clubName = 'IGNISIA' }) {
  const code = String((campaign && campaign.code) || '').trim();
  const goal = Number(campaign && campaign.goal) || 0;
  const days = Number(campaign && campaign.daysLeft) || 0;
  const items = [];

  // 1. Cách ủng hộ
  if (isCompanion) {
    items.push({
      id: 'how',
      q: tr('Hoạt động này có nhận tiền ủng hộ không?', 'Does this activity accept donations?', '这个活动接受捐款吗？'),
      a: tr(
        `Không. Đây là hoạt động ${clubName} đồng hành truyền thông, không mở mã QR quyên góp. Bạn có thể ủng hộ các chiến dịch đang mở ở trang Chiến dịch.`,
        `No. ${clubName} supports this one through communications and does not open a donation QR. You can give to the open campaigns on the Campaigns page.`,
        `不接受。这是 ${clubName} 协助宣传的活动，没有开放捐款二维码。你可以在“项目”页面支持正在进行的项目。`
      ),
    });
  } else if (isEnded) {
    items.push({
      id: 'how',
      q: tr('Chiến dịch đã kết thúc, tôi còn ủng hộ được không?', 'The campaign has ended. Can I still give?', '项目已结束，还能捐款吗？'),
      a: tr(
        'Chiến dịch này đã đóng chuyển khoản. Bạn xem các chiến dịch đang mở ở trang Chiến dịch. Số liệu đã chốt và hồ sơ tổng kết nằm ở tab Sao kê và Cập nhật.',
        'Transfers for this campaign are closed. See the open campaigns on the Campaigns page. The final figures and wrap-up are in the Statement and Updates tabs.',
        '该项目已关闭转账。请在“项目”页面查看正在进行的项目。最终数据和总结在“流水”和“动态”标签中。'
      ),
    });
  } else {
    items.push({
      id: 'how',
      q: tr('Tôi ủng hộ bằng cách nào?', 'How do I give?', '我该如何捐款？'),
      a: tr(
        `Bấm nút Ủng hộ để xem mã QR và thông tin chuyển khoản. Trong nội dung chuyển khoản, bạn ghi mã ${code} cùng họ tên của mình để sao kê xếp đúng chiến dịch.`,
        `Press Give to see the QR code and transfer details. In the transfer message, write the code ${code} and your name so the statement files it under the right campaign.`,
        `点击“支持”查看二维码和转账信息。转账备注请写上代码 ${code} 和你的姓名，流水才会归到正确的项目。`
      ),
    });
  }

  // 2. Mục tiêu và thời hạn
  if (!isCompanion && goal > 0) {
    items.push({
      id: 'goal',
      q: tr('Mục tiêu và thời hạn của chiến dịch là gì?', 'What are the goal and the deadline?', '项目的目标和截止时间是什么？'),
      a: isEnded
        ? tr(
            `Mục tiêu là ${formatVnd(goal, 'vi')}. Chiến dịch đã được tổng kết.`,
            `The goal was ${formatVnd(goal, 'en')}. The campaign has been wrapped up.`,
            `目标为 ${formatVnd(goal, 'zh')}。项目已完成总结。`
          )
        : tr(
            `Mục tiêu là ${formatVnd(goal, 'vi')}, còn ${days} ngày. Số đã đạt được lấy từ sao kê, không phải con số tự nhập.`,
            `The goal is ${formatVnd(goal, 'en')} with ${days} days left. The amount raised comes from the statement, not a typed-in number.`,
            `目标为 ${formatVnd(goal, 'zh')}，还剩 ${days} 天。已筹金额来自流水，不是手动填写的数字。`
          ),
    });
  }

  // 3. Tiền dùng vào đâu
  if (!isCompanion) {
    const where = [];
    where.push(tr('tab Sao kê (từng khoản thu và chi)', 'the Statement tab (every gift and expense)', '“流水”标签（每一笔收入和支出）'));
    if (hasExpenseBreakdown) where.push(tr('phần cơ cấu chi trong tab Câu chuyện', 'the expense breakdown in the Story tab', '“故事”标签中的支出构成'));
    if (hasReport) where.push(tr('hồ sơ nghiệm thu trong tab Cập nhật', 'the handover report in the Updates tab', '“动态”标签中的验收资料'));
    const joined = where.join(tr(', ', ', ', '、'));
    items.push({
      id: 'where',
      q: tr('Tiền được dùng vào đâu và kiểm tra ở đâu?', 'Where does the money go and where can I check?', '款项用在哪里，在哪里可以查看？'),
      a: tr(
        `Bạn xem ở ${joined}. Khoản chi có chứng từ thì có liên kết mở được.`,
        `Check ${joined}. Expenses with a receipt have a link you can open.`,
        `请查看${joined}。有凭证的支出附有可打开的链接。`
      ),
    });
  }

  // 4. Chuyển rồi chưa thấy
  if (!isCompanion) {
    items.push({
      id: 'late',
      q: tr('Tôi vừa chuyển khoản mà chưa thấy trên sao kê?', 'I just transferred but cannot see it yet?', '我刚转账，流水里还没看到？'),
      a: tr(
        'Sao kê cập nhật mỗi 15 phút nhưng cần người phụ trách ghi vào Google Sheets nên có thể chậm một lúc. Bạn thử ô “Giao dịch của tôi” ở tab Sao kê. Hơn 1 ngày vẫn chưa thấy thì nhắn Fanpage kèm thời gian và số tiền.',
        'The statement updates every 15 minutes but depends on the treasurer recording it in Google Sheets, so there can be a delay. Try the “My gift” box in the Statement tab. If it is still missing after a day, message the Fanpage with the time and amount.',
        '流水每 15 分钟更新一次，但需要负责人先录入 Google 表格，可能有延迟。请试试“流水”标签里的“我的捐赠”查询。超过一天仍未显示，请给粉丝专页留言并附上时间和金额。'
      ),
    });
    items.push({
      id: 'card',
      q: tr('Làm sao lấy thiệp cảm ơn?', 'How do I get a thank-you card?', '如何获得感谢卡？'),
      a: tr(
        'Vào tab Sao kê, gõ mã nội dung chuyển khoản hoặc số tham chiếu vào ô “Giao dịch của tôi”, rồi bấm Tải thiệp. Không cần đăng nhập. Thiệp mặc định không in số tiền.',
        'Open the Statement tab, type your transfer message code or reference number in the “My gift” box and press Download card. No sign-in needed. The card does not print the amount unless you tick it.',
        '打开“流水”标签，在“我的捐赠”框中输入转账备注代码或参考号，然后点击下载卡片。无需登录。卡片默认不显示金额。'
      ),
    });
  }

  // 5. Tham gia ngoài tiền
  items.push({
    id: 'join',
    q: tr('Tôi muốn đi tình nguyện hoặc gửi ảnh thì làm sao?', 'How can I volunteer or send photos?', '我想参加志愿或投稿照片，该怎么做？'),
    a: tr(
      'Khung Tình nguyện viên và Gửi ảnh nằm ở cột bên phải (trên điện thoại thì nằm bên dưới). Bạn cần đăng nhập để đăng ký tình nguyện.',
      'The Volunteer and Send photos boxes sit in the right-hand column (below the story on a phone). You need to sign in to volunteer.',
      '“志愿者”和“投稿照片”在右侧栏（手机上位于下方）。报名志愿需要先登录。'
    ),
  });

  // 6. Hỏi thêm
  items.push({
    id: 'more',
    q: tr('Tôi muốn hỏi thêm thì liên hệ ai?', 'Who do I contact with more questions?', '还有问题，可以联系谁？'),
    a: tr(
      'Bạn nhắn Fanpage hoặc gửi email cho CLB bằng hai liên kết bên dưới, hoặc hỏi Bé Lửa ở trang chủ. Tụi mình không đăng số điện thoại cá nhân của thành viên.',
      'Message the Fanpage or email the club with the two links below, or ask Bé Lửa on the home page. We do not publish members’ personal phone numbers.',
      '你可以通过下方两个链接给粉丝专页留言或发邮件，也可以在首页向 Bé Lửa 提问。我们不公开成员的个人电话号码。'
    ),
  });

  return items;
}
