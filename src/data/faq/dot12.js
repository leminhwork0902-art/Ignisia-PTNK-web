import { f } from './_h.js';
import { JOURNEY_SEED } from '../journeySeed.js';

/* Hỏi đáp bổ sung của Đợt 12: tính năng mới (bản đồ, thêm vào lịch, thiệp cảm ơn, biểu mẫu nhà tài trợ) và các mốc Hành trình
 * chưa có câu riêng. Mỗi câu chỉ ghi điều web thật sự làm hoặc dữ kiện có trong Hành trình. */

export const DOT12_CAMPAIGNS = [
  f('camp-map-use', 'campaigns', 'Dùng bản đồ thiện nguyện thế nào?', 'How do I use the charity map?', '怎样使用公益地图？',
    'Kéo để di chuyển bản đồ. Phóng to, thu nhỏ bằng nút + và −, bằng phím + và − khi bản đồ đang được chọn, bằng hai ngón tay trên điện thoại, hoặc giữ Ctrl (⌘ trên Mac) rồi cuộn chuột. Cuộn chuột bình thường vẫn cuộn trang, bản đồ không tự nhảy. Bấm vào một ghim để xem thẻ tóm tắt ngay dưới bản đồ.',
    'Drag to move the map. Zoom with the + and − buttons, the + and − keys while the map is focused, two fingers on a phone, or hold Ctrl (⌘ on Mac) and scroll. A plain scroll still scrolls the page and never makes the map jump. Tap a pin to open its summary card right below the map.',
    '拖动即可移动地图。可用 + 和 − 按钮、地图获得焦点时的 + 和 − 键、手机上双指缩放，或按住 Ctrl（Mac 为 ⌘）并滚动来缩放。普通滚动仍然滚动页面，地图不会乱跳。点击图钉即可在地图下方查看摘要卡片。', 'ban do cach dung keo phong to thu nho zoom'),
  f('camp-map-legend', 'campaigns', 'Ghim khác hình khác màu trên bản đồ nghĩa là gì?', 'What do the different pin shapes and colours on the map mean?', '地图上不同形状和颜色的图钉是什么意思？',
    'Có ba nhóm. Trường học là hình vuông màu cam đậm, workshop là hình tròn màu xanh dương, mái ấm và điểm trao quà là hình ngôi nhà màu xanh lá. Mỗi nhóm có cả hình dáng riêng nên người khó phân biệt màu vẫn nhận ra được.',
    'There are three groups. Schools are dark-orange squares, workshops are blue circles, and shelters or gift stops are green house shapes. Each group also has its own shape, so people who find colours hard to tell apart can still read the map.',
    '共分三类：学校是深橙色方块，工作坊是蓝色圆形，福利院和赠礼点是绿色房屋形状。每一类还有各自的形状，色觉不便的人也能看懂。', 'ban do mau hinh ghim chu thich trường workshop mái ấm'),
  f('camp-map-gen', 'campaigns', 'Lọc bản đồ theo từng Gen được không?', 'Can I filter the map by generation?', '地图可以按届别筛选吗？',
    'Được. Phía trên bản đồ có hàng nút theo Gen. Chọn một Gen thì chỉ còn các địa điểm của nhiệm kỳ đó, chọn lại "Tất cả" để xem đủ.',
    'Yes. A row of generation buttons sits above the map. Pick one and only that term’s places remain; choose “All” to see everything again.',
    '可以。地图上方有一排按届别划分的按钮。选择某一届后只显示该届的地点，再选“全部”即可看到全部。', 'ban do loc gen thế hệ'),
  f('camp-map-approx', 'campaigns', 'Vị trí ghim trên bản đồ có chính xác không?', 'Are the pins on the map exactly where things happened?', '地图上的图钉位置准确吗？',
    'Địa điểm có địa chỉ cụ thể thì ghim nằm đúng chỗ đó. Nếu mới biết khu vực (quận, xã) thì ghim đặt ở trung tâm khu vực ấy và thẻ tóm tắt ghi rõ đây là vị trí gần đúng. Web không rải điểm ngẫu nhiên để cho đẹp bản đồ.',
    'A place with a specific address is pinned exactly there. If only the area (district or commune) is known, the pin sits at the centre of that area and the summary card says the position is approximate. The site never scatters random dots to make the map look fuller.',
    '有具体地址的地点，图钉就标在原处。如果只知道大致区域（郡或乡），图钉会放在该区域中心，并在摘要卡片上注明位置仅为大致位置。网站不会为了让地图好看而随机撒点。', 'ban do vi tri chinh xac gan dung'),
  f('camp-map-modes', 'campaigns', 'Ba nút "Cụm TP.HCM", "Toàn Việt Nam", "Phóng to địa điểm" làm gì?', 'What do the “HCMC Cluster”, “All Vietnam” and “Zoom to pin” buttons do?', '“胡志明市核心圈”“越南全景”“放大查看地点”三个按钮有什么用？',
    '"Cụm TP.HCM" phóng vào vùng có nhiều hoạt động nhất của câu lạc bộ. "Toàn Việt Nam" thu nhỏ để thấy cả các điểm ở tỉnh xa. "Phóng to địa điểm" đưa bản đồ tới địa điểm bạn đang chọn.',
    '“HCMC Cluster” zooms into the area with the most club activity. “All Vietnam” zooms out to include the provinces farther away. “Zoom to pin” takes the map to the place you have selected.',
    '“胡志明市核心圈”会放大到社团活动最集中的区域；“越南全景”缩小以显示较远省份的地点；“放大查看地点”会把地图移到您选中的地点。', 'ban do nut che do cum tphcm toan viet nam'),
  f('camp-map-directions', 'campaigns', 'Chỉ đường tới một địa điểm trên bản đồ thế nào?', 'How do I get directions to a place on the map?', '怎样获取地图上某个地点的路线？',
    'Chọn ghim, rồi bấm "Chỉ đường" trên thẻ tóm tắt. Google Maps mở ở thẻ mới với điểm đến đã điền sẵn. Bản đồ của web không xin quyền đọc vị trí của bạn.',
    'Select a pin, then press “Directions” on the summary card. Google Maps opens in a new tab with the destination filled in. The site’s own map never asks for your location.',
    '选中图钉后，点击摘要卡片上的“路线”，会在新标签页打开 Google 地图并自动填好目的地。网站自带的地图不会请求您的位置权限。', 'ban do chi duong google maps'),
  f('camp-map-tiles', 'campaigns', 'Bản đồ hiện ô trống hoặc không tải được nền thì sao?', 'The map shows blank tiles or the background will not load; what now?', '地图显示空白或底图加载不出来怎么办？',
    'Nền bản đồ tải từ OpenStreetMap. Khi mạng yếu hoặc trình chặn quảng cáo chặn, web hiện một dòng thông báo thay vì để bạn chờ vô hạn. Các ghim vẫn hiển thị. Bạn thử tải lại trang hoặc tắt trình chặn cho trang này.',
    'The map background comes from OpenStreetMap. When the connection is weak or an ad blocker interferes, the site shows a short notice instead of leaving you waiting. The pins still appear. Try reloading the page or turning the blocker off for this site.',
    '地图底图来自 OpenStreetMap。网络较差或被广告拦截器拦截时，网站会显示一行提示，而不是让您一直等待，图钉仍会显示。请尝试刷新页面，或对本站关闭拦截器。', 'ban do khong tai duoc o trong openstreetmap'),
  f('camp-cal-how', 'campaigns', 'Thêm một sự kiện hoặc workshop vào lịch điện thoại thế nào?', 'How do I add an event or workshop to my phone calendar?', '怎样把活动或工作坊加入手机日历？',
    'Bấm "Thêm vào lịch" ở thẻ chiến dịch hoặc ở Thời khóa biểu. Chọn Google Calendar (mở thẻ mới, bạn bấm lưu) hoặc tải tệp .ics để mở bằng Apple Calendar, Outlook và các ứng dụng lịch khác.',
    'Press “Add to calendar” on the campaign card or in the Timetable. Choose Google Calendar (it opens in a new tab and you press save) or download the .ics file to open in Apple Calendar, Outlook and other calendar apps.',
    '在项目卡片或课表中点击“添加到日历”。可选择 Google 日历（在新标签页打开，您点击保存即可），或下载 .ics 文件，用 Apple 日历、Outlook 等日历应用打开。', 'them vao lich google calendar ics'),
  f('camp-cal-sessions', 'campaigns', 'Workshop có nhiều ca thì thêm vào lịch thế nào?', 'How do I add a workshop that has several sessions to my calendar?', '工作坊有多个场次时怎样加入日历？',
    'Mỗi ca có một dòng riêng trong menu "Thêm vào lịch" để bạn chọn đúng ca mình tham gia. Ví dụ workshop "Springlebell" có Ca 1 (09:00–11:30) và Ca 2 (14:00–16:30) ngày 20/12/2026.',
    'Each session has its own line in the “Add to calendar” menu so you can pick the one you attend. For example, the “Springlebell” workshop has Session 1 (09:00–11:30) and Session 2 (14:00–16:30) on 20 December 2026.',
    '“添加到日历”菜单里每个场次都有单独一行，您可以选择自己参加的那一场。例如“Springlebell”工作坊在 2026 年 12 月 20 日有第 1 场（09:00–11:30）和第 2 场（14:00–16:30）。', 'them vao lich nhieu ca springlebell ca 1 ca 2'),
  f('camp-cal-remind', 'campaigns', 'Sự kiện thêm vào lịch có nhắc trước không?', 'Does an event I add to my calendar remind me beforehand?', '加入日历的活动会提前提醒吗？',
    'Tệp .ics có sẵn lời nhắc trước 1 ngày, và với sự kiện có giờ cụ thể thì thêm nhắc trước 1 giờ. Với liên kết Google Calendar, bạn tự đặt nhắc trong ứng dụng khi lưu sự kiện.',
    'The .ics file carries a reminder one day ahead, plus one hour ahead for events with a set time. With the Google Calendar link you set your own reminder in the app when you save the event.',
    '.ics 文件自带提前 1 天的提醒，有具体时间的活动还会加上提前 1 小时的提醒。使用 Google 日历链接时，保存活动时请在应用内自行设置提醒。', 'lich nhac truoc ics nhac nho'),
  f('camp-cal-tz', 'campaigns', 'Giờ trong lịch tính theo múi giờ nào?', 'Which time zone do the calendar times use?', '日历中的时间按哪个时区计算？',
    'Giờ sự kiện được ghi theo giờ Việt Nam (UTC+7). Ứng dụng lịch tự quy đổi sang múi giờ trên máy của bạn, nên bạn ở nước khác vẫn thấy đúng thời điểm.',
    'Event times are recorded in Vietnam time (UTC+7). Your calendar app converts them to your device’s time zone, so you see the right moment even from another country.',
    '活动时间按越南时间（UTC+7）记录。日历应用会自动换算为您设备所在的时区，因此在其他国家也能看到正确的时刻。', 'lich mui gio gio viet nam utc'),
  f('camp-cal-tentative', 'campaigns', 'Vì sao có ghi chú "giờ dự kiến" trong lịch?', 'Why does the calendar entry say the time is tentative?', '为什么日历里写着“暂定时间”？',
    'Khi ban tổ chức chưa chốt giờ chính thức, web ghi chú "giờ dự kiến" trong mô tả sự kiện và đánh dấu sự kiện là chưa chắc chắn trong tệp .ics. Bạn theo dõi trang chiến dịch hoặc Fanpage để biết giờ chính thức.',
    'When the organisers have not yet fixed the official time, the site adds a “tentative time” note to the event description and marks the event as tentative in the .ics file. Follow the campaign page or the Fanpage for the official time.',
    '主办方尚未确定正式时间时，网站会在活动描述中加注“暂定时间”，并在 .ics 文件中把活动标记为暂定。请关注项目页面或粉丝专页获取正式时间。', 'lich gio du kien chua chot tentative'),
];

