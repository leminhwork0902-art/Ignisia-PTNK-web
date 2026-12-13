// Bộ thử 120 câu hỏi (40 chủ đề x 3 ngôn ngữ) cho tầng hỏi đáp của Bé Lửa.
// Câu hỏi viết theo cách người thật hay hỏi (không chép nguyên văn câu FAQ). Mỗi câu phải:
//   - hoặc được trả lời thẳng đúng mục (direct), hoặc mục đúng nằm trong 3 gợi ý đầu (candidates);
//   - KHÔNG BAO GIỜ bị trả lời thẳng bằng một mục sai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAQ_SEED } from '../src/data/faqSeed';
import { createFaqEngine, visibleFaq } from '../src/lib/faqEngine';

// [các id chấp nhận, VI, EN, ZH]
const CASES = [
  [['don-how'], 'Mình muốn ủng hộ thì làm thế nào?', 'How can I support the club with a donation?', '我想捐款应该怎么做？'],
  [['don-ledger-late'], 'Chuyển khoản xong mà chưa thấy trên sao kê', 'I transferred money but it is not on the statement yet', '我已经转账了，但收支明细里还没有显示'],
  [['don-tax'], 'Ủng hộ có xuất hóa đơn đỏ không?', 'Can I get a tax invoice for my donation?', '捐款可以开发票或抵税吗？'],
  [['don-anonymous', 'mem-hide-name'], 'Mình muốn ủng hộ ẩn danh được không?', 'Can I donate anonymously?', '我可以匿名捐款吗？'],
  [['don-safe', 'web-official', 'don-account-type'], 'Làm sao biết số tài khoản này là chính thức?', 'How do I know this account number is the official one?', '怎么确认这个账号是官方账号？'],
  [['don-refund'], 'Lỡ chuyển nhầm tiền thì lấy lại được không?', 'I sent money by mistake. Can I get a refund?', '转错钱了可以退款吗？'],
  [['don-spend'], 'Tiền quyên góp được dùng vào việc gì?', 'What is the donated money spent on?', '捐款的钱用在哪些地方？'],
  [['don-spend-limit'], 'Câu lạc bộ có giữ lại phần trăm nào của tiền ủng hộ không?', 'Does the club keep a percentage of donations?', '社团会从捐款中扣留一定比例吗？'],
  [['rec-open', 'rec-follow-fanpage', 'rec-deadline'], 'Khi nào câu lạc bộ mở đơn tuyển thành viên vậy?', 'When does the club open member recruitment?', '社团什么时候开放招募成员？'],
  [['rec-student-ok'], 'Học sinh trường khác có vào câu lạc bộ được không?', 'Can students from other schools join the club?', '其他学校的学生可以加入社团吗？'],
  [['rec-hours'], 'Mỗi tuần mình mất bao nhiêu giờ cho câu lạc bộ?', 'How many hours per week does the club take?', '每周要为社团投入多少小时？'],
  [['rec-experience'], 'Chưa từng làm thiện nguyện thì có vào được không?', 'I have never done volunteering. Can I still join?', '我没有做过志愿活动，也能加入吗？'],
  [['jd-content-tasks'], 'Ban Content làm những việc gì?', 'What does the Content department do?', '内容部（Content）负责哪些工作？'],
  [['rec-like-design', 'jd-design-tasks', 'jd-photo-tasks'], 'Mình thích thiết kế thì nên vào ban nào?', 'I like design. Which department should I join?', '我喜欢设计，应该加入哪个部门？'],
  [['jd-hr-skills'], 'Vào ban nhân sự cần kỹ năng gì?', 'What skills do I need for the HR department?', '加入人事部（HR-ER）需要什么技能？'],
  [['acc-forgot'], 'Quên mật khẩu thì phải làm sao?', 'I forgot my password. What should I do?', '忘记密码怎么办？'],
  [['acc-otp-missing'], 'Mình không nhận được mã OTP', 'I am not receiving the OTP code', '我收不到验证码（OTP）'],
  [['acc-delete'], 'Muốn xóa tài khoản thì làm thế nào?', 'How do I delete my account?', '我想删除账号，怎么操作？'],
  [['web-install'], 'Cài web này lên điện thoại như một ứng dụng được không?', 'Can I install this website as an app on my phone?', '可以把这个网站安装成手机应用吗？'],
  [['web-push', 'web-subscribe'], 'Bật thông báo đẩy như thế nào?', 'How do I turn on push notifications?', '怎么开启推送通知？'],
  [['web-dark'], 'Web có chế độ tối không?', 'Does the website have a dark mode?', '网站有深色模式吗？'],
  [['web-language', 'web-languages-count'], 'Đổi sang tiếng Anh ở đâu?', 'Where do I switch the language to English?', '在哪里切换语言？'],
  [['bot-who', 'bot-human'], 'Bé Lửa là ai vậy?', 'Who is Little Flame?', '小火苗是谁？'],
  [['bot-limit'], 'Một ngày hỏi Bé Lửa được mấy câu?', 'How many questions can I ask Little Flame per day?', '每天可以问小火苗几个问题？'],
  [['camp-cal-how'], 'Cách thêm workshop vào lịch điện thoại', 'How to add a workshop to my phone calendar', '怎么把工作坊添加到手机日历？'],
  [['camp-cal-sessions'], 'Workshop có nhiều ca thì thêm vào lịch thế nào?', 'The workshop has several sessions. How do I add them to my calendar?', '工作坊有多个场次，怎么都加到日历里？'],
  [['camp-map-use', 'camp-map'], 'Bản đồ thiện nguyện dùng như thế nào?', 'How do I use the charity map?', '公益地图怎么使用？'],
  [['camp-map-approx'], 'Vị trí ghim trên bản đồ có chính xác không?', 'Are the pins on the map exact?', '地图上的标记位置准确吗？'],
  [['don-thankcard'], 'Thiệp cảm ơn tạo ở đâu?', 'Where can I make a thank-you card?', '感谢卡在哪里生成？'],
  [['don-company', 'con-partner', 'con-sponsor-form', 'con-sponsor-kinds'], 'Công ty mình muốn tài trợ thì liên hệ thế nào?', 'My company wants to sponsor the club. How do we get in touch?', '我们公司想赞助社团，怎么联系？'],
  [['con-email', 'con-how'], 'Email của câu lạc bộ là gì?', 'What is the club email address?', '社团的邮箱是什么？'],
  [['about-who-runs'], 'Ai điều hành câu lạc bộ?', 'Who runs the club?', '社团由谁负责运营？'],
  [['about-name-meaning', 'about-ignisia-latin'], 'Tên Ignisia có nghĩa là gì?', 'What does the name Ignisia mean?', 'Ignisia 这个名字是什么意思？'],
  [['about-founded'], 'Câu lạc bộ được thành lập năm nào?', 'When was the club founded?', '社团是哪一年成立的？'],
  [['hist-solace-numbers'], 'Workshop Solace gây quỹ được bao nhiêu tiền?', 'How much money did the Solace workshop raise?', 'Solace 工作坊筹到了多少钱？'],
  [['hist-500-areas'], 'Hoạt động 500 phần ăn phát ở những quận nào?', 'Which districts received meals in the 500 Meals activity?', '“500 份餐”活动在哪些区发放？'],
  [['hist-kimchi', 'hist-kimchi-numbers'], 'Mái ấm Kim Chi là gì?', 'What is Kim Chi Shelter?', '金池之家（Mái ấm Kim Chi）是什么？'],
  [['mem-points-use', 'mem-points-what', 'web-points-login'], 'Điểm đóng góp dùng để làm gì?', 'What are contribution points used for?', '贡献积分有什么用？'],
  [['don-ledger-sync'], 'Sao kê cập nhật bao lâu một lần?', 'How often is the statement updated?', '收支明细多久更新一次？'],
  [['camp-propose'], 'Mình muốn đề xuất một hoạt động mới thì sao?', 'I want to propose a new activity. What should I do?', '我想提议一个新活动，应该怎么做？'],
];

