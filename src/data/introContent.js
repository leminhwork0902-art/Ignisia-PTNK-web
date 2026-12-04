/*
 * Nội dung trang "Giới thiệu" (CLB Ignisia PTNK > Giới thiệu).
 * Mỗi đoạn có 3 bản: vi (tiếng Việt), en (English), zh (中文). Thiếu bản nào thì trang tự dùng bản còn lại.
 * Muốn đổi chữ, chỉ cần sửa ở file này, không cần đụng vào component.
 *
 * ẢNH: đặt tệp vào public/images/ rồi ghi đường dẫn dạng '/images/ten-anh.jpg'.
 *      Để chuỗi rỗng '' thì trang sẽ tự ẩn ô ảnh đó.
 */

/** Link đơn tuyển thành viên (Google Forms...). Để rỗng thì ẩn nút "Đăng ký tham gia". */
export const RECRUIT_FORM_URL = '';

export const INTRO = {
  eyebrow: { vi: 'Giới thiệu câu lạc bộ', en: 'About the club', zh: '社团简介' },
  title: {
    vi: 'Thắp sáng ngọn lửa sẻ chia',
    en: 'Lighting the flame of sharing',
    zh: '点燃分享的火焰',
  },
  lead: {
    vi: 'Ignisia PTNK là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu, ĐHQG-HCM. Chúng mình gây quỹ cho trẻ em và các cộng đồng khó khăn, và công khai từng khoản thu chi để ai đóng góp cũng có thể tự kiểm tra.',
    en: 'Ignisia PTNK is the charity club of students at the High School for the Gifted, VNU-HCM. We raise funds for children and communities in need, and publish every income and expense so that anyone who gives can check it for themselves.',
    zh: 'Ignisia PTNK 是越南国家大学胡志明市分校英才高中学生创办的公益社团。我们为儿童和困难社区筹款，并公开每一笔收支，让每位捐赠者都能自行核对。',
  },
  heroImage: '', // ví dụ '/images/banner-ignisia.jpg' (để trống thì ẩn dải ảnh phía trên)

  transition: {
    eyebrow: { vi: 'Bước chuyển', en: 'The transition', zh: '更名之路' },
    title: { vi: 'Từ Benignity đến Ignisia', en: 'From Benignity to Ignisia', zh: '从 Benignity 到 Ignisia' },
    image: '/images/benignity-to-ignisia.jpg',
    imageAlt: {
      vi: 'Sáu bạn nắm tay nhau bước đi, nửa trái là Benignity trắng đen, nửa phải là Ignisia nhiều màu',
      en: 'Six friends walking hand in hand, Benignity in black and white on the left, Ignisia in colour on the right',
      zh: '六位伙伴手牵手前行，左半是黑白的 Benignity，右半是彩色的 Ignisia',
    },
    caption: {
      vi: 'Benignity PTNK trở thành Ignisia PTNK: cùng một con người, cùng một niềm tin, thêm một ngọn lửa.',
      en: 'Benignity PTNK became Ignisia PTNK: the same people, the same belief, one more flame.',
      zh: 'Benignity PTNK 变成了 Ignisia PTNK：同样的人，同样的信念，多了一团火焰。',
    },
    paragraphs: [
      {
        vi: 'Trước khi mang tên Ignisia, câu lạc bộ là Benignity PTNK. Hai cái tên khác nhau, nhưng việc làm vẫn là một: học sinh PTNK cùng nhau làm thiện nguyện, có người chịu trách nhiệm cho từng chuyến đi.',
        en: 'Before it was called Ignisia, the club was Benignity PTNK. The names differ, but the work is the same: PTNK students doing charity together, with someone accountable for every trip.',
        zh: '在叫 Ignisia 之前，社团名为 Benignity PTNK。名字变了，做的事没变：英才高中的学生一起做公益，每一次活动都有人负责。',
      },
      {
        vi: 'Ảnh bìa bên trên là cách chúng mình kể chuyện đó: nửa trái trắng đen là Benignity, nửa phải rực màu là Ignisia, và các bạn vẫn nắm tay nhau đi tiếp.',
        en: 'The cover image above tells that story: the black-and-white half is Benignity, the colourful half is Ignisia, and everyone keeps walking hand in hand.',
        zh: '上面的封面图讲的就是这个故事：黑白的一半是 Benignity，缤纷的一半是 Ignisia，大家依旧手牵手继续往前走。',
      },
    ],
  },

  /* Ảnh các hoạt động thời Benignity (lấy từ booklet). Đổi chữ chú thích hoặc xóa ảnh tùy ý.
     Muốn thêm ảnh: chép tệp vào public/images/intro/ rồi thêm một dòng giống bên dưới. */
  galleryTitle: { vi: 'Những ngày đầu của Benignity', en: 'The early days of Benignity', zh: 'Benignity 的最初时光' },
  gallery: [
    { image: '/images/intro/benignity-1.jpg', caption: { vi: 'Cả đội thiện nguyện bên những thùng nước và phần quà.', en: 'The volunteer team with boxes of water and gifts.', zh: '志愿者团队与成箱的饮用水和礼物。' } },
    { image: '/images/intro/benignity-2.jpg', caption: { vi: 'Gian gây quỹ của các bạn mặc áo PTNK.', en: 'The fundraising booth run by PTNK students.', zh: '身穿英才高中校服的同学们的筹款摊位。' } },
    { image: '/images/intro/benignity-3.jpg', caption: { vi: 'Cùng nhau chuẩn bị thức ăn cho chuyến đi.', en: 'Preparing food together for the trip.', zh: '大家一起为活动准备食物。' } },
    { image: '/images/intro/benignity-4.jpg', caption: { vi: 'Chia nhau chuẩn bị nước uống và quà.', en: 'Sharing out drinks and gifts.', zh: '一起分装饮用水和礼物。' } },
    { image: '/images/intro/benignity-5.jpg', caption: { vi: 'Góc chụp ảnh trong workshop Bitter Sweet.', en: 'The photo corner at the Bitter Sweet workshop.', zh: 'Bitter Sweet 工作坊的拍照角。' } },
  ],

  pillars: [
    {
      title: { vi: 'Gây quỹ và đi thiện nguyện', en: 'Fundraising and field trips', zh: '筹款与公益行动' },
      body: {
        vi: 'Dự án, workshop và ấn phẩm gây quỹ do học sinh tự tổ chức, tiền đến tay người nhận qua các chuyến đi thực tế.',
        en: 'Projects, workshops and merchandise run by students, with the money reaching people through real field trips.',
        zh: '项目、工作坊和周边义卖均由学生自己组织，善款通过实地活动送到受助者手中。',
      },
    },
    {
      title: { vi: 'Minh bạch từng dòng góp', en: 'Transparency, line by line', zh: '每一笔都公开透明' },
      body: {
        vi: 'Mọi khoản thu và chi được ghi vào Google Sheets, cập nhật lên website mỗi 15 phút, kèm chứng từ giải ngân.',
        en: 'Every income and expense is logged in Google Sheets and synced to the website every 15 minutes, with disbursement receipts.',
        zh: '所有收入和支出都记录在 Google 表格中，每 15 分钟同步到网站，并附有支出凭证。',
      },
    },
    {
      title: { vi: 'Kết nối cộng đồng PTNK', en: 'Connecting the PTNK community', zh: '连接英才高中社群' },
      body: {
        vi: 'Từ các buổi gắn kết thành viên đến những hoạt động chung với thầy cô và các bạn trong trường.',
        en: 'From member bonding sessions to shared activities with teachers and schoolmates.',
        zh: '从成员联谊活动，到与老师和同学们的共同活动。',
      },
    },
  ],

  departmentsTitle: { vi: '8 ban của Gen 4.0', en: 'The 8 departments of Gen 4.0', zh: '第四代的 8 个部门' },
  departments: [
    { name: 'Executive', body: { vi: 'Ban Điều Hành: định hướng và điều phối toàn câu lạc bộ.', en: 'Executive board: sets direction and coordinates the whole club.', zh: '执行委员会：把握方向，统筹全社团。' }, image: '' },
    { name: 'Web Developer', body: { vi: 'Xây dựng và vận hành website, sao kê công khai.', en: 'Builds and runs the website and public ledger.', zh: '建设并维护网站与公开账目。' }, image: '' },
    { name: 'HR-ER', body: { vi: 'Nhân sự và đối ngoại: chăm sóc thành viên, kết nối đối tác.', en: 'People and external relations: looks after members and partners.', zh: '人事与对外联络：照顾成员，联络合作方。' }, image: '' },
    { name: 'Content', body: { vi: 'Viết bài, kể câu chuyện của từng chiến dịch.', en: 'Writes the stories behind each campaign.', zh: '撰写文案，讲述每个项目的故事。' }, image: '' },
    { name: 'Logs', body: { vi: 'Hậu cần: chuẩn bị mọi thứ để chuyến đi diễn ra suôn sẻ.', en: 'Logistics: gets everything ready for a smooth trip.', zh: '后勤：为活动顺利进行做好准备。' }, image: '' },
    { name: 'Design', body: { vi: 'Thiết kế ấn phẩm, hình ảnh nhận diện của câu lạc bộ.', en: 'Designs merchandise and the club’s visual identity.', zh: '设计周边与社团视觉形象。' }, image: '' },
    { name: 'Photography', body: { vi: 'Ghi lại khoảnh khắc của các hoạt động.', en: 'Captures the moments of our activities.', zh: '记录活动中的每个瞬间。' }, image: '' },
    { name: 'PR', body: { vi: 'Truyền thông: đưa hoạt động đến với nhiều người hơn.', en: 'Communications: brings our work to more people.', zh: '宣传：让更多人看到我们的活动。' }, image: '' },
  ],

  /* Các thế hệ của câu lạc bộ. Điền vào đây nếu muốn hiển thị dòng thời gian. Để mảng rỗng thì trang tự ẩn mục này. */
  generationsTitle: { vi: 'Các thế hệ của câu lạc bộ', en: 'Generations of the club', zh: '社团的历代成员' },
  generations: [
    // { name: 'Gen 1.0', period: { vi: '...', en: '...', zh: '...' }, body: { vi: '...', en: '...', zh: '...' }, image: '' },
  ],

  join: {
    title: { vi: 'Cùng thắp lửa với Ignisia', en: 'Light the flame with Ignisia', zh: '与 Ignisia 一起点燃火焰' },
    body: {
      vi: 'Bạn muốn đóng góp, đồng hành hoặc tham gia câu lạc bộ? Nhắn cho chúng mình qua Fanpage hoặc email, mọi người sẽ phản hồi sớm nhất có thể.',
      en: 'Want to donate, support us or join the club? Message us on our Fanpage or by email and we will reply as soon as we can.',
      zh: '想捐赠、支持或加入社团吗？欢迎通过粉丝页或邮件联系我们，我们会尽快回复。',
    },
  },
};