export const DOT12_DONATE = [
  f('don-thankcard', 'donate', 'Thiệp cảm ơn là gì và tạo ở đâu?', 'What is the thank-you card and where do I make it?', '感谢卡是什么，在哪里生成？',
    'Đăng nhập, mở "Ủng hộ của tôi". Ở mỗi khoản đã ghi nhận có nút "Tải ảnh" để tạo thiệp cảm ơn dạng ảnh PNG 1080×1350, và nút "Chia sẻ" nếu thiết bị của bạn hỗ trợ. Không chia sẻ được thì ảnh tự tải về máy.',
    'Sign in and open “My support”. Each recorded gift has a “Download” button that makes a 1080×1350 PNG thank-you card, and a “Share” button if your device supports it. If sharing is not possible the image is simply downloaded.',
    '登录后打开“我的捐款”。每笔已记录的捐款都有“下载图片”按钮，可生成 1080×1350 的 PNG 感谢卡；设备支持时还有“分享”按钮。无法分享时图片会直接下载到设备。', 'thiep cam on the cam on tai anh png chia se'),
  f('don-thankcard-amount', 'donate', 'Thiệp cảm ơn có in số tiền tôi ủng hộ không?', 'Does the thank-you card print the amount I gave?', '感谢卡会印出我捐的金额吗？',
    'Mặc định là không, vì ảnh thường được đăng công khai. Nếu muốn, bạn tick ô "Hiện số tiền trên thiệp cảm ơn" trước khi tải ảnh.',
    'Not by default, because the picture is often posted publicly. If you want it, tick “Show the amount on the thank-you card” before you download the image.',
    '默认不会，因为图片常常会公开发布。如果需要，请在下载前勾选“在感谢卡上显示金额”。', 'thiep cam on so tien an hien'),
  f('don-thankcard-lookup', 'donate', 'Tôi chưa có tài khoản, làm sao lấy thiệp cảm ơn?', 'I have no account. How do I get the thank-you card?', '我没有账号，怎么获取感谢卡？',
    'Không cần tài khoản. Mở trang của chiến dịch bạn đã ủng hộ, vào tab "Sao kê", gõ mã nội dung chuyển khoản hoặc số tham chiếu của ngân hàng vào ô "Giao dịch của tôi" rồi bấm "Tải thiệp". Gõ ít nhất 6 ký tự; chỉ gõ mã chung của chiến dịch thì chưa đủ để nhận ra riêng bạn.',
    'You do not need an account. Open the page of the campaign you gave to, go to the “Statement” tab, type your transfer message code or the bank reference number into the “My gift” box and press “Download card”. Type at least 6 characters; the shared campaign code alone cannot point to you.',
    '不需要账号。打开你捐款的项目页面，进入“流水”标签，在“我的捐赠”框中输入转账备注代码或银行参考号，然后点击“下载卡片”。至少输入 6 个字符；只输入项目通用代码无法识别到你。', 'tra cuu giao dich cua toi lay thiep cam on khong can dang nhap ma tham chieu'),
  f('don-scam-other-account', 'donate', 'Có người nhắn bảo tôi chuyển tiền vào số tài khoản khác thì sao?', 'Someone messaged me to send money to a different account; what should I do?', '有人让我把钱转到别的账户，该怎么办？',
    'Câu lạc bộ chỉ nhận chuyển khoản vào tài khoản ghi ở trang "Tài khoản thiện nguyện". Nếu ai nhắn bạn chuyển vào số khác, đó không phải của câu lạc bộ. Đừng chuyển tiền và hãy báo lại cho tụi mình qua email hoặc Fanpage.',
    'The club only accepts transfers to the account shown on the “Charity account” page. If anyone asks you to send money to another number, it is not the club. Do not transfer, and tell us by email or on the Fanpage.',
    '社团只接受转入“公益账户”页面所列账户的捐款。如果有人让您转到其他账号，那不是社团的账号。请不要转账，并通过邮件或粉丝专页告诉我们。', 'lua dao gia mao tai khoan khac canh bao chuyen tien'),
  f('don-copy-account', 'donate', 'Tôi sao chép số tài khoản và nội dung chuyển khoản nhanh được không?', 'Can I copy the account number and transfer note quickly?', '可以快速复制账号和转账备注吗？',
    'Được. Ở trang "Tài khoản thiện nguyện", mỗi dòng số tài khoản và nội dung chuyển khoản có nút sao chép. Sao chép xong, bạn dán vào ứng dụng ngân hàng để tránh gõ sai.',
    'Yes. On the “Charity account” page, the account number and the transfer note each have a copy button. Paste them into your banking app to avoid typos.',
    '可以。在“公益账户”页面，账号和转账备注每一行都有复制按钮，复制后粘贴到银行应用中即可避免输错。', 'sao chep copy so tai khoan noi dung chuyen khoan'),
];

