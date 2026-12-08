/*
 * Mô tả công việc (JD) từng ban cho nhiệm kỳ Gen 4.0 (10/2026 – 10/2027).
 * Nguồn: bộ JD Gen 3.0 của Benignity PTNK, đã cập nhật nhiệm kỳ. Ban Điều hành và Ban Web Developer CHƯA có JD gốc,
 * nên hai ban đó để dòng "đang cập nhật" (Ban Điều hành sửa trên web: Quản lý nội dung > Giới thiệu > jd).
 * Mỗi mục có 3 bản vi / en / zh.
 */
const t = (vi, en, zh) => ({ vi, en, zh });

const PENDING = [t('Mô tả công việc của ban này đang được cập nhật.', 'The job description for this department is being updated.', '该部门的工作说明正在更新中。')];

export const JD = {
  title: t('Mô tả công việc các ban', 'Job descriptions by department', '各部门工作说明'),
  term: t('Nhiệm kỳ 10/2026 – 10/2027 (Gen 4.0)', 'Term Oct 2026 – Oct 2027 (Gen 4.0)', '任期 2026 年 10 月至 2027 年 10 月（第四代）'),
  note: t(
    'Nội dung dựa trên bộ mô tả công việc Gen 3.0, đã cập nhật nhiệm kỳ. Bạn xem bản đầy đủ bằng nút "Mô tả công việc" khi đơn tuyển đang mở.',
    'Based on the Gen 3.0 job descriptions, updated for the new term. See the full version through the “Job descriptions” button while recruitment is open.',
    '内容基于第三代的工作说明并已更新任期。招新开放期间可通过“工作说明”按钮查看完整版本。'
  ),
  general: {
    requirementsTitle: t('Yêu cầu chung', 'General requirements', '通用要求'),
    requirements: [
      t('Hoàn thành nhiệm kỳ từ tháng 10/2026 đến tháng 10/2027.', 'Complete the term from October 2026 to October 2027.', '完成 2026 年 10 月至 2027 年 10 月的任期。'),
      t('Có tinh thần thiện nguyện và yêu thích giúp đỡ người khác.', 'Have a volunteering spirit and enjoy helping others.', '有公益精神，乐于帮助他人。'),
      t('Làm việc nhóm tốt, thân thiện, cởi mở, biết lắng nghe và tôn trọng mọi người.', 'Work well in a team: friendly, open, a good listener who respects everyone.', '善于团队合作，友善开朗，懂得倾听并尊重他人。'),
      t('Xử lý tình huống và quản lý thời gian tốt; có trách nhiệm với công việc.', 'Handle situations and manage time well; take responsibility for the work.', '善于应对突发情况和管理时间，对工作负责。'),
      t('Sẵn sàng phối hợp với các ban khác khi cần.', 'Ready to cooperate with other departments when needed.', '需要时愿意与其他部门配合。'),
      t('Dành cho câu lạc bộ ít nhất 3 đến 4 tiếng mỗi tuần.', 'Give the club at least 3 to 4 hours a week.', '每周至少为社团投入 3 到 4 小时。'),
      t('Tham gia ít nhất 80% các buổi gặp mặt và hoạt động thiện nguyện trực tiếp.', 'Attend at least 80% of meetings and in-person charity activities.', '至少参加 80% 的例会和线下公益活动。'),
      t('Dùng tốt các công cụ như Email, Google Workspace, Facebook.', 'Use tools such as Email, Google Workspace and Facebook well.', '熟练使用邮箱、Google Workspace、Facebook 等工具。'),
    ],
    benefitsTitle: t('Quyền lợi chung', 'General benefits', '通用权益'),
    benefits: [
      t('Gặp gỡ, kết nối và mở rộng các mối quan hệ.', 'Meet people, build connections and widen your network.', '结识朋友，拓展人脉。'),
      t('Trau dồi kỹ năng sống qua những chuyến đi thiện nguyện và quá trình làm việc.', 'Build life skills through charity trips and teamwork.', '通过公益之行和日常工作锻炼生活技能。'),
      t('Tiếp xúc với hoàn cảnh thực tế của xã hội, mang giá trị tích cực cho cộng đồng.', 'See real social circumstances and bring positive value to the community.', '接触社会真实情况，为社区带来积极价值。'),
      t('Được cấp Giấy chứng nhận có mộc đỏ của Trường Phổ thông Năng khiếu khi hoàn thành tốt từ 80% khối lượng công việc được giao.', 'Receive a certificate with the red seal of Phổ thông Năng khiếu High School after completing at least 80% of your assigned work.', '完成不少于 80% 的分配工作后，可获得盖有普通高中天赋学校红章的证书。'),
    ],
  },
  departments: [
    {
      id: 'executive',
      name: t('Ban Điều Hành (Executive)', 'Executive Board', '执行委员会'),
      tasks: PENDING,
      skills: [],
    },
    {
      id: 'web',
      name: t('Ban Web Developer', 'Web Developer department', '网站开发组'),
      tasks: PENDING,
      skills: [],
    },
    {
      id: 'hr',
      name: t('Ban Hành chính – Nhân sự (HR-ER)', 'Administration & HR (HR-ER)', '行政人事部（HR-ER）'),
      tasks: [
        t('Quản lý tài chính câu lạc bộ, lập bảng thống kê và ghi chú rõ từng hạng mục.', 'Manage the club’s finances, keep statistics and note every item clearly.', '管理社团财务，制作统计表并清楚备注每个项目。'),
        t('Tìm kiếm và liên hệ các nhà tài trợ tiềm năng cho hoạt động của câu lạc bộ.', 'Find and contact potential sponsors for the club’s activities.', '寻找并联系潜在赞助商，支持社团活动。'),
        t('Kết nối, giải quyết mâu thuẫn nội bộ; đánh giá báo cáo tiến độ của các thành viên.', 'Connect members, resolve internal conflicts and review progress reports.', '联结成员、化解内部矛盾，并评估成员的进度报告。'),
        t('Quản lý, điều phối và nhắc nhở thành viên hoàn thành công việc.', 'Coordinate work and remind members to finish their tasks.', '统筹分配工作，提醒成员按时完成。'),
        t('Tổ chức các buổi bonding để gắn kết mọi người.', 'Organise bonding sessions that bring everyone together.', '组织团建活动，增进成员之间的感情。'),
      ],
      skills: [
        t('Hòa đồng, hoạt bát, tinh tế, giao tiếp tốt.', 'Sociable, lively, tactful, a good communicator.', '随和活泼、细心，沟通能力强。'),
        t('Tự chủ, chủ động, có trách nhiệm cao.', 'Self-driven, proactive and highly responsible.', '自律主动，责任心强。'),
        t('Linh hoạt, nhạy bén khi xin tài trợ và quản lý thành viên.', 'Flexible and quick-thinking when seeking sponsorship and managing members.', '在争取赞助和管理成员时灵活敏锐。'),
        t('Quản lý tài chính cẩn thận, tỉ mỉ.', 'Careful and meticulous with finances.', '理财谨慎细致。'),
      ],
    },
    {
      id: 'logs',
      name: t('Ban Hậu cần (Logs)', 'Logistics (Logs)', '后勤部（Logs）'),
      tasks: [
        t('Hỗ trợ lên kế hoạch cho câu lạc bộ trong sự kiện: nhân sự, hậu cần, tìm địa điểm, làm logs.', 'Help plan events: people, supplies, venues and logs.', '协助策划活动：人员、后勤、场地和 logs。'),
        t('Lên danh sách, khảo sát giá và liên hệ nhà cung cấp vật dụng cho chuyến đi và sự kiện.', 'List items, survey prices and contact suppliers for trips and events.', '列出清单、调研价格并联系供应商，筹备出行和活动用品。'),
        t('Sắp xếp thời gian, đưa ra lịch trình cụ thể cho các hoạt động thiện nguyện.', 'Schedule time and draw up detailed itineraries for charity activities.', '安排时间并制定公益活动的详细行程。'),
        t('Am hiểu cách vận hành và tổ chức một sự kiện cơ bản.', 'Understand how a basic event is run and organised.', '了解基本活动的运作与组织方式。'),
      ],
      skills: [
        t('Làm việc dưới áp lực cao, cam kết hoàn thành đúng hạn.', 'Work under high pressure and commit to deadlines.', '能承受高压，承诺按时完成。'),
        t('Có kỹ năng xã hội tốt như nấu nướng, giao tiếp, mua bán.', 'Good social skills such as cooking, communicating and shopping.', '具备烹饪、沟通、采购等生活技能。'),
        t('Linh hoạt, chủ động, tỉ mỉ, chu đáo; biết khảo sát và đối chiếu thị trường.', 'Flexible, proactive and thorough; able to survey and compare the market.', '灵活主动、细致周到，会调研和比价。'),
        t('Quản lý thời gian tốt, xử lý việc đột xuất hiệu quả.', 'Manage time well and handle sudden issues effectively.', '善于管理时间，高效处理突发事务。'),
        t('Dành thời gian tham gia công việc tổ chức chuyến đi và sự kiện.', 'Make time for organising trips and events.', '愿意投入时间参与出行与活动的筹办。'),
      ],
    },
    {
      id: 'content',
      name: t('Ban Nội dung (Content)', 'Content', '内容部'),
      tasks: [
        t('Soạn nội dung, viết caption cho các bài đăng của câu lạc bộ, chủ yếu về thiện nguyện.', 'Write content and captions for the club’s posts, mostly about charity.', '为社团帖子撰写文案和配文，主题以公益为主。'),
        t('Hỗ trợ ban Truyền thông đưa ra ý tưởng và nội dung thú vị cho các sự kiện.', 'Help the PR department with ideas and engaging content for events.', '协助宣传部为活动提供创意和有趣的内容。'),
        t('Với video và TikTok: hỗ trợ tìm ý tưởng và lên kịch bản.', 'For videos and TikTok: help find ideas and write scripts.', '对于视频和 TikTok：协助构思并撰写脚本。'),
        t('Chủ động học hỏi, chỉnh sửa và cải thiện bài viết của mình.', 'Keep learning, editing and improving your own writing.', '主动学习，不断修改并提升自己的文章。'),
      ],
      skills: [
        t('Viết thông thạo, sáng tạo, trau chuốt; biết tìm nội dung mới.', 'Fluent, creative and polished writing; able to find fresh content.', '文笔流畅有创意、用词考究，善于发掘新内容。'),
        t('Nắm bắt thị hiếu; linh hoạt khi giải quyết vấn đề.', 'Understand audience taste; flexible in solving problems.', '把握受众喜好，灵活解决问题。'),
        t('Tinh thần học hỏi và chia sẻ; chất văn gần gũi, tự sự, bắt kịp xu hướng.', 'Eager to learn and share; a warm, narrative voice that keeps up with trends.', '乐于学习分享，文风亲切、叙事感强，紧跟潮流。'),
      ],
    },
    {
      id: 'design',
      name: t('Ban Thiết kế (Design)', 'Design', '设计部'),
      tasks: [
        t('Tham gia xây dựng ý tưởng và hình ảnh cho các kế hoạch của câu lạc bộ.', 'Help build ideas and visuals for the club’s plans.', '参与构思社团各项计划的创意与视觉形象。'),
        t('Thiết kế bài đăng, sản phẩm truyền thông và ấn phẩm của dự án (merch, booklet, frame…).', 'Design posts, media products and project merchandise (merch, booklets, frames…).', '设计帖子、宣传物料和项目周边（merch、手册、相框等）。'),
        t('Phối hợp với ban Nội dung và Truyền thông để có hình ảnh bài đăng tốt nhất.', 'Work with Content and PR to get the best post visuals.', '与内容部和宣传部配合，打造最佳的帖子视觉。'),
      ],
      skills: [
        t('Thiết kế theo nội dung, biết dùng công cụ thiết kế.', 'Design to a brief and know how to use design tools.', '能按内容进行设计，会使用设计工具。'),
        t('Có mắt thẩm mỹ, tư duy màu sắc và bố cục tốt.', 'A good eye for aesthetics, colour and layout.', '审美好，色彩和构图思维佳。'),
        t('Có trách nhiệm, ham học hỏi; dùng được cơ bản Google Docs, Gmail, Drive, Sheets.', 'Responsible and eager to learn; basic Google Docs, Gmail, Drive and Sheets.', '有责任心、乐于学习；会基本使用 Google 文档、Gmail、云端硬盘和表格。'),
        t('Sáng tạo cá nhân, không vi phạm bản quyền.', 'Original work with no copyright infringement.', '保持个人原创，不侵犯版权。'),
      ],
    },
    {
      id: 'photo',
      name: t('Ban Nhiếp ảnh (Photography)', 'Photography', '摄影部'),
      tasks: [
        t('Chụp ảnh các sự kiện và hoạt động trong nhà, ngoài trời của câu lạc bộ.', 'Photograph the club’s indoor and outdoor events and activities.', '拍摄社团的室内外活动与事件。'),
        t('Thực hiện các bài chụp truyền thông và ấn phẩm quảng cáo.', 'Shoot photos for media posts and advertising materials.', '完成宣传帖子与广告物料的拍摄。'),
        t('Đảm bảo chất lượng hình ảnh và logo đối tác, nhà tài trợ, báo chí trên các kênh truyền thông.', 'Keep image quality and partner, sponsor and press logos correct across media channels.', '确保各宣传渠道上图片以及合作方、赞助商、媒体标志的质量。'),
      ],
      skills: [
        t('Dùng thuần thục máy ảnh, máy quay.', 'Skilled with cameras and camcorders.', '熟练使用相机和摄像机。'),
        t('Khả năng tốt về nghệ thuật và hình ảnh; cẩn thận, tỉ mỉ.', 'A good artistic and visual sense; careful and meticulous.', '艺术与影像感觉好，认真细致。'),
        t('Biết hậu kỳ ảnh cơ bản (Lightroom, Photoshop…).', 'Basic photo editing (Lightroom, Photoshop…).', '会基础后期（Lightroom、Photoshop 等）。'),
        t('Biết lắng nghe, tôn trọng ý kiến và góp ý xây dựng.', 'Listen, respect others’ views and give constructive feedback.', '善于倾听，尊重他人意见并提出建设性建议。'),
      ],
    },
    {
      id: 'pr',
      name: t('Ban Truyền thông (PR)', 'Communications (PR)', '宣传部（PR）'),
      tasks: [
        t('Lên ý tưởng truyền thông cho các chuỗi sự kiện (tuyển thành viên, workshop…).', 'Plan communications for event series (recruitment, workshops…).', '为系列活动（招新、工作坊等）策划宣传方案。'),
        t('Quảng bá và làm việc trực tiếp với bên hỗ trợ truyền thông, các câu lạc bộ khác trên mạng xã hội.', 'Promote the club and work directly with media partners and other clubs on social media.', '负责推广，并直接与媒体合作方及其他社团在社交平台上合作。'),
        t('Lập danh sách câu lạc bộ, hội nhóm tiềm năng để tương tác chéo và đăng thông tin.', 'List potential clubs and groups for cross-promotion and posting.', '列出潜在的社团和群组，用于互相推广和发布信息。'),
        t('Tham gia các chuyến thiện nguyện để thu thập tư liệu đăng bài.', 'Join charity trips to collect material for posts.', '参加公益之行以收集发帖素材。'),
        t('Định hướng hình ảnh và concept trên Facebook, Instagram, TikTok.', 'Set the visual direction and concept on Facebook, Instagram and TikTok.', '规划 Facebook、Instagram、TikTok 的形象与风格。'),
      ],
      skills: [
        t('Sáng tạo, cởi mở khi xây dựng ý tưởng truyền thông.', 'Creative and open when building communication ideas.', '构思宣传方案时有创意、思维开放。'),
        t('Thạo các nền tảng truyền thông; có kiến thức cơ bản về truyền thông.', 'At ease with media platforms and basic communications knowledge.', '熟悉各类传播平台，具备基础传播知识。'),
        t('Có trách nhiệm, đúng hạn; giao tiếp và diễn đạt rõ ràng.', 'Responsible and punctual; communicates clearly.', '有责任心、按时完成；沟通表达清晰。'),
        t('Học hỏi, quản lý thời gian; xử lý tình huống linh hoạt, nhạy bén.', 'Eager to learn, manages time, handles situations flexibly and sharply.', '乐于学习、善于管理时间，应变灵活敏锐。'),
      ],
    },
  ],
};