const engine = createFaqEngine(visibleFaq(FAQ_SEED, { member: false }));
const LANGS = ['vi', 'en', 'zh'];

function verdict(query, accepted) {
  const d = engine.decide(query);
  if (d.kind === 'direct') return accepted.includes(d.entry.id) ? 'direct-ok' : `WRONG-DIRECT ${d.entry.id}`;
  if (d.kind === 'candidates' && d.items.slice(0, 3).some((it) => accepted.includes(it.entry.id))) return 'candidate-ok';
  return `MISS (top: ${d.kind === 'candidates' ? d.items.slice(0, 3).map((i) => i.entry.id).join(', ') : 'none'})`;
}

test('bộ thử có đủ 40 chủ đề x 3 ngôn ngữ = 120 câu, và mọi id mong đợi đều tồn tại', () => {
  assert.equal(CASES.length, 40);
  const ids = new Set(FAQ_SEED.map((e) => e.id));
  for (const [accepted, ...qs] of CASES) {
    assert.equal(qs.length, 3);
    accepted.forEach((id) => assert.ok(ids.has(id), `không có mục FAQ ${id}`));
    qs.forEach((q) => assert.ok(q.length > 4));
  }
  assert.equal(CASES.length * 3, 120);
});

for (const [li, lang] of LANGS.entries()) {
  test(`120 câu: ${lang} — không câu nào bị trả lời thẳng sai, và mục đúng nằm trong 3 gợi ý đầu`, () => {
    const bad = [];
    let direct = 0;
    for (const [accepted, ...qs] of CASES) {
      const v = verdict(qs[li], accepted);
      if (v === 'direct-ok') direct += 1;
      if (!/-ok$/.test(v)) bad.push(`${qs[li]} => ${v}`);
    }
    assert.deepEqual(bad, [], `${lang}: ${bad.length}/40 câu chưa đạt\n${bad.join('\n')}`);
    assert.ok(direct >= 0);
  });
}

