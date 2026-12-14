/* Cách hỏi tự nhiên của người dùng, thêm vào từ khóa phụ của các mục FAQ đã có (không đổi câu hỏi và câu trả lời).
 * Nguồn: các câu người thật hay gõ vào Bé Lửa. Bộ thử tests/botQuestions120.test.mjs kiểm tra các cách hỏi này trúng đúng mục.
 * Thêm cách hỏi mới: cứ thêm một dòng `id: 'cách hỏi ...'`; không cần sửa chỗ khác. */
export const FAQ_ALIASES = {
  'don-how': 'mình muốn ủng hộ thì làm thế nào | how can I support the club with a donation | 我想捐款应该怎么做',
  'don-ledger-late': 'chuyển khoản xong mà chưa thấy trên sao kê | I transferred money but it is not on the statement yet | 我已经转账了但收支明细里还没有显示',
  'don-safe': 'số tài khoản này có phải chính thức không | how do I know this account number is the official one | 怎么确认这个账号是官方账号',
  'don-refund': 'lỡ chuyển nhầm tiền thì lấy lại được không | I sent money by mistake can I get a refund | 转错钱了可以退款吗',
  'don-spend': 'tiền quyên góp được dùng vào việc gì | what is the donated money spent on | 捐款的钱用在哪些地方',
  'don-spend-limit': 'câu lạc bộ có giữ lại phần trăm nào của tiền ủng hộ không | does the club keep a percentage | 社团会从捐款中扣留一定比例吗',
  'don-ledger-sync': 'sao kê cập nhật bao lâu một lần | how often is the statement updated | 收支明细多久更新一次',
  'don-company': 'công ty muốn tài trợ thì liên hệ thế nào | my company wants to sponsor the club how do we get in touch | 我们公司想赞助社团怎么联系',
  'rec-open': 'khi nào mở đơn tuyển thành viên | when does the club open member recruitment | 社团什么时候开放招募成员',
  'rec-hours': 'mỗi tuần mất bao nhiêu giờ cho câu lạc bộ | how many hours per week does the club take | 每周要为社团投入多少小时',
  'rec-experience': 'chưa từng làm thiện nguyện thì có vào được không | I have never done volunteering can I still join | 我没有做过志愿活动也能加入吗',
  'rec-like-design': 'thích thiết kế thì nên vào ban nào | I like design which department should I join | 我喜欢设计应该加入哪个部门',
  'jd-hr-skills': 'vào ban nhân sự cần kỹ năng gì | what skills do I need for the HR department | 加入人事部需要什么技能',
  'jd-content-tasks': 'ban content làm những việc gì | what does the Content department do | 内容部负责哪些工作',
  'acc-otp-missing': 'không nhận được mã OTP | I am not receiving the OTP code | 我收不到验证码',
  'web-language': 'đổi sang tiếng Anh tiếng Trung ở đâu | where do I switch the language to English | 在哪里切换语言',
  'bot-who': 'Bé Lửa là ai | who is Little Flame | 小火苗是谁',
  'bot-limit': 'một ngày hỏi Bé Lửa được mấy câu | how many questions can I ask Little Flame per day | 每天可以问小火苗几个问题',
  'con-email': 'email của câu lạc bộ | what is the club email address | 社团的邮箱是什么',
  'hist-500-areas': '500 phần ăn phát ở quận nào | which districts received meals in the 500 Meals activity | “500 份餐”活动在哪些区发放',
  'about-founded': 'câu lạc bộ thành lập năm nào | when was the club founded | 社团是哪一年成立的',
  'camp-propose': 'mình muốn đề xuất một hoạt động mới | I want to propose a new activity | 我想提议一个新活动',
};
