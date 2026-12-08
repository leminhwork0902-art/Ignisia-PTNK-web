/* Cấu hình cho 4 bảng sửa được trong trang Quản lý nội dung: FAQ, ghi chú Bé Lửa, Tổ chức tin tưởng, Hành trình. */
import { clearFaqCache } from '../../lib/faqStore';
import { orgsStore, journeyStore } from '../../lib/orgsApp';
import { seedRowsForDb } from '../../lib/orgsCore';
import { pickText } from '../../lib/contentCore';
import {
  JOURNEY_KINDS,
  cleanFaqRow,
  cleanJourneyRow,
  cleanNoteRow,
  cleanOrgRow,
  ensureFaqSeeded,
  ensureOrgsSeeded,
  journeyAdminList,
  listRows,
  removeRow,
  saveRow,
  upsertRow,
} from '../../lib/manageCore';
import { FAQ_CATEGORIES, FAQ_SEED } from '../../data/faqSeed';
import { JOURNEY_SEED } from '../../data/journeySeed';

const STATUS = [
  ['published', ['Đang hiện', 'Published', '已发布']],
  ['draft', ['Bản nháp', 'Draft', '草稿']],
  ['hidden', ['Đã ẩn', 'Hidden', '已隐藏']],
];
const AUDIENCE = [
  ['public', ['Mọi người', 'Everyone', '所有人']],
  ['member', ['Chỉ thành viên', 'Members only', '仅成员']],
];

const asForm = (row, keys) => {
  const f = { ...row };
  keys.forEach((k) => {
    const v = row[k];
    f[k] = v && typeof v === 'object' ? { vi: v.vi || '', en: v.en || '', zh: v.zh || '' } : { vi: typeof v === 'string' ? v : '', en: '', zh: '' };
  });
  return f;
};

const KIND_NAMES = {
  workshop: ['Workshop / bán hàng gây quỹ', 'Workshop / fundraising sale', '工作坊 / 义卖筹款'],
  meals: ['Phát suất ăn', 'Meal giving', '派发餐食'],
  visit: ['Chuyến đi thiện nguyện', 'Charity trip', '公益行'],
  support: ['Hỗ trợ / trao quà', 'Support / gifts', '资助 / 赠礼'],
  publication: ['Ấn phẩm / truyền thông', 'Publication / media', '出版物 / 传播'],
  milestone: ['Cột mốc của CLB', 'Club milestone', '社团里程碑'],
  other: ['Khác', 'Other', '其他'],
};

export const FAQ_CONFIG = {
  id: 'faq',
  table: 'faq',
  noun: ['câu hỏi', 'question', '问题'],
  seedCount: FAQ_SEED.length,
  afterChange: () => clearFaqCache(),
  async load(client) {
    return listRows(client, 'faq', { order: 'sort', ascending: true, limit: 600 });
  },
  async ensureSeed(client) {
    return ensureFaqSeeded(client, FAQ_SEED);
  },
  searchText: (r) => `${r.id} ${pickText(r.q, 'vi')} ${pickText(r.a, 'vi')} ${r.category}`,
  title: (r, lang) => pickText(r.q, lang),
  meta: (r, tr) => [r.category, r.audience === 'member' ? tr('Chỉ thành viên', 'Members only', '仅成员') : '', r.link || ''].filter(Boolean),
  statusOf: (r) => r.status,
  blank: () => ({ id: '', category: 'general', q: { vi: '', en: '', zh: '' }, a: { vi: '', en: '', zh: '' }, kw: { vi: '', en: '', zh: '' }, link: '', audience: 'public', status: 'published', sort: 0 }),
  toForm: (r) => ({ ...asForm(r, ['q', 'a']), kw: { vi: (r.kw?.vi || []).join(', '), en: (r.kw?.en || []).join(', '), zh: (r.kw?.zh || []).join(', ') }, link: r.link || '' }),
  fields: [
    { name: 'q', type: 'triple', label: ['Câu hỏi', 'Question', '问题'] },
    { name: 'a', type: 'triplearea', label: ['Câu trả lời', 'Answer', '回答'] },
    { name: 'category', type: 'select', label: ['Nhóm', 'Category', '分类'], options: FAQ_CATEGORIES.map((c) => [c.id, [c.label.vi, c.label.en, c.label.zh]]).concat([['general', ['Khác', 'Other', '其他']]]) },
    { name: 'kw', type: 'kw', label: ['Từ khóa phụ (cách nhau bằng dấu phẩy)', 'Extra keywords (comma-separated)', '附加关键词（逗号分隔）'] },
    { name: 'link', type: 'text', label: ['Liên kết trong web (vd /gioi-thieu)', 'Link inside the site (e.g. /gioi-thieu)', '站内链接（如 /gioi-thieu）'] },
    { name: 'audience', type: 'select', label: ['Ai thấy', 'Who sees it', '谁可见'], options: AUDIENCE },
    { name: 'status', type: 'select', label: ['Trạng thái', 'Status', '状态'], options: STATUS },
  ],
  clean: (form, { rows, isNew }) => cleanFaqRow(form, { taken: new Set(rows.map((r) => r.id)), isNew }),
  save: (client, row, { isNew }) => saveRow(client, 'faq', row, { isNew }),
  remove: (client, row) => removeRow(client, 'faq', row.id),
  toggle: (r) => ({ patch: { id: r.id, status: r.status === 'hidden' ? 'published' : 'hidden' }, label: r.status === 'hidden' ? ['Hiện lại', 'Show', '重新显示'] : ['Ẩn', 'Hide', '隐藏'] }),
};

export const NOTES_CONFIG = {
  id: 'notes',
  table: 'bot_notes',
  noun: ['ghi chú', 'note', '笔记'],
  async load(client) {
    return listRows(client, 'bot_notes', { order: 'sort', ascending: true, limit: 300 });
  },
  searchText: (r) => `${r.title} ${r.body}`,
  title: (r) => r.title,
  meta: (r, tr) => [r.audience === 'member' ? tr('Chỉ thành viên', 'Members only', '仅成员') : ''].filter(Boolean),
  statusOf: (r) => r.status,
  blank: () => ({ title: '', body: '', audience: 'public', status: 'published', sort: 0 }),
  toForm: (r) => ({ ...r }),
  fields: [
    { name: 'title', type: 'text', label: ['Tiêu đề (để bạn dễ tìm)', 'Title (for you to find it)', '标题（便于查找）'] },
    { name: 'body', type: 'area', label: ['Nội dung Bé Lửa nên biết', 'What Bé Lửa should know', '小火苗应该知道的内容'], hint: ['Viết như đang kể cho một bạn mới. Không dán số tài khoản, mật khẩu hay thông tin cá nhân.', 'Write as if telling a newcomer. Never paste account numbers, passwords or personal data.', '像对新人讲解一样书写。不要粘贴账号、密码或个人信息。'] },
    { name: 'audience', type: 'select', label: ['Ai được nghe', 'Who it is for', '面向对象'], options: AUDIENCE },
    { name: 'status', type: 'select', label: ['Trạng thái', 'Status', '状态'], options: STATUS },
  ],
  clean: (form) => cleanNoteRow(form),
  save: (client, row, { isNew, editing }) => saveRow(client, 'bot_notes', isNew ? row : { ...row, id: editing.id }, { isNew }),
  remove: (client, row) => removeRow(client, 'bot_notes', row.id),
  toggle: (r) => ({ patch: { id: r.id, status: r.status === 'hidden' ? 'published' : 'hidden' }, label: r.status === 'hidden' ? ['Hiện lại', 'Show', '重新显示'] : ['Ẩn', 'Hide', '隐藏'] }),
};

export const ORGS_CONFIG = {
  id: 'orgs',
  table: 'trusted_orgs',
  noun: ['CLB', 'club', '社团'],
  seedCount: seedRowsForDb().length,
  afterChange: () => orgsStore.load(),
  async load(client) {
    return listRows(client, 'trusted_orgs', { order: 'sort', ascending: true, limit: 300 });
  },
  async ensureSeed(client) {
    return ensureOrgsSeeded(client, seedRowsForDb());
  },
  searchText: (r) => `${r.name} ${r.field || ''} ${r.description || ''}`,
  title: (r) => r.name,
  meta: (r, tr) => [r.field, r.recruiting ? tr('Đang tuyển', 'Recruiting', '招募中') : '', r.permission_ok ? tr('Đã được CLB đồng ý', 'Club agreed', '社团已同意') : tr('Chưa ghi nhận đồng ý', 'No consent noted', '未记录同意')].filter(Boolean),
  statusOf: (r) => (r.visible === false ? 'hidden' : 'published'),
  blank: () => ({ name: '', field: '', logo_url: '', href: '', description: '', recruiting: false, visible: true, permission_ok: false, sort: 0 }),
  toForm: (r) => ({ ...r, field: r.field || '', logo_url: r.logo_url || '', href: r.href || '', description: r.description || '' }),
  fields: [
    { name: 'name', type: 'text', label: ['Tên CLB', 'Club name', '社团名称'] },
    { name: 'field', type: 'text', label: ['Lĩnh vực', 'Field', '领域'] },
    { name: 'logo_url', type: 'image', label: ['Logo', 'Logo', '徽标'] },
    { name: 'href', type: 'text', label: ['Liên kết (https://…)', 'Link (https://…)', '链接 (https://…)'] },
    { name: 'description', type: 'area', label: ['Mô tả ngắn', 'Short description', '简介'] },
    { name: 'recruiting', type: 'bool', label: ['Đang tuyển thành viên', 'Currently recruiting', '正在招募'] },
    { name: 'permission_ok', type: 'bool', label: ['Đã được CLB đó đồng ý hiển thị (ghi chú nội bộ)', 'The club agreed to be shown (internal note)', '该社团已同意展示（内部备注）'] },
    { name: 'visible', type: 'bool', label: ['Hiện trên web', 'Show on the site', '在网站显示'] },
  ],
  clean: (form) => cleanOrgRow(form),
  save: (client, row, { isNew, editing }) => saveRow(client, 'trusted_orgs', isNew ? row : { ...row, id: editing.id }, { isNew }),
  remove: (client, row) => removeRow(client, 'trusted_orgs', row.id),
  toggle: (r) => ({ patch: { id: r.id, visible: r.visible === false }, label: r.visible === false ? ['Hiện lại', 'Show', '重新显示'] : ['Ẩn', 'Hide', '隐藏'] }),
};

export const JOURNEY_CONFIG = {
  id: 'journey',
  table: 'journey_entries',
  noun: ['mốc hành trình', 'journey entry', '历程节点'],
  afterChange: () => journeyStore.load(),
  async load(client) {
    const r = await listRows(client, 'journey_entries', { order: 'happened_on', ascending: false, limit: 500 });
    // Bảng chưa tạo vẫn cho xem bản gốc (chỉ đọc) để Ban Điều hành biết đang hiển thị gì.
    return r.ok ? { ok: true, rows: journeyAdminList(r.rows, JOURNEY_SEED) } : { ...r, rows: journeyAdminList([], JOURNEY_SEED) };
  },
  searchText: (r) => `${pickText(r.title, 'vi')} ${r.happened_on} ${r.kind}`,
  title: (r, lang) => pickText(r.title, lang),
  meta: (r, tr) => [`${r.approx ? tr('khoảng ', 'about ', '约 ') : ''}${String(r.happened_on).slice(0, 10)}`, r.kind, r.amount ? `${new Intl.NumberFormat('vi-VN').format(r.amount)} ₫` : '', r.meals ? `${r.meals} ${tr('suất ăn', 'meals', '份餐')}` : '', r.source === 'seed' ? tr('Bản gốc', 'Built-in', '内置') : ''].filter(Boolean),
  statusOf: (r) => (r.visible === false ? 'hidden' : 'published'),
  blank: () => ({ id: '', happened_on: '', approx: false, title: { vi: '', en: '', zh: '' }, kind: 'other', amount: 0, meals: 0, gifts: { vi: '', en: '', zh: '' }, note: { vi: '', en: '', zh: '' }, campaign_id: '', visible: true, sort: 0 }),
  toForm: (r) => ({ ...asForm(r, ['title', 'gifts', 'note']), happened_on: String(r.happened_on || '').slice(0, 10), campaign_id: r.campaign_id || '' }),
  fields: [
    { name: 'title', type: 'triple', label: ['Tên hoạt động', 'Activity name', '活动名称'] },
    { name: 'happened_on', type: 'date', label: ['Ngày diễn ra', 'Date', '日期'] },
    { name: 'approx', type: 'bool', label: ['Ngày / số liệu là ước lượng (hiện “khoảng”, cột nét đứt)', 'Date / figures are estimates (shown as “about”, dashed bar)', '日期 / 数据为估算（显示“约”，虚线柱）'] },
    { name: 'kind', type: 'select', label: ['Loại', 'Type', '类型'], options: JOURNEY_KINDS.map((k) => [k, KIND_NAMES[k] || [k, k, k]]) },
    { name: 'amount', type: 'number', label: ['Số tiền gây quỹ / hỗ trợ (VNĐ)', 'Amount raised / given (VND)', '筹款 / 资助金额（越南盾）'] },
    { name: 'meals', type: 'number', label: ['Số suất ăn', 'Meals', '餐数'] },
    { name: 'note', type: 'triplearea', label: ['Ghi chú', 'Note', '备注'] },
    { name: 'gifts', type: 'triplearea', label: ['Quà tặng', 'Gifts', '礼物'] },
    { name: 'campaign_id', type: 'text', label: ['Mã chiến dịch liên quan (tùy chọn)', 'Related campaign ID (optional)', '相关项目编号（可选）'] },
    { name: 'visible', type: 'bool', label: ['Hiện trên biểu đồ', 'Show on the chart', '在图表中显示'] },
  ],
  clean: (form, { rows, isNew }) => cleanJourneyRow(form, { taken: new Set(rows.map((r) => r.id)), isNew }),
  save: (client, row) => upsertRow(client, 'journey_entries', row),
  canDelete: (r) => r.source === 'db',
  remove: (client, row) => removeRow(client, 'journey_entries', row.id),
  toggle: (r) => ({ formPatch: { visible: r.visible === false }, label: r.visible === false ? ['Hiện lại', 'Show', '重新显示'] : ['Ẩn', 'Hide', '隐藏'] }),
};