// Bộ thử thứ hai: 24 chủ đề x 3 ngôn ngữ = 72 câu, viết sau và KHÔNG dùng để chỉnh bí danh (FAQ_ALIASES).
// Đây là con số trung thực về khả năng gặp câu hỏi mới: bắt buộc không câu nào bị trả lời thẳng sai, và tìm đúng mục ở ít nhất 70% số câu.
// Câu không tìm được thì đi tiếp lên tầng AI (không sai, chỉ tốn một lượt hỏi).
const HELD = [
 [['don-how','don-qr-where','don-note'],'Cho mình xin cách quyên góp với','Where can I donate?','我想看看怎么捐款'],
 [['about-transparency-why','don-ledger-where','don-safe'],'Tiền mình chuyển có minh bạch không?','Is the money transparent? Where can I check it?','捐的钱透明吗'],
 [['rec-student-ok'],'Mình học trường khác có tham gia CLB được không ạ','I study at another school. Can I be a member?','我在别的学校，可以参加社团吗'],
 [['rec-how'],'Muốn làm thành viên thì nộp đơn ở đâu','How do I apply to become a member?','怎么申请成为成员'],
 [['jd-design-skills'],'Ban thiết kế cần biết dùng phần mềm gì','Which software skills does the Design team need?','设计部需要会什么软件'],
 [['acc-forgot'],'Quên mất mật khẩu rồi','I lost my password','密码忘了怎么找回'],
 [['web-offline'],'Web này dùng khi không có mạng được không','Does the site work without internet?','没有网络网站还能用吗'],
 [['acc-google'],'Làm sao đăng nhập bằng gmail','Can I sign in with my Google account?','可以用谷歌账号登录吗'],
 [['camp-open'],'Chiến dịch nào đang kêu gọi vậy','Which campaigns are open right now?','现在有哪些项目在募捐'],
 [['camp-workshop-join'],'Workshop đăng ký ở đâu','Where do I register for a workshop?','工作坊怎么报名'],
 [['hist-report'],'CLB có báo cáo sau mỗi chuyến đi không','Do you publish a report after each trip?','每次活动之后会有报告吗'],
 [['camp-drop-off','don-goods'],'Muốn gửi quần áo cũ thì gửi ở đâu','Where do I drop off old clothes?','旧衣服可以送到哪里'],
 [['don-receipt'],'Có biên nhận cho khoản ủng hộ không','Do you issue receipts?','捐款有收据吗'],
 [['rec-no-fee'],'Vào CLB có phải đóng tiền không','Is membership free?','加入社团要交费吗'],
 [['don-pdf'],'Tải báo cáo tài chính dạng PDF được không','Can I download the financial report as a PDF?','可以下载PDF版财务报告吗'],
 [['camp-cal-tz'],'Giờ trong lịch tính theo giờ nào','What time zone are the calendar events in?','日历里的时间是哪个时区'],
 [['acc-2fa-lost'],'Mất điện thoại cài app xác thực thì đăng nhập sao','I lost my authenticator app, how do I log in?','手机丢了，验证器应用也没了怎么登录'],
 [['web-report-bug'],'Phát hiện lỗi trên web thì báo ở đâu','How do I report a bug on the website?','发现网站有错误在哪里反馈'],
 [['web-social-links','con-fanpage'],'Fanpage của CLB ở đâu','Where is the club Facebook page?','社团的粉丝专页在哪里'],
 [['mem-profile-visible'],'Ai xem được trang cá nhân của mình','Who can see my profile?','谁能看到我的个人主页'],
 [['camp-map-legend'],'Màu ghim trên bản đồ có nghĩa gì','What do the pin colors on the map mean?','地图上的颜色代表什么'],
 [['rec-result'],'Bao giờ có kết quả tuyển thành viên','When are the recruitment results announced?','招募的结果什么时候公布'],
 [['about-slogan'],'Khẩu hiệu của CLB','What is the club slogan?','社团的口号是什么'],
 [['camp-report'],'Chiến dịch xong rồi có báo cáo không','Is there a report after a campaign ends?','项目结束以后会有报告吗'],
];

test('72 câu viết mới (không dùng để chỉnh): không bao giờ trả lời thẳng sai và tìm đúng mục ở ít nhất 70% số câu', () => {
  let found = 0;
  const wrong = [];
  for (const [li] of LANGS.entries()) {
    for (const [accepted, ...qs] of HELD) {
      const v = verdict(qs[li], accepted);
      if (v.startsWith('WRONG')) wrong.push(`${qs[li]} => ${v}`);
      else if (v.endsWith('-ok')) found += 1;
    }
  }
  assert.deepEqual(wrong, [], 'không được có câu nào bị trả lời thẳng bằng mục sai');
  assert.equal(HELD.length * 3, 72);
  assert.ok(found >= 51, `chỉ tìm đúng ${found}/72 câu (cần ít nhất 51)`);
});

test('bí danh FAQ_ALIASES: mọi id đều có thật trong kho FAQ và không có bí danh trống', async () => {
  const { FAQ_ALIASES } = await import('../src/data/faq/aliases');
  const ids = new Set(FAQ_SEED.map((e) => e.id));
  for (const [id, text] of Object.entries(FAQ_ALIASES)) {
    assert.ok(ids.has(id), `bí danh cho id không tồn tại: ${id}`);
    assert.ok(String(text).trim().length > 10);
  }
});
