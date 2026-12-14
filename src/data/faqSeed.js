/* Bộ hỏi đáp gốc (seed) của IGNISIA PTNK: ~250 câu, mỗi câu đủ vi/en/zh.
 * Nguồn dữ kiện: nội dung web, 4 booklet của CLB, bộ mô tả công việc (JD) Gen 4.0. Không ghi cứng số tài khoản hay email.
 * Dùng ở: trang /hoi-dap, công cụ tìm kiếm, Bé Lửa (tầng FAQ mờ), script sinh SQL seed.
 * Quản trị viên có thể sửa/thêm trong "Quản lý nội dung → Hỏi đáp" (bảng faq trên Supabase); bản trong DB ghi đè bản seed theo id. */
import { ABOUT } from './faq/about.js';
import { HISTORY } from './faq/history.js';
import { DONATE } from './faq/donate.js';
import { CAMPAIGNS } from './faq/campaigns.js';
import { WEB } from './faq/web.js';
import { ACCOUNT } from './faq/account.js';
import { RECRUIT, DEPARTMENT_FAQ } from './faq/recruit.js';
import { MEMBERS } from './faq/members.js';
import { CONTACT } from './faq/contact.js';
import { BOT } from './faq/bot.js';
import { DOT12_FAQ } from './faq/dot12.js';
import { FAQ_ALIASES } from './faq/aliases.js';

export const FAQ_CATEGORIES = [
  { id: 'about', label: { vi: 'Về câu lạc bộ', en: 'About the club', zh: '关于社团' } },
  { id: 'history', label: { vi: 'Lịch sử & hoạt động', en: 'History & activities', zh: '历史与活动' } },
  { id: 'donate', label: { vi: 'Ủng hộ & minh bạch', en: 'Donating & transparency', zh: '捐款与透明' } },
  { id: 'campaigns', label: { vi: 'Chiến dịch', en: 'Campaigns', zh: '公益项目' } },
  { id: 'web', label: { vi: 'Dùng website', en: 'Using the website', zh: '使用网站' } },
  { id: 'account', label: { vi: 'Tài khoản & bảo mật', en: 'Account & security', zh: '账号与安全' } },
  { id: 'recruit', label: { vi: 'Tuyển thành viên', en: 'Joining the club', zh: '加入社团' } },
  { id: 'departments', label: { vi: 'Các ban', en: 'Departments', zh: '各部门' } },
  { id: 'members', label: { vi: 'Điểm & thành viên', en: 'Points & members', zh: '积分与成员' } },
  { id: 'contact', label: { vi: 'Liên hệ & hợp tác', en: 'Contact & partnership', zh: '联系与合作' } },
  { id: 'bot', label: { vi: 'Về Bé Lửa', en: 'About Bé Lửa', zh: '关于小火苗' } },
];

const FAQ_BASE = [
  ...ABOUT,
  ...HISTORY,
  ...DONATE,
  ...CAMPAIGNS,
  ...WEB,
  ...ACCOUNT,
  ...RECRUIT,
  ...DEPARTMENT_FAQ,
  ...MEMBERS,
  ...CONTACT,
  ...BOT,
  ...DOT12_FAQ,
];

/** Gắn cách hỏi tự nhiên (FAQ_ALIASES) vào từ khóa phụ của từng mục. */
export const FAQ_SEED = FAQ_BASE.map((e) => (FAQ_ALIASES[e.id] ? { ...e, kw: [e.kw, FAQ_ALIASES[e.id]].filter(Boolean).join(' | ') } : e));
