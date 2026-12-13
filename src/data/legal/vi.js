// Nội dung tiếng Việt của "Pháp lý & Quyền dữ liệu".
// Đánh dấu trong câu chữ:  **chữ đậm**   __chữ kiểu mã__ (dùng cho số tài khoản, mã IGN...).
// Các con số (ngày xử lý, điểm...) lấy từ biến c nên không gõ cứng ở đây.

import { LEGAL_UPDATED } from './constants';

export default (c) => ({
  ui: {
    title: 'Pháp lý & quyền dữ liệu',
    close: 'Đóng',
    updated: `Cập nhật lần cuối: ${LEGAL_UPDATED.vi}`,
    disclaimer:
      'Trang này giải thích bằng lời dễ hiểu và không thay thế văn bản pháp luật. Khi có khác biệt, quy định của pháp luật được ưu tiên.',
    email: 'Gửi email cho CLB',
    fanpage: 'Nhắn fanpage',
    tabs: {
      summary: 'Tóm tắt',
      privacy: 'Quyền riêng tư',
      rights: 'Quyền của bạn',
      minors: 'Dưới 18 tuổi',
      terms: 'Điều khoản & quỹ',
      faq: 'Hỏi & đáp',
    },
  },
  tabs: {
    summary: [
      {
        t: 'note',
        text: 'Đọc trong 1 phút: mình lấy ít thông tin nhất có thể, giữ riêng tư theo mặc định, và bạn luôn là người quyết định.',
      },
      { t: 'h', text: 'Những điều quan trọng nhất' },
      {
        t: 'ul',
        items: [
          '**Chỉ cần email và họ tên** để có tài khoản. Ngày sinh, số điện thoại, địa chỉ… là tùy chọn và chỉ mình bạn xem được.',
          '**Trang cá nhân công khai** chỉ gồm những gì bạn tự điền: tên hiển thị, ảnh, giới thiệu và liên kết mạng xã hội.',
          '**Không bán dữ liệu, không quảng cáo**, không gắn công cụ theo dõi của bên thứ ba.',
          '**Điểm đóng góp:** tên bạn được ẩn trên bảng xếp hạng cho đến khi chính bạn bật công khai.',
          '**Sao kê quỹ là công khai** (tên người gửi, số tiền, nội dung chuyển khoản). Muốn ẩn danh, bạn chỉ cần nhắn cho mình.',
          '**Bạn có quyền** xem, sửa, tải về, xóa dữ liệu hoặc rút lại sự đồng ý bất cứ lúc nào.',
          '**Dưới 16 tuổi?** Hãy xin phép cha mẹ hoặc người giám hộ trước khi đăng ký.',
        ],
      },
      { t: 'h', text: 'Cần mình giúp?' },
      {
        t: 'p',
        text: `Gửi email hoặc nhắn fanpage, mình sẽ trả lời trong ${c.sla.replyDays} ngày làm việc.`,
      },
      { t: 'contact' },
      { t: 'goto', tab: 'faq', text: 'Xem các câu hỏi thường gặp' },
    ],

    privacy: [
      { t: 'p', text: 'Phần này kể rõ mình lưu gì về bạn, để làm gì và ai giúp mình lưu giữ nó.' },
      { t: 'h', text: '1. Mình thu thập những gì?' },
      {
        t: 'cards',
        items: [
          {
            title: 'Tài khoản',
            text: 'Email, họ tên và mật khẩu. Mật khẩu được lưu dưới dạng mã hóa một chiều nên mình không đọc được. Nếu bạn đăng nhập bằng Google, Google gửi cho mình tên, email và ảnh đại diện công khai. Dùng để tạo tài khoản, gửi mã OTP và bảo vệ tài khoản. Nếu bạn vào web bằng link mời của một thành viên (có ?ref=), tên đăng nhập công khai của người mời được nhớ trên trình duyệt của bạn 30 ngày và, nếu bạn tạo tài khoản, được ghi kèm hồ sơ để CLB biết ai đã mời. Không có phần thưởng nào gắn với việc này.',
          },
          {
            title: 'Hồ sơ công khai',
            text: 'Tên hiển thị, tên người dùng, ảnh đại diện, ảnh bìa, giới thiệu và liên kết mạng xã hội do bạn tự điền. Ai vào trang cá nhân của bạn cũng thấy.',
          },
          {
            title: 'Hồ sơ riêng tư (tùy chọn)',
            text: 'Giới tính, ngày sinh, số điện thoại, email liên hệ, địa chỉ và bí danh nhà hảo tâm. Bạn có thể bỏ trống. Các mục này không hiện công khai.',
          },
          {
            title: 'Hoạt động trên Bảng tin',
            text: 'Bài đăng, bình luận, lượt tim và lượt theo dõi của bạn.',
          },
          {
            title: 'Điểm đóng góp',
            text: 'Ngày bạn đăng nhập (tính theo giờ Việt Nam), điểm cộng từ khoản ủng hộ có mã nhà hảo tâm của bạn và điểm do quản trị viên điều chỉnh. Mã nhà hảo tâm (__IGN…__) là mã ngẫu nhiên để ghép khoản chuyển với đúng tài khoản.',
          },
          {
            title: 'Sao kê quỹ',
            text: 'Tên người gửi, nội dung chuyển khoản, số tiền và thời gian do ngân hàng hoặc ví cung cấp, được nhập vào Google Sheets của CLB rồi hiện công khai. Mình không thu thập số dư, mật khẩu hay thông tin thẻ của bạn.',
          },
          {
            title: 'Trò chuyện với Bé Lửa',
            text: 'Câu hỏi của bạn được gửi qua máy chủ của website tới dịch vụ AI (Groq) để tạo câu trả lời. Website không lưu cuộc trò chuyện vào cơ sở dữ liệu của CLB. Chỉ khi bạn bấm nút thích hoặc không thích, câu hỏi và câu trả lời đó mới được lưu ẩn danh (đã che email, số điện thoại, mật khẩu) để CLB sửa Bé Lửa. Số lượt hỏi mỗi ngày được đếm theo tài khoản, hoặc theo một mã băm của địa chỉ IP và trình duyệt, không lưu IP gốc. Vì vậy đừng nhập mật khẩu, mã OTP hay thông tin cá nhân vào khung chat.',
          },
          {
            title: 'Câu hỏi gửi cho CLB',
            text: 'Khi Bé Lửa chưa trả lời được, bạn có thể bấm "Gửi câu hỏi cho CLB". Câu hỏi được che email, số điện thoại, mật khẩu rồi lưu lại để Ban Điều hành đọc. Cách liên hệ (email hoặc số điện thoại) là tùy chọn và chỉ được lưu khi bạn tích đồng ý. Chỉ Ban Điều hành và Ban Dev đọc được.',
          },
          {
            title: 'Nhật ký làm việc (chỉ thành viên CLB)',
            text: 'Khi thành viên CLB mở khung "Làm task / Nộp task", hệ thống ghi lại thời điểm mở và thoát, thời gian làm, lựa chọn "đã xong / chưa xong" cùng ghi chú một dòng (nếu có), việc nộp bài, kết quả duyệt và các lần đổi link tài liệu. Nhật ký không ghi nội dung bạn gõ trong Google Docs hay Sheets. Thành viên chỉ xem được nhật ký của mình; Trưởng/Phó ban, Ban điều hành và nhóm Web Developer xem được nhật ký của các task thuộc phạm vi mình quản lý. Website không cho sửa hay xóa từng dòng nhật ký.',
          },
          {
            title: 'Kỹ thuật và chống robot',
            text: 'Cloudflare Turnstile kiểm tra bạn là người thật. Các nhà cung cấp hạ tầng có thể ghi nhật ký kỹ thuật (địa chỉ IP, thời gian truy cập) để vận hành và chống lạm dụng. Khi trang bị lỗi, trình duyệt gửi về một bản ghi lỗi đã lược bỏ thông tin cá nhân (nội dung lỗi, trang đang mở, phiên bản web) để Ban Dev sửa. Trình duyệt của bạn nhớ ngôn ngữ, phiên đăng nhập và trạng thái đã đọc thông báo.',
          },
        ],
      },
      { t: 'h', text: '2. Ai giúp mình xử lý dữ liệu?' },
      { t: 'p', text: 'Mình dùng các dịch vụ dưới đây, mỗi nơi chỉ cho đúng một việc:' },
      {
        t: 'cards',
        compact: true,
        items: [
          { title: 'Supabase', text: 'Cơ sở dữ liệu và đăng nhập.' },
          { title: 'Vercel', text: 'Lưu trữ website và chạy các tác vụ máy chủ.' },
          { title: 'Cloudinary', text: 'Lưu ảnh do bạn tải lên.' },
          { title: 'Brevo', text: 'Gửi email chứa mã OTP.' },
          { title: 'Cloudflare Turnstile', text: 'Chống robot.' },
          {
            title: 'Google',
            text: 'Đăng nhập bằng Google (nếu bạn chọn), Google Sheets và Apps Script cho sao kê, bản đồ và tài liệu nhúng.',
          },
          { title: 'Groq', text: 'Tạo câu trả lời cho Bé Lửa.' },
          {
            title: 'Facebook, TikTok',
            text: 'Chỉ khi bạn xem nội dung nhúng hoặc bấm liên kết sang đó. Họ có chính sách riêng.',
          },
        ],
      },
      {
        t: 'note',
        text: 'Máy chủ của một số nhà cung cấp có thể đặt ngoài Việt Nam. Mình không bán hay chia sẻ dữ liệu của bạn cho mục đích quảng cáo.',
      },
      { t: 'h', text: '3. Giữ trong bao lâu?' },
      {
        t: 'p',
        text: 'Dữ liệu tài khoản được giữ đến khi bạn xóa tài khoản hoặc yêu cầu xóa. Sao kê thu chi là sổ sách của quỹ, nên dòng giao dịch (số tiền, ngày, chiến dịch) được giữ lại để minh bạch, nhưng bạn có thể yêu cầu ẩn tên. Nhật ký kỹ thuật do nhà cung cấp hạ tầng tự xóa theo chính sách của họ. Phản hồi thích hoặc không thích dành cho Bé Lửa giữ tối đa 90 ngày, câu hỏi gửi cho CLB giữ tối đa 180 ngày, bản ghi lỗi trình duyệt giữ tối đa 60 ngày, bộ đếm lượt hỏi chỉ giữ vài ngày. Sau đó hệ thống tự xóa.',
      },
      { t: 'h', text: '4. Bảo vệ dữ liệu' },
      {
        t: 'ul',
        items: [
          'Kết nối được mã hóa bằng HTTPS.',
          'Đăng nhập bằng email có thêm bước mã OTP gửi về hộp thư. Tài khoản quản trị còn có thêm lớp xác thực bằng ứng dụng.',
          'Dữ liệu chia ba cấp quyền: khách, thành viên CLB và quản trị viên. Các bảng dữ liệu được khóa, chỉ truy cập qua những hàm có kiểm tra quyền.',
          'Chỉ rất ít quản trị viên và người quản lý hạ tầng truy cập được dữ liệu riêng tư, và chỉ khi cần vận hành, bảo mật hoặc xử lý yêu cầu của bạn.',
          'Nếu có sự cố ảnh hưởng đến dữ liệu của bạn, mình sẽ báo cho bạn và cơ quan có thẩm quyền theo quy định.',
        ],
      },
      { t: 'goto', tab: 'rights', text: 'Xem quyền của bạn và cách yêu cầu' },
    ],

    rights: [
      {
        t: 'p',
        text: 'Theo **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** (có hiệu lực từ 01/01/2026), dữ liệu của bạn là của bạn. Các quyền của bạn (Điều 4) gồm:',
      },
      {
        t: 'ul',
        items: [
          'Được biết dữ liệu của mình được xử lý như thế nào.',
          'Đồng ý, không đồng ý, hoặc rút lại sự đồng ý.',
          'Xem, chỉnh sửa hoặc yêu cầu chỉnh sửa dữ liệu.',
          'Yêu cầu cung cấp bản sao dữ liệu.',
          'Yêu cầu xóa, hạn chế hoặc phản đối việc xử lý.',
          'Khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường khi bị vi phạm.',
        ],
      },
      { t: 'h', text: 'Tự làm ngay trên website' },
      {
        t: 'ul',
        items: [
          'Mở **Trang cá nhân** để xem và sửa thông tin của bạn.',
          'Trong Trang cá nhân, tắt **Công khai điểm của tôi** để ẩn tên khỏi bảng xếp hạng (mặc định đã tắt).',
          'Đăng xuất bất cứ lúc nào. Thông tin phiên đăng nhập trên thiết bị sẽ được xóa.',
        ],
      },
      { t: 'h', text: 'Nhờ mình giúp' },
      {
        t: 'ol',
        items: [
          'Gửi email hoặc nhắn fanpage, nói rõ bạn muốn gì (xem, sửa, tải về, xóa, ẩn danh, rút đồng ý…).',
          'Ghi kèm email tài khoản. Nếu liên quan đến sao kê, ghi thêm thời gian chuyển khoản và số tiền (hoặc mã giao dịch).',
          'Mình có thể hỏi thêm vài thông tin để chắc đó đúng là bạn, tránh người khác mạo danh xin xóa dữ liệu của bạn.',
          `Mình phản hồi trong ${c.sla.replyDays} ngày làm việc.`,
        ],
      },
      { t: 'contact' },
      { t: 'h', text: 'Cam kết thời gian xử lý' },
      {
        t: 'cards',
        compact: true,
        items: [
          { title: 'Ẩn tên trên sao kê', text: `Trong vòng ${c.sla.anonymizeDays} ngày làm việc.` },
          {
            title: 'Xóa tài khoản và dữ liệu cá nhân',
            text: `Trong vòng ${c.sla.deleteDays} ngày làm việc.`,
          },
          {
            title: 'Các yêu cầu khác',
            text: 'Trong thời hạn luật cho phép, và nhanh hơn nếu có thể.',
          },
        ],
      },
      {
        t: 'small',
        text: 'Theo Nghị định 356/2025/NĐ-CP (Điều 5), mức tối đa là: xem, sửa, lấy bản sao 10 ngày; rút đồng ý, hạn chế, phản đối 15 ngày; xóa 20 ngày. Nếu có bên xử lý dữ liệu hoặc bên thứ ba tham gia thì lần lượt là 15, 20 và 30 ngày, và có thể gia hạn một lần khi cần. Mình cam kết làm nhanh hơn các mốc này.',
      },
      { t: 'h', text: 'Ẩn danh trên sao kê' },
      {
        t: 'p',
        text: 'Sao kê là sổ thu chi công khai của quỹ, nên mình không xóa dòng giao dịch (số tiền, ngày, chiến dịch). Nhưng mình có thể đổi tên người gửi thành “Nhà hảo tâm ẩn danh” và che phần định danh trong nội dung chuyển khoản. Hồ sơ giao dịch gốc nằm ở ngân hàng hoặc ví của bạn, mình không kiểm soát được phần đó.',
      },
      { t: 'h', text: 'Khi xóa tài khoản' },
      {
        t: 'p',
        text: 'Hồ sơ, ảnh và dữ liệu hoạt động gắn với tài khoản sẽ được xóa hoặc gỡ danh tính. Bản sao lưu và nhật ký kỹ thuật ở nhà cung cấp hạ tầng sẽ tự hết hạn theo chính sách của họ.',
      },
      {
        t: 'note',
        text: 'Chưa hài lòng với cách mình xử lý? Bạn có quyền khiếu nại tới cơ quan nhà nước có thẩm quyền về bảo vệ dữ liệu cá nhân.',
      },
      { t: 'goto', tab: 'faq', text: 'Xem các câu hỏi thường gặp' },
    ],

    minors: [
      { t: 'p', text: 'Nhiều bạn dùng website này là học sinh. Mình muốn các bạn dùng thật an toàn.' },
      {
        t: 'cards',
        items: [
          {
            title: 'Dưới 16 tuổi',
            text: 'Theo Luật Trẻ em 2016, trẻ em là người dưới 16 tuổi. Luật Bảo vệ dữ liệu cá nhân có quy định riêng cho dữ liệu của trẻ em (Điều 24), trong đó cần có sự đồng ý của cha mẹ hoặc người giám hộ. Vì vậy hãy xin phép trước khi đăng ký. Khi tích vào ô đồng ý lúc đăng ký, bạn xác nhận điều đó.',
          },
          {
            title: 'Từ 16 đến dưới 18 tuổi',
            text: 'Theo Bộ luật Dân sự, bạn vẫn là người chưa thành niên. Mình khuyên bạn cho cha mẹ biết và cùng đọc trang này.',
          },
        ],
      },
      { t: 'h', text: 'Mặc định đã bảo vệ bạn' },
      {
        t: 'ul',
        items: [
          'Thông tin riêng tư (ngày sinh, số điện thoại, địa chỉ…) không bao giờ hiện công khai.',
          'Tên và ảnh của bạn trên bảng xếp hạng bị ẩn cho đến khi bạn tự bật.',
          'Bạn có thể xóa tài khoản bất cứ lúc nào.',
        ],
      },
      { t: 'h', text: 'Vài lời nhắn để an toàn' },
      {
        t: 'ul',
        items: [
          'Đừng đăng ảnh giấy tờ, số điện thoại, địa chỉ nhà hay lịch trình đi lại của bạn hoặc của người khác.',
          'Không ai trong CLB sẽ hỏi mật khẩu hay mã OTP của bạn. Nếu có người hỏi, đó là lừa đảo. Hãy báo cho mình.',
          'Thấy nội dung làm bạn khó chịu, hoặc thấy ảnh và thông tin của mình bị đăng khi chưa đồng ý? Báo ngay để mình gỡ.',
        ],
      },
      { t: 'h', text: 'Dành cho phụ huynh và người giám hộ' },
      {
        t: 'p',
        text: 'Bạn có quyền yêu cầu xem, sửa hoặc xóa dữ liệu của con. Hãy gửi email, mình sẽ xác minh rồi xử lý.',
      },
      { t: 'contact' },
    ],

    terms: [
      { t: 'h', text: '1. Mình là ai' },
      {
        t: 'p',
        text: `**${c.name}** là câu lạc bộ thiện nguyện của học sinh Trường Phổ thông Năng khiếu (ĐHQG-HCM). Website này giúp mình gây quỹ, công khai thu chi và kết nối cộng đồng.`,
      },
      { t: 'h', text: '2. Nguyên tắc khi dùng website' },
      {
        t: 'ul',
        items: [
          'Tôn trọng nhau. Không đăng nội dung xúc phạm, kỳ thị, spam hay lừa đảo.',
          'Không đăng thông tin cá nhân của người khác khi chưa được họ đồng ý.',
          'Không mạo danh người khác, không tìm cách phá hoại, dò quét hay vượt qua cơ chế bảo mật.',
          'Nội dung bạn đăng thuộc về bạn và bạn chịu trách nhiệm về nó. Bằng việc đăng, bạn cho phép CLB hiển thị nội dung đó trên website này.',
          'CLB có thể ẩn nội dung vi phạm, và khóa tài khoản nếu vi phạm nghiêm trọng hoặc lặp lại.',
        ],
      },
      { t: 'h', text: '3. Quỹ thiện nguyện' },
      {
        t: 'p',
        text: `Mọi khoản đóng góp qua tài khoản chính thức __${c.account}__ (${c.owner}) được ghi nhận trên bảng sao kê công khai và dùng đúng mục đích của từng chiến dịch.`,
      },
      {
        t: 'ul',
        items: [
          `Hãy ghi mã chiến dịch trong nội dung chuyển khoản (ví dụ __${c.syntax}__). Nếu không ghi mã, khoản đóng góp được đưa vào Quỹ chung IGNISIA để hỗ trợ các dự án đang triển khai.`,
          'Chỉ chuyển tiền vào tài khoản được công bố trên website này. CLB không nhờ bạn chuyển vào tài khoản cá nhân khác.',
          'Sao kê được cập nhật khoảng 15 phút một lần.',
          'Sau mỗi dự án, Ban Điều Hành công bố hóa đơn giải ngân, ảnh trao tặng và thư cảm ơn ở thẻ chiến dịch tương ứng.',
        ],
      },
      { t: 'h', text: '4. Chuyển nhầm tiền' },
      {
        t: 'p',
        text: `Nếu chuyển nhầm, hãy báo càng sớm càng tốt kèm biên lai. Mình sẽ đối soát và hoàn trả khi có đủ căn cứ, trong vòng ${c.sla.wrongTransferDays} ngày làm việc kể từ khi nhận đủ thông tin. Nếu khoản tiền đã được giải ngân cho chiến dịch, mình sẽ trao đổi riêng với bạn để tìm cách xử lý hợp lý.`,
      },
      { t: 'h', text: '5. Điểm đóng góp' },
      {
        t: 'ul',
        items: [
          '1 điểm cho mỗi ngày đăng nhập (tính theo giờ Việt Nam).',
          `1 điểm cho mỗi ${c.perPoint} ủng hộ, tối đa ${c.maxPts} điểm cho mỗi khoản, và chỉ khi nội dung chuyển khoản có mã nhà hảo tâm __IGN…__ của bạn.`,
          'Điểm mang tính ghi nhận và khích lệ, không quy đổi ra tiền hay quà. Quản trị viên có thể điều chỉnh khi phát hiện nhầm lẫn hoặc gian lận.',
        ],
      },
      { t: 'h', text: '6. Hình ảnh và thông tin của người được hỗ trợ' },
      {
        t: 'p',
        text: 'Ảnh và thông tin của người thụ hưởng, nhất là trẻ em, chỉ được đăng khi có sự đồng ý của họ hoặc của cha mẹ, người giám hộ, và hạn chế chi tiết nhận dạng như địa chỉ nhà hay số điện thoại.',
      },
      { t: 'h', text: '7. Thay đổi' },
      {
        t: 'p',
        text: `Khi các điều khoản thay đổi đáng kể, mình sẽ cập nhật trang này và thông báo trên website. Phiên bản hiện tại: ${LEGAL_UPDATED.vi}.`,
      },
    ],

    faq: [
      {
        t: 'faq',
        items: [
          {
            q: 'Mình có phải cung cấp ngày sinh, số điện thoại, địa chỉ không?',
            a: 'Không. Chỉ email và họ tên là cần thiết để có tài khoản. Các mục còn lại là tùy chọn, và nếu bạn điền thì cũng chỉ mình bạn xem được.',
          },
          {
            q: 'Ai nhìn thấy thông tin trên trang cá nhân của mình?',
            a: 'Người khác chỉ thấy tên hiển thị, tên người dùng, ảnh đại diện, ảnh bìa, giới thiệu và các liên kết mạng xã hội do bạn tự điền. Ngày sinh, số điện thoại, địa chỉ và email liên hệ không bao giờ hiện công khai.',
          },
          {
            q: 'Tên mình có hiện trên bảng xếp hạng không?',
            a: 'Không, trừ khi bạn tự bật “Công khai điểm của tôi” trong Trang cá nhân. Mặc định bạn chỉ xuất hiện với tên “Chiến sĩ ẩn danh” cùng hạng và số điểm.',
          },
          {
            q: 'Mình ủng hộ nhưng không muốn lộ tên thì sao?',
            a: `Nhắn fanpage hoặc gửi email kèm thời gian và số tiền chuyển khoản. Mình sẽ đổi tên hiển thị thành “Nhà hảo tâm ẩn danh” trong vòng ${c.sla.anonymizeDays} ngày làm việc.`,
          },
          {
            q: 'Mã IGN… trong nội dung chuyển khoản là gì? Có lộ danh tính không?',
            a: 'Đó là mã ngẫu nhiên giúp hệ thống cộng điểm đúng tài khoản. Mã có hiện trên sao kê công khai nhưng người ngoài không biết mã ấy của ai. Bạn không bắt buộc dùng mã, chỉ là nếu không dùng thì không được cộng điểm.',
          },
          {
            q: 'Mình dưới 16 tuổi có đăng ký được không?',
            a: 'Được, nếu có sự đồng ý của cha mẹ hoặc người giám hộ. Hãy xin phép trước và cùng đọc trang này nhé.',
          },
          {
            q: 'Xóa tài khoản như thế nào, mất bao lâu?',
            a: `Gửi email hoặc nhắn fanpage, ghi kèm email tài khoản. Mình xử lý trong ${c.sla.deleteDays} ngày làm việc (luật cho phép tối đa 20 ngày) và báo lại khi xong.`,
          },
          {
            q: 'Bé Lửa có lưu cuộc trò chuyện của mình không?',
            a: 'Website không lưu nội dung chat vào cơ sở dữ liệu của CLB, trừ khi bạn bấm nút thích hoặc không thích (khi đó chỉ câu hỏi và câu trả lời đó được lưu ẩn danh tối đa 90 ngày) hoặc tự gửi câu hỏi cho CLB. Câu hỏi vẫn được gửi tới dịch vụ AI để tạo câu trả lời, nên đừng nhập thông tin cá nhân, mật khẩu hay mã OTP.',
          },
          {
            q: 'Dữ liệu của mình có bị bán hoặc dùng để quảng cáo không?',
            a: 'Không. Mình không bán dữ liệu, không chạy quảng cáo và không gắn công cụ theo dõi của bên thứ ba.',
          },
          {
            q: 'Dữ liệu được lưu ở đâu? Có ở nước ngoài không?',
            a: 'Dữ liệu nằm trên hạ tầng của Supabase, Vercel, Cloudinary và một số dịch vụ khác. Máy chủ của họ có thể đặt ngoài Việt Nam. Danh sách đầy đủ ở tab Quyền riêng tư.',
          },
          {
            q: 'Ai trong CLB xem được dữ liệu riêng tư của mình?',
            a: 'Chỉ một số ít quản trị viên và người quản lý hạ tầng, khi cần vận hành, bảo mật hoặc xử lý yêu cầu của bạn. Không ai được dùng vào việc khác.',
          },
          {
            q: 'Điểm đóng góp có đổi được tiền hay quà không?',
            a: 'Không. Điểm chỉ để ghi nhận và khích lệ tinh thần.',
          },
          {
            q: 'Admin có bao giờ hỏi mật khẩu hoặc mã OTP của mình không?',
            a: 'Không bao giờ. Nếu ai đó nhân danh CLB hỏi những thứ này, đó là lừa đảo. Đừng gửi và hãy báo cho mình.',
          },
          {
            q: 'Mình thấy ảnh hoặc thông tin của mình bị đăng khi chưa đồng ý thì sao?',
            a: `Báo ngay qua email hoặc fanpage kèm đường dẫn. Mình sẽ gỡ nhanh nhất có thể và phản hồi trong ${c.sla.replyDays} ngày làm việc.`,
          },
          {
            q: 'Mình phát hiện lỗ hổng bảo mật thì báo ở đâu?',
            a: 'Cảm ơn bạn! Hãy gửi email mô tả lỗi. Xin đừng công khai hoặc khai thác lỗi đó trước khi mình kịp sửa.',
          },
        ],
      },
      { t: 'contact' },
    ],
  },
});