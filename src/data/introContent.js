/*
 * Nội dung trang "Giới thiệu" (CLB Ignisia PTNK > Giới thiệu).
 * Mỗi đoạn có 3 bản: vi (tiếng Việt), en (English), zh (中文). Thiếu bản nào thì trang tự dùng bản còn lại.
 * Muốn đổi chữ, chỉ cần sửa ở file này, không cần đụng vào component.
 *
 * ẢNH: đặt tệp vào public/images/ rồi ghi đường dẫn dạng '/images/ten-anh.jpg'.
 *      Để chuỗi rỗng '' thì trang sẽ tự ẩn ô ảnh đó.
 */

import { JD } from './jdContent.js';

/** Link đơn tuyển thành viên (Google Forms...). Để rỗng thì ẩn nút "Đăng ký tham gia". */
export const RECRUIT_FORM_URL = '';

/** Link "Job description" (mô tả công việc từng ban). Để rỗng thì ẩn nút. */
export const RECRUIT_JD_URL = '';

/**
 * Cấu hình tuyển thành viên, SỬA ĐƯỢC TRÊN WEB (Quản lý nội dung > Tuyển thành viên), không cần đụng vào file này.
 *  open        false: trang hiện "Chưa mở đơn, theo dõi Fanpage" và ẩn nút đăng ký. true: hiện nút.
 *  formUrl     link form đăng ký (https). Để rỗng thì không hiện nút "Đăng ký tham gia".
 *  jdUrl       link mô tả công việc (https). Để rỗng thì không hiện nút.
 *  term        nhiệm kỳ đang tuyển.
 *  deadline    hạn nộp đơn (chữ tự do, ví dụ "20/09/2026"); để rỗng nếu chưa có.
 * Hai link mặc định để TRỐNG: các link rút gọn (mã QR) trong booklet cũ có thể là đơn của nhiệm kỳ trước đã hết hạn.
 * Ban Điều hành dán link form / JD mới của Gen 4.0 rồi mới bật "open"; bật mà chưa có link thì web vẫn hiện "chưa mở đơn".
 */
export const RECRUIT_DEFAULT = {
  open: false,
  formUrl: '',
  jdUrl: '',
  term: { vi: 'Nhiệm kỳ 10/2026 – 10/2027 (Gen 4.0)', en: 'Term Oct 2026 – Oct 2027 (Gen 4.0)', zh: '任期 2026 年 10 月至 2027 年 10 月（第四代）' },
  deadline: '',
  closedNote: {
    vi: 'Hiện chưa mở đơn tuyển thành viên. Hãy theo dõi Fanpage để biết khi nào mở nhé.',
    en: 'Member recruitment is not open right now. Follow our Fanpage to hear when it opens.',
    zh: '目前尚未开放招新，请关注我们的粉丝页获取开放时间。',
  },
};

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

  /* ---- Ngôi trường ----
     Chữ có thể chứa {year} (năm hiện tại), {years} (số năm từ 1996) và {gen} (thế hệ hiện tại của CLB); trang tự điền.
     Số liệu lấy từ Báo Tiền Phong (11/2026) và ptnk.edu.vn. Mỗi năm học nên rà lại ô "facts" và dòng "source".
     ẢNH (tuỳ chọn): chép ảnh vào public/images/intro/ rồi ghi '/images/intro/ten-anh.jpg' vào images. Để mảng rỗng thì trang tự ẩn. */
  school: {
    eyebrow: { vi: 'Ngôi trường của chúng mình', en: 'Our school', zh: '我们的学校' },
    title: { vi: 'Trường Phổ thông Năng khiếu, ĐHQG-HCM', en: 'VNU-HCM High School for the Gifted', zh: '胡志明市国家大学英才高中（PTNK）' },
    paragraphs: [
      {
        vi: 'Trường Phổ thông Năng khiếu (PTNK) trực thuộc Đại học Quốc gia TP.HCM, thành lập ngày 4/7/1996. Tính đến năm {year}, trường đã có {years} năm hoạt động.',
        en: 'The High School for the Gifted (PTNK) is part of Vietnam National University, Ho Chi Minh City, and was founded on 4 July 1996. As of {year}, the school has been running for {years} years.',
        zh: '英才高中（PTNK）隶属胡志明市越南国家大学，创办于 1996 年 7 月 4 日。截至 {year} 年，学校已办学 {years} 年。',
      },
      {
        vi: 'Trường có hai cơ sở: An Đông ở 153 Nguyễn Chí Thanh (nhiều người vẫn quen gọi là cơ sở Quận 5) và Đông Hòa trong Khu đô thị ĐHQG-HCM (trước đây hay gọi là cơ sở Thủ Đức). Lớp 10 tuyển sinh trên phạm vi cả nước.',
        en: 'There are two campuses: An Đông at 153 Nguyễn Chí Thanh (many people still call it the District 5 campus) and Đông Hòa inside the VNU-HCM Urban Area (formerly known as the Thủ Đức campus). Grade 10 admission is open nationwide.',
        zh: '学校有两个校区：位于阮至诚街 153 号的 An Đông 校区（很多人仍习惯称“第五郡校区”），以及位于国家大学城内的 Đông Hòa 校区（以前常称“守德校区”）。十年级面向全国招生。',
      },
      {
        vi: 'Năm học 2025-2026, học sinh trường đạt 4 giải nhất, 22 giải nhì, 21 giải ba và 26 giải khuyến khích ở kỳ thi chọn học sinh giỏi quốc gia THPT. Ở đấu trường quốc tế, các bạn có huy chương IMO, APMO, NBPhO và EUROAI.',
        en: 'In the 2025–2026 school year, students won 4 first, 22 second, 21 third and 26 consolation prizes at the national high-school excellent student contest. Internationally, they brought home medals from IMO, APMO, NBPhO and EUROAI.',
        zh: '2025–2026 学年，学生在全国高中学生优秀生选拔考试中获得 4 个一等奖、22 个二等奖、21 个三等奖和 26 个鼓励奖；在国际赛场上，同学们还获得了 IMO、APMO、NBPhO 和 EUROAI 的奖牌。',
      },
    ],
    facts: [
      { value: '{years}', label: { vi: 'năm kể từ 1996', en: 'years since 1996', zh: '年（自 1996 年起）' } },
      { value: '2', label: { vi: 'cơ sở: An Đông và Đông Hòa', en: 'campuses: An Đông and Đông Hòa', zh: '个校区：An Đông 和 Đông Hòa' } },
      { value: '595', label: { vi: 'chỉ tiêu lớp 10 năm học 2026-2027', en: 'Grade 10 places for 2026–2027', zh: '2026–2027 学年十年级招生名额' } },
      { value: '73', label: { vi: 'giải học sinh giỏi quốc gia THPT năm học 2025-2026', en: 'national high-school contest prizes in 2025–2026', zh: '2025–2026 学年全国高中学生优秀生奖项' } },
    ],
    source: {
      vi: 'Nguồn: Báo Tiền Phong và trang ptnk.edu.vn của trường, cập nhật tháng 12/2026.',
      en: 'Sources: Tiền Phong newspaper and the school’s website ptnk.edu.vn, updated December 2026.',
      zh: '来源：《先锋报》和学校官网 ptnk.edu.vn，2026 年 12 月更新。',
    },
    images: [],
  },

  /* ---- Đời sống câu lạc bộ học sinh ---- */
  clubs: {
    eyebrow: { vi: 'Đời sống học sinh', en: 'Student life', zh: '学生生活' },
    title: { vi: 'Đời sống câu lạc bộ ở PTNK', en: 'Club life at PTNK', zh: 'PTNK 的社团生活' },
    lead: {
      vi: 'Ngoài giờ học, học sinh PTNK có Đoàn trường và rất nhiều câu lạc bộ, đội nhóm do chính các bạn lập ra và điều hành. Mỗi bạn thường tìm cho mình một “ngôi nhà” để gắn bó trong ba năm học.',
      en: 'Outside class, PTNK students have the school’s Youth Union and many clubs and teams that students set up and run themselves. Most people look for a “home” to stay with through their three years.',
      zh: '课余时间，PTNK 的学生有学校团委，以及许多由学生自己创立并运营的社团和小组。大多数同学会为自己找一个能陪伴三年的“家”。',
    },
    areas: [
      { name: { vi: 'Học thuật', en: 'Academic', zh: '学术' }, body: { vi: 'Thảo luận, thi đấu và tổ chức các sự kiện học thuật cùng bạn bè.', en: 'Discussions, contests and academic events with friends.', zh: '与朋友一起讨论、竞赛并举办学术活动。' } },
      { name: { vi: 'Thể thao', en: 'Sports', zh: '体育' }, body: { vi: 'Rèn sức khỏe, thi đấu và giữ tinh thần đồng đội.', en: 'Staying fit, competing and building team spirit.', zh: '锻炼身体、参加比赛，培养团队精神。' } },
      { name: { vi: 'Truyền thông', en: 'Media', zh: '传媒' }, body: { vi: 'Làm báo, làm sự kiện, làm hình ảnh cho các hoạt động của trường.', en: 'Writing, running events and making visuals for school activities.', zh: '写稿、办活动、为学校活动制作视觉内容。' } },
      { name: { vi: 'Nghệ thuật', en: 'Arts', zh: '艺术' }, body: { vi: 'Văn nghệ, âm nhạc và những dự án sáng tạo.', en: 'Performances, music and creative projects.', zh: '文艺演出、音乐和创意项目。' } },
    ],
    youthUnion: {
      title: { vi: 'Đoàn Thanh niên của trường', en: 'The school’s Youth Union', zh: '学校团委' },
      body: {
        vi: 'Đoàn trường tổ chức các hoạt động phong trào chung của học sinh, ví dụ Hội trại truyền thống nhân dịp 26/3.',
        en: 'The school’s Youth Union organises activities for all students, such as the traditional camp around 26 March.',
        zh: '学校团委组织面向全体学生的活动，例如 3 月 26 日前后的传统营会。',
      },
    },
    clubDay: {
      title: { vi: 'Club Day', en: 'Club Day', zh: '社团日（Club Day）' },
      body: {
        vi: 'Đầu năm học, trường tổ chức Ngày hội Định hướng Câu lạc bộ (Club Day). Học sinh mới đi một vòng các gian hàng, hỏi thăm và chọn nơi mình muốn gắn bó.',
        en: 'At the start of the school year the school holds Club Day, where new students walk around the booths, ask questions and pick where they want to belong.',
        zh: '每学年开始，学校会举办社团日（Club Day）。新生逛一圈各社团的摊位，四处询问，选出自己想加入的地方。',
      },
    },
    examples: {
      vi: 'Một vài tên hay được báo chí nhắc đến: TEDxYouth PTNK, NKOMUN (mô phỏng Liên Hợp Quốc), ILLY (rap).',
      en: 'A few names the press often mentions: TEDxYouth PTNK, NKOMUN (Model UN) and ILLY (rap).',
      zh: '媒体经常提到的几个名字：TEDxYouth PTNK、NKOMUN（模拟联合国）和 ILLY（说唱）。',
    },
    image: '',
  },

  /* ---- Cầu nối sang IGNISIA ---- */
  bridge: {
    title: { vi: 'Ignisia PTNK ở đâu trong bức tranh này', en: 'Where Ignisia PTNK fits in', zh: 'Ignisia PTNK 在其中的位置' },
    body: {
      vi: 'Trong số những câu lạc bộ ấy, Ignisia PTNK là nơi làm thiện nguyện: bọn mình gây quỹ, đi thực tế và công khai từng khoản thu chi. Câu lạc bộ bắt đầu từ tháng 8/2023 và hiện đang ở {gen}. Muốn xem bọn mình làm gì thì cứ đi tiếp xuống dưới, hoặc ghé các chiến dịch đang mở.',
      en: 'Among those clubs, Ignisia PTNK is the one that does charity work: we raise funds, go out into the field and publish every income and expense. The club began in August 2023 and is now at {gen}. To see what we do, keep scrolling, or visit the campaigns that are open now.',
      zh: '在这些社团中，Ignisia PTNK 是做公益的那一个：我们筹款、实地行动，并公开每一笔收支。社团始于 2023 年 8 月，目前是 {gen}。想了解我们做什么，请继续往下看，或者去看看正在进行的项目。',
    },
  },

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
    quote: {
      vi: 'Tay trong tay bước từng vòng, nhịp từng nhịp thổi nguồn tiếp nối.',
      en: 'Hand in hand, circle after circle, beat after beat, passing the flame on.',
      zh: '手牵着手，一圈又一圈，一拍接一拍，把火种传下去。',
    },
    paragraphs: [
      {
        vi: 'Thời gian vừa qua, Benignity PTNK đã cùng nhau trải qua biết bao nỗi hoài niệm, thương nhớ với sự cống hiến hết mình của tập thể để phát triển. Với hi vọng ngày một lớn mạnh, nhiệm kỳ này chúng mình chọn tạo ra sự thay đổi, như một cách thích nghi và tiến xa hơn. Chúng mình quyết định đổi tên thành Ignisia PTNK.',
        en: 'Over the past years, Benignity PTNK went through countless memories and moments of longing, all built on the wholehearted effort of the whole team. Hoping to keep growing stronger, this term we chose to change, as a way to adapt and go further. We decided to rename ourselves Ignisia PTNK.',
        zh: '过去的日子里，Benignity PTNK 和大家一起经历了许多回忆与思念，也离不开整个团队的倾情付出。为了一天天成长壮大，这一届我们选择做出改变，既是适应，也是为了走得更远。我们决定改名为 Ignisia PTNK。',
      },
      {
        vi: 'Ignisia PTNK là bước ngoặt đánh dấu sự chuyển mình của câu lạc bộ. Chúng mình không xoá bỏ những giá trị cũ mà kế thừa và phát triển chúng theo cách phù hợp hơn ở nhiệm kỳ mới. Trong tiếng Latinh, “Ignisia” được định nghĩa là vùng đất hội tụ và nơi giao thoa của những ngọn lửa. Câu lạc bộ mong muốn đây sẽ luôn là nơi bạn cảm thấy được thuộc về, là nơi mà mỗi chúng ta đều là những ngọn lửa nhỏ mang niềm tin lan toả ấm áp của tình yêu thương và tinh thần thiện nguyện. Đồng thời điều này còn thể hiện tinh thần đổi mới, chuyên nghiệp và khát vọng phát triển của tập thể.',
        en: 'Ignisia PTNK marks a turning point for the club. We are not discarding our old values; we are carrying them on and growing them in a way that suits the new term. In Latin, “Ignisia” means a land where flames gather and meet. We hope it will always be a place where you feel you belong, where each of us is a small flame carrying the warm, spreading belief in love and volunteering. It also shows our spirit of renewal, professionalism and ambition to grow.',
        zh: 'Ignisia PTNK 是社团转型的转折点。我们没有抛弃旧的价值，而是在新的一届里，以更合适的方式继承并发展它们。在拉丁语中，“Ignisia”意为火焰汇聚、交会之地。我们希望这里永远是让你有归属感的地方，让我们每个人都成为一簇小小的火焰，带着温暖蔓延的爱与志愿精神。这也体现了团队勇于革新、追求专业与不断成长的决心。',
      },
      {
        vi: 'Ignisia PTNK gửi lời tri ân sâu sắc đến hành trình cũ với cái tên Benignity PTNK và những mảnh ghép đã cùng viết nên câu chuyện tràn ngập nhiệt huyết, sẻ chia. Sau cùng, với một tên gọi mới, mục tiêu mới, những người nối lửa mới, chúng mình đã sẵn sàng tô thêm màu cho bức tranh của tình yêu thương.',
        en: 'Ignisia PTNK sends deep thanks to the earlier journey under the name Benignity PTNK, and to everyone who helped write a story full of passion and sharing. Now, with a new name, new goals and new people to carry the flame, we are ready to add more colour to the picture of love.',
        zh: 'Ignisia PTNK 衷心感谢以 Benignity PTNK 之名走过的那段旅程，以及一路共同书写这段充满热忱与分享的故事的每一位伙伴。如今，带着新的名字、新的目标和新的接力者，我们已准备好为爱的画卷添上更多色彩。',
      },
      {
        vi: 'Cái tên Ignisia lấy cảm hứng từ “ignis”, tiếng Latin nghĩa là ngọn lửa. Một tia lửa nhỏ có thể thắp lên nhiều ngọn lửa khác, và bọn mình nghĩ thiện nguyện cũng vậy: cứ bắt đầu từ một việc nhỏ ai cũng làm được. Có thời, bọn mình còn kể hành trình của mình như một thước phim, với chủ đề “Thước phim rực rỡ về hành trình thiện nguyện tươi đẹp” và logo hình cuộn phim “Since 2023”.',
        en: 'The name Ignisia is inspired by “ignis”, the Latin word for flame. One small spark can light many other flames, and we think volunteering works the same way: start with one small thing anyone can do. For a while we even told our journey as a film, with the theme “A brilliant film of a beautiful volunteering journey” and a film-reel logo marked “Since 2023”.',
        zh: 'Ignisia 这个名字源于拉丁语 “ignis”，意为火焰。一点小小的火星可以点燃许多火焰，我们认为公益也是如此：从一件人人都能做的小事开始。曾经，我们还把自己的旅程讲成一部电影，主题是“绚丽的美好公益旅程之影片”，社团标志是印有 “Since 2023” 的胶卷。',
      },
    ],
  },

  who: {
    title: { vi: 'Bọn mình là ai', en: 'Who we are', zh: '我们是谁' },
    image: '/images/intro/benignity-1.jpg',
    imageAlt: {
      vi: 'Cả nhóm thiện nguyện chụp chung trước quán cơm, các túi suất ăn xếp phía trước',
      en: 'The volunteer group posing in front of a rice shop, with bags of meals stacked in front',
      zh: '志愿者团队在饭店前合影，前面摆着一袋袋餐食',
    },
    paragraphs: [
      {
        vi: 'Ignisia PTNK là câu lạc bộ thiện nguyện do học sinh THPT tổ chức, làm việc để gây quỹ và giúp những người còn khó khăn. Câu lạc bộ bắt đầu từ tháng 8/2023, khi một nhóm học sinh ở TP.HCM muốn tự tay làm những chuyến đi từ thiện và nấu những bữa ăn cho mọi người. Hồi đó mọi thứ còn nhỏ và đơn giản, cái tên vẫn là Benignity PTNK.',
        en: 'Ignisia PTNK is a charity club organised by high-school students, working to raise funds and help people who are still struggling. It began in August 2023, when a group of students in Ho Chi Minh City wanted to run charity trips and cook meals for others themselves. Things were small and simple back then, and the name was still Benignity PTNK.',
        zh: 'Ignisia PTNK 是由高中生组织的公益社团，致力于筹款并帮助仍有困难的人。社团始于 2023 年 8 月，当时一群胡志明市的学生想亲手做公益之行，为大家煮饭。那时一切都还很小、很简单，名字也还是 Benignity PTNK。',
      },
      {
        vi: 'Sứ mệnh thì từ đầu đến giờ chưa đổi: mang lại giá trị tích cực cho xã hội, và rủ thêm các bạn trẻ cùng làm.',
        en: 'Our mission has not changed since the start: to bring positive value to society and invite more young people to join in.',
        zh: '我们的使命从一开始就没有变：为社会带来积极的价值，并邀请更多年轻人一起参与。',
      },
    ],
  },

  how: {
    title: { vi: 'Bọn mình muốn làm việc thế nào', en: 'How we like to work', zh: '我们想怎样做事' },
    images: [
      {
        image: '/images/intro/benignity-2.jpg',
        alt: { vi: 'Các bạn mặc đồng phục PTNK bên gian hàng gây quỹ', en: 'PTNK students in uniform at a fundraising booth', zh: '身穿英才高中校服的同学在筹款摊位旁' },
      },
      {
        image: '/images/intro/benignity-6.jpg',
        alt: { vi: 'Bốn cốc cupcake trong một buổi gây quỹ', en: 'Four cupcakes made for a fundraiser', zh: '为筹款制作的四个纸杯蛋糕' },
      },
    ],
    paragraphs: [
      {
        vi: 'Ignisia muốn là một môi trường thiện nguyện thoải mái và sáng tạo, để năng lượng và cá tính của tuổi trẻ có chỗ dùng vào việc có ích cho cộng đồng. Tiền bọn mình tự kêu gọi từ các mạnh thường quân và các buổi gây quỹ, có sao kê rõ ràng. Bọn mình chọn làm vậy ngay từ những ngày đầu.',
        en: 'Ignisia wants to be a relaxed, creative volunteering space where young people’s energy and personality can be put to use for the community. We raise money ourselves from donors and fundraising events, with clear statements. We chose to work this way from the very first days.',
        zh: 'Ignisia 希望成为一个轻松而有创意的公益空间，让年轻人的活力与个性用在对社区有益的事情上。资金由我们自己向爱心人士和筹款活动募集，并有清晰的账目明细。从最初的日子起，我们就选择这样做。',
      },
    ],
  },

  activitiesTitle: { vi: 'Những việc đã làm', en: 'What we have done', zh: '我们做过的事' },
  /* Mỗi hoạt động có một ô image. Ảnh lấy từ booklet: Chuyến "Mộc" ở booklet Gen 1; Solace, 500 phần ăn, Mái ấm Kim Chi ở booklet Gen 3.0;
     Pinocchia, miền Trung, 300 suất ăn ở booklet Ignisia. Chép ảnh vào public/images/intro/ rồi ghi đường dẫn vào ô image. */
  activities: [
    {
      title: { vi: 'Chuyến từ thiện “Mộc”', en: 'The “Mộc” charity trip', zh: '“Mộc”公益之行' },
      date: { vi: '08/08/2023', en: '8 August 2023', zh: '2023 年 8 月 8 日' },
      body: {
        vi: 'Chuyến từ thiện đầu tiên, ngay khi câu lạc bộ bắt đầu vận hành. 16 bạn dành cả buổi sáng làm 200 ổ bánh mì chả lụa kèm nước suối rồi chở đi phát khắp Sài Gòn. Kết quả tốt hơn bọn mình mong đợi.',
        en: 'Our first charity trip, just as the club started running. 16 of us spent a morning making 200 pork-roll sandwiches with bottled water and rode around Saigon to hand them out. It went better than we had hoped.',
        zh: '我们的第一次公益之行，在社团刚开始运作时举行。16 个人花了一个上午做了 200 个猪肉卷面包，附上瓶装水，骑车在西贡各处分发。结果超出了我们的预期。',
      },
      image: '',
    },
    {
      title: { vi: 'Workshop Solace', en: 'Solace workshop', zh: 'Solace 工作坊' },
      date: { vi: '07/12/2024', en: '7 December 2024', zh: '2024 年 12 月 7 日' },
      body: {
        vi: 'Người tham gia tự tay làm cây thông Noel để trang trí hoặc làm quà, trong hai ca sáng và chiều tại tầng 4, 24 Lê Thánh Tôn, Quận 1. Workshop tiếp cận hơn 200 người, gần 50 thành viên cùng chuẩn bị, và gây quỹ được hơn 30.000.000 VNĐ cho các dự án sau đó.',
        en: 'Participants made their own Christmas trees to decorate or give as gifts, in morning and afternoon sessions on the 4th floor of 24 Lê Thánh Tôn, District 1. The workshop reached more than 200 people, nearly 50 members helped prepare it, and it raised over 30,000,000 VND for later projects.',
        zh: '参与者亲手制作圣诞树，用于装饰或作为礼物，分上午和下午两场，地点在第一郡 Lê Thánh Tôn 街 24 号 4 楼。工作坊吸引了 200 多人，近 50 名成员共同筹备，并为后续项目筹得 3000 多万越南盾。',
      },
      image: '',
    },
    {
      title: { vi: '500 phần ăn', en: '500 meals', zh: '500 份餐食' },
      date: { vi: '29/12', en: '29 December', zh: '12 月 29 日' },
      body: {
        vi: 'Bọn mình nấu mì trộn, trứng, xúc xích, rau, rồi phát kèm áo mưa và nước suối cho người vô gia cư và các cô chú lao công ở quận 1, 3, 4, 5, 10, Bình Thạnh và Tân Bình, tại Quán cơm từ thiện (98 Lê Quốc Hưng, Q.4). Hơn 30 thành viên tham gia, trao tận tay 500 phần ăn, 500 áo mưa và 500 chai nước.',
        en: 'We cooked mixed noodles, eggs, sausages and vegetables and handed them out with raincoats and bottled water to homeless people and street cleaners in Districts 1, 3, 4, 5, 10, Bình Thạnh and Tân Bình, from the charity rice shop at 98 Lê Quốc Hưng, District 4. More than 30 members took part, handing over 500 meals, 500 raincoats and 500 bottles of water.',
        zh: '我们煮了拌面、鸡蛋、香肠和蔬菜，连同雨衣和瓶装水，在第四郡 Lê Quốc Hưng 街 98 号的慈善饭店出发，送给第 1、3、4、5、10 郡、Bình Thạnh 郡和 Tân Bình 郡的流浪者和清洁工。30 多名成员参与，亲手送出 500 份餐食、500 件雨衣和 500 瓶水。',
      },
      image: '',
    },
    {
      title: { vi: 'Mái ấm Kim Chi, lần 2', en: 'Kim Chi shelter, second visit', zh: 'Kim Chi 之家，第二次探访' },
      date: { vi: '29/03/2025', en: '29 March 2025', zh: '2025 年 3 月 29 日' },
      body: {
        vi: 'Gần 40 thành viên về Chùa Long Thạnh (Thủ Thừa, Long An) chơi với các em nhỏ. Lần này bọn mình còn kêu gọi quyên góp thêm, nên mang theo 5 thùng sữa, 50 phần bánh, gần 70 gấu bông, 25 bộ cờ, hơn 100 món đồ chơi và 10.000.000 VNĐ tiền mặt.',
        en: 'Nearly 40 members went to Long Thạnh Pagoda (Thủ Thừa, Long An) to play with the children. This time we also raised extra donations, so we brought 5 cartons of milk, 50 portions of cake, nearly 70 teddy bears, 25 board-game sets, over 100 toys and 10,000,000 VND in cash.',
        zh: '近 40 名成员前往 Long Thạnh 寺（隆安省 Thủ Thừa），与孩子们一起玩耍。这一次我们还额外募捐，带去了 5 箱牛奶、50 份糕点、近 70 只毛绒玩具、25 套棋类、100 多件玩具和 1000 万越南盾现金。',
      },
      image: '',
    },
    {
      title: { vi: 'Workshop Pinocchia', en: 'Pinocchia workshop', zh: 'Pinocchia 工作坊' },
      date: { vi: '27/12/2025', en: '27 December 2025', zh: '2025 年 12 月 27 日' },
      body: {
        vi: 'Một ngày làm đèn trang trí Noel và chocobomb để thư giãn trong mùa Giáng sinh. Hơn 100 người tham gia, 40 staff điều hành, gây quỹ được hơn 10.000.000 VNĐ.',
        en: 'A day of making Christmas lanterns and chocobombs to relax in the festive season. More than 100 people joined, 40 staff ran it, and it raised over 10,000,000 VND.',
        zh: '一整天制作圣诞装饰灯和巧克力炸弹，在节日里放松身心。100 多人参加，40 名工作人员负责运营，筹得 1000 多万越南盾。',
      },
      image: '',
    },
    {
      title: { vi: 'Hỗ trợ đồng bào miền Trung', en: 'Support for people in Central Vietnam', zh: '援助越南中部同胞' },
      date: { vi: 'Mùa bão lũ cuối năm 2025', en: 'The storm season of late 2025', zh: '2025 年底风暴洪水季' },
      body: {
        vi: 'Mùa bão lũ, bọn mình hỗ trợ 7.000.000 VNĐ và kêu gọi mọi người cùng ủng hộ.',
        en: 'In the storm and flood season we gave 7,000,000 VND and called on everyone to help.',
        zh: '风暴洪水季，我们捐出 700 万越南盾，并呼吁大家一起支持。',
      },
      image: '',
    },
    {
      title: { vi: '300 suất ăn yêu thương', en: '300 meals of love', zh: '300 份爱心餐' },
      date: { vi: 'Những ngày cận Tết Bính Ngọ 2026', en: 'Just before Tết 2026', zh: '2026 年春节前夕' },
      body: {
        vi: 'Hơn 30 staff nấu và phát hơn 300 suất ăn cho những người khó khăn ở TP.HCM.',
        en: 'More than 30 staff cooked and handed out over 300 meals to people in need in Ho Chi Minh City.',
        zh: '30 多名工作人员烹煮并分发了 300 多份餐食，送给胡志明市有困难的人们。',
      },
      image: '',
    },
  ],
  activitiesNote: {
    vi: 'Ngoài ra còn các buổi bonding trong câu lạc bộ, phỏng vấn mái ấm, gặp gỡ các bạn nhỏ và tham gia sự kiện của trường.',
    en: 'We also hold club bonding sessions, interview shelters, meet children and join school events.',
    zh: '此外还有社团联谊、探访收容所、与孩子们见面，以及参加学校活动。',
  },

  /* Ảnh các hoạt động thời Benignity (lấy từ booklet). Đổi chữ chú thích hoặc xóa ảnh tùy ý.
     Muốn thêm ảnh: chép tệp vào public/images/intro/ rồi thêm một dòng giống bên dưới. */
  galleryTitle: { vi: 'Những ngày đầu của Benignity', en: 'The early days of Benignity', zh: 'Benignity 的最初时光' },
  gallery: [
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
    {
      name: 'Gen 1.0',
      period: { vi: 'Benignity PTNK · 08/2023 – 09/2024', en: 'Benignity PTNK · Aug 2023 – Sep 2024', zh: 'Benignity PTNK · 2023 年 8 月 – 2024 年 9 月' },
      body: {
        vi: 'Những ngày đầu: một nhóm học sinh lập câu lạc bộ để làm những chuyến đi từ thiện. Chuyến “Mộc” đầu tiên diễn ra ngày 8/8/2023. Ban điều hành lúc đó có 12 bạn phụ trách 5 ban: Content, Design, Kế hoạch - Hậu cần, Truyền thông và Hành chính - Nhân sự. Chủ đề của nhiệm kỳ là “Thước phim rực rỡ về hành trình thiện nguyện tươi đẹp”.',
        en: 'The first days: a group of students formed the club to run charity trips. The first “Mộc” trip took place on 8 August 2023. The core team had 12 people running 5 departments: Content, Design, Planning – Logistics, Communications and Administration – HR. The term’s theme was “A brilliant film of a beautiful volunteering journey”.',
        zh: '最初的日子：一群学生成立社团，开展公益之行。第一次 “Mộc” 之行在 2023 年 8 月 8 日举行。当时核心团队有 12 人，负责 5 个部门：内容、设计、策划后勤、宣传，以及行政人事。本届主题是“绚丽的美好公益旅程之影片”。',
      },
      image: '',
    },
    {
      name: 'Gen 2.0',
      period: { vi: 'Benignity PTNK · 09/2024 – 09/2025', en: 'Benignity PTNK · Sep 2024 – Sep 2025', zh: 'Benignity PTNK · 2024 年 9 月 – 2025 年 9 月' },
      body: {
        vi: 'Nhiệm kỳ có workshop Solace (07/12/2024), 500 phần ăn yêu thương (29/12/2024), chuyến thăm Mái ấm Kim Chi lần 2 (29/03/2025), workshop Reverie (01/06/2025) và chuyến tri ân thương binh ở Long Đất (02/09/2025). Booklet tuyển Gen 3.0 kể lại ba hoạt động đầu tiên, kèm logo cuộn phim “Since 2023”.',
        en: 'This term ran the Solace workshop (7 Dec 2024), the 500 meals drive (29 Dec 2024), the second visit to Kim Chi shelter (29 Mar 2025), the Reverie workshop (1 Jun 2025) and the visit to wounded veterans in Long Đất (2 Sep 2025). The Gen 3.0 recruitment booklet retells the first three, with the film-reel logo marked “Since 2023”.',
        zh: '本届举办了 Solace 工作坊（2024 年 12 月 7 日）、500 份爱心餐（2024 年 12 月 29 日）、第二次探访 Kim Chi 之家（2025 年 3 月 29 日）、Reverie 工作坊（2025 年 6 月 1 日）以及探望隆土伤残军人（2025 年 9 月 2 日）。Gen 3.0 招新手册回顾了前三项活动，并附有印着 “Since 2023” 的胶卷标志。',
      },
      image: '',
    },
    {
      name: 'Gen 3.0',
      period: { vi: 'Benignity → Ignisia PTNK · 09/2025 – 09/2026', en: 'Benignity → Ignisia PTNK · Sep 2025 – Sep 2026', zh: 'Benignity → Ignisia PTNK · 2025 年 9 月 – 2026 年 9 月' },
      body: {
        vi: 'Nhiệm kỳ câu lạc bộ đổi tên từ Benignity thành Ignisia PTNK (tháng 10/2025). Booklet tuyển Gen 4.0 kể lại workshop Pinocchia (27/12/2025), hỗ trợ đồng bào miền Trung và 300 suất ăn yêu thương những ngày cận Tết. Mùa hè 2026 còn có chuyến thăm Mái ấm Truyền Tin và gian hàng Club Day.',
        en: 'In this term the club was renamed from Benignity to Ignisia PTNK (October 2025). The Gen 4.0 recruitment booklet retells the Pinocchia workshop (27 Dec 2025), support for people in Central Vietnam and 300 meals of love just before Tết. Summer 2026 added a visit to Truyền Tin shelter and a Club Day booth.',
        zh: '本届社团由 Benignity 更名为 Ignisia PTNK（2025 年 10 月）。Gen 4.0 招新手册回顾了 Pinocchia 工作坊（2025 年 12 月 27 日）、援助越南中部同胞，以及春节前夕的 300 份爱心餐。2026 年夏天还有探访 Truyền Tin 之家和社团日展位。',
      },
      image: '',
    },
    {
      name: 'Gen 4.0',
      period: { vi: 'Ignisia PTNK · 10/2026 – 10/2027', en: 'Ignisia PTNK · Oct 2026 – Oct 2027', zh: 'Ignisia PTNK · 2026 年 10 月 – 2027 年 10 月' },
      body: {
        vi: 'Nhiệm kỳ hiện tại, tuyển thành viên từ 17/09 đến 10/10/2026 với 8 ban. Mùa cuối năm 2026 có gian hàng “Thời Niên Khiếu” mừng 30 năm trường, bộ ấn phẩm “Wrapped in Wonder” và workshop Springlebell.',
        en: 'The current term, recruiting from 17 September to 10 October 2026 for 8 departments. Late 2026 brings the “Thời Niên Khiếu” booth for the school’s 30th anniversary, the “Wrapped in Wonder” collection and the Springlebell workshop.',
        zh: '当前一届，2026 年 9 月 17 日至 10 月 10 日招新，共 8 个部门。2026 年底有庆祝建校 30 周年的 “Thời Niên Khiếu” 展位、“Wrapped in Wonder” 周边系列和 Springlebell 工作坊。',
      },
      image: '',
    },
  ],

  /* Mô tả công việc từng ban, nhiệm kỳ Gen 4.0 (xem src/data/jdContent.js). */
  jd: JD,

  join: {
    title: { vi: 'Muốn đi cùng thì sao', en: 'Want to come along?', zh: '想一起同行吗？' },
    body: {
      vi: 'Mỗi nhiệm kỳ bọn mình mở đơn tuyển thành viên qua một form đăng ký, kèm mô tả công việc từng ban. Nếu bạn muốn góp một tia lửa, hãy theo dõi Fanpage và đăng ký khi đơn đang mở. Muốn đóng góp hoặc đồng hành theo cách khác thì nhắn cho bọn mình qua Fanpage hoặc email.',
      en: 'Each term we open recruitment through a sign-up form, with a job description for every department. If you want to add a spark, follow our Fanpage and apply when recruitment is open. To donate or support us in another way, message us on our Fanpage or by email.',
      zh: '每一届我们都会通过报名表招新，并附上各部门的工作说明。如果你想添一点火星，请关注我们的粉丝页，并在招新开放时报名。若想捐赠或以其他方式同行，欢迎通过粉丝页或邮件联系我们。',
    },
  },
};