export const DOT12_CONTACT = [
  f('con-sponsor-form', 'contact', 'Tôi để lại lời nhắn hợp tác cho câu lạc bộ ở đâu?', 'Where do I leave a partnership message for the club?', '我在哪里给社团留下合作留言？',
    'Mở trang "Dành cho nhà tài trợ" và điền biểu mẫu ở cuối trang: đơn vị, người liên hệ, email hoặc số điện thoại (ít nhất một), hình thức đồng hành, ngân sách dự kiến, thời gian và lời nhắn. Bạn cần tick đồng ý để câu lạc bộ lưu thông tin và liên hệ lại.',
    'Open the “For sponsors” page and fill in the form at the bottom: organisation, contact person, email or phone (at least one), how you would like to help, estimated budget, timing and a note. You must tick the consent box so the club can store your details and get back to you.',
    '打开“致赞助商”页面，填写页面底部的表单：单位、联系人、邮箱或电话（至少填一项）、合作方式、预计预算、时间和留言。需要勾选同意，社团才能保存您的信息并与您联系。', 'tai tro bieu mau loi nhan hop tac form'),
  f('con-sponsor-private', 'contact', 'Ai xem được lời nhắn tôi gửi qua biểu mẫu nhà tài trợ?', 'Who can see the message I send through the sponsor form?', '谁能看到我通过赞助表单发送的留言？',
    'Chỉ Ban Điều hành và Ban Dev. Web chỉ lưu lời nhắn, không tự gửi thư cho bạn; Ban Điều hành sẽ liên hệ lại qua email hoặc số điện thoại bạn để lại. Để chặn gửi dồn dập, mỗi email chỉ gửi được tối đa 3 lần mỗi ngày.',
    'Only the Executive Board and the Dev department. The site just stores the message and does not email you automatically; the Executive Board will contact you by the email or phone you left. To stop spam, one email can send at most 3 times a day.',
    '仅执行委员会和技术组可以查看。网站只保存留言，不会自动给您发邮件；执行委员会会通过您留下的邮箱或电话联系您。为防止刷屏，同一个邮箱每天最多提交 3 次。', 'tai tro rieng tu ai xem loi nhan gioi han'),
  f('con-sponsor-price', 'contact', 'Mức tài trợ cố định là bao nhiêu?', 'What is the fixed sponsorship price?', '赞助有固定价格吗？',
    'Tụi mình chưa niêm yết mức tài trợ cố định. Hình thức và quyền lợi được thống nhất riêng theo từng chiến dịch hoặc workshop, nên bạn cứ để lại ngân sách dự kiến trong biểu mẫu để hai bên trao đổi.',
    'We do not publish fixed sponsorship prices. The format and benefits are agreed separately for each campaign or workshop, so just leave your estimated budget in the form and we will talk it through.',
    '我们没有公布固定的赞助价格。合作形式与权益按每个项目或工作坊单独商定，您只需在表单中填写预计预算，我们再沟通。', 'tai tro gia muc tai tro bao nhieu'),
  f('con-sponsor-kinds', 'contact', 'Có những hình thức đồng hành nào cho nhà tài trợ?', 'What ways can a sponsor get involved?', '赞助方有哪些参与方式？',
    'Biểu mẫu có sáu lựa chọn: tài trợ bằng tiền, tài trợ hiện vật, cho mượn địa điểm, đối tác truyền thông, chia sẻ chuyên môn hoặc hướng dẫn workshop, và hình thức khác. Bạn chọn được nhiều lựa chọn cùng lúc.',
    'The form offers six options: cash support, in-kind gifts, lending a venue, media partner, sharing expertise or mentoring a workshop, and something else. You can pick several at once.',
    '表单提供六个选项：资金赞助、实物赞助、提供场地、媒体合作、专业分享或工作坊指导，以及其他方式，可同时多选。', 'tai tro hinh thuc doi tac truyen thong dia diem hien vat'),
  f('con-sponsor-deck', 'contact', 'Tôi gửi hồ sơ giới thiệu đơn vị của mình thế nào?', 'How do I send my organisation’s profile?', '怎样发送我所在单位的介绍资料？',
    'Biểu mẫu không nhận tệp đính kèm. Bạn dán một liên kết https (ví dụ thư mục Google Drive đã mở quyền xem) vào ô "Liên kết hồ sơ giới thiệu". Liên kết http thường sẽ bị từ chối.',
    'The form does not take file attachments. Paste an https link (for example a Google Drive folder with view access) into the “Link to your profile or deck” field. Plain http links are rejected.',
    '表单不接收附件。请把 https 链接（例如已开放查看权限的 Google 云端硬盘文件夹）粘贴到“介绍资料链接”一栏，普通 http 链接会被拒绝。', 'ho so gioi thieu deck link drive tai tro'),
  f('con-sponsor-impact', 'contact', 'Những con số "đã làm được" ở trang nhà tài trợ lấy từ đâu?', 'Where do the “what we have done” figures on the sponsor page come from?', '赞助商页面上“我们已经做成的事”的数字来自哪里？',
    'Lấy thẳng từ mục Hành trình của web, vốn được đối chiếu với ấn phẩm và bài tổng kết trên Fanpage của câu lạc bộ. Nguồn ghi "hơn" thì web cũng ghi "hơn". Chỗ nào chưa có số liệu thì tụi mình để trống chứ không ước chừng.',
    'They come straight from the Journey section of the site, which was checked against the club’s publications and Fanpage wrap-up posts. Where the source says “over”, the site says “over”. Where there is no figure we leave it blank instead of guessing.',
    '这些数字直接取自网站的“历程”栏目，已对照社团出版物和粉丝专页总结帖核对。来源写“超过”，网站也写“超过”。没有数据的地方我们留空，不做估算。', 'so lieu tac dong hanh trinh nguon tai tro'),
  f('con-sponsor-mediakit', 'contact', 'Câu lạc bộ có hồ sơ giới thiệu (Media Kit) không?', 'Does the club have a media kit?', '社团有媒体资料包吗？',
    'Nút xem Media Kit chỉ hiện trên trang "Dành cho nhà tài trợ" sau khi Ban Điều hành đăng liên kết. Chưa thấy nút thì bạn nhắn Fanpage để được gửi trực tiếp.',
    'The media-kit button only appears on the “For sponsors” page once the Executive Board has published a link. If you do not see it, message the Fanpage and we will send it directly.',
    '只有执行委员会发布链接后，“致赞助商”页面才会出现媒体资料包按钮。若没有看到，请给粉丝专页留言，我们会直接发送。', 'media kit ho so nang luc gioi thieu'),
];

/* ---- Mốc Hành trình chưa có câu riêng: dựng thẳng từ journeySeed.js để không lệch số liệu ---- */
const JOURNEY_FAQ_IDS = ['moc-2023-08', 'laocong-2023-11-16', 'vo83-2025-02-15', 'reverie-2025-06-01', 'longdat-2025-09-02', 'photobooth-2025-11-15', 'nguoi-lai-do-2025-11-20', 'thoi-nien-khieu-2026-11-10'];

const when = (e, lang) => {
  const [y, m, d] = String(e.happenedOn || '').split('-');
  const exact = !e.approx && d;
  if (lang === 'vi') return exact ? `ngày ${d}/${m}/${y}` : `khoảng tháng ${m}/${y}`;
  if (lang === 'zh') return exact ? `${y} 年 ${Number(m)} 月 ${Number(d)} 日` : `约 ${y} 年 ${Number(m)} 月`;
  const mon = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(m) - 1];
  return exact ? `${Number(d)} ${mon} ${y}` : `around ${mon} ${y}`;
};

export const DOT12_JOURNEY = JOURNEY_FAQ_IDS.map((id) => JOURNEY_SEED.find((e) => e.id === id))
  .filter(Boolean)
  .map((e) => {
    const gifts = (lang) => (e.gifts && e.gifts[lang] ? { vi: ` Quà và vật phẩm: ${e.gifts[lang]}.`, en: ` Gifts and supplies: ${e.gifts[lang]}.`, zh: ` 礼品与物资：${e.gifts[lang]}。` }[lang] : '');
    return f(`hist-j-${e.id}`, 'history',
      `${e.title.vi}: diễn ra khi nào, ở đâu?`,
      `${e.title.en}: when and where?`,
      `${e.title.zh}：何时何地？`,
      `${e.note.vi} Thời gian: ${when(e, 'vi')}.${gifts('vi')}`,
      `${e.note.en} Time: ${when(e, 'en')}.${gifts('en')}`,
      `${e.note.zh} 时间：${when(e, 'zh')}。${gifts('zh')}`,
      `${e.title.vi} hanh trinh moc lich su`);
  });

export const DOT12_FAQ = [...DOT12_CAMPAIGNS, ...DOT12_DONATE, ...DOT12_CONTACT, ...DOT12_JOURNEY];
