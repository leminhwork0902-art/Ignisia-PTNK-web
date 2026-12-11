// Đề xuất thay đổi của Trưởng/Phó ban và Thành viên CLB, chờ Ban điều hành duyệt.
// Lưu trong bảng `change_proposals` (xem supabase/dot-9.sql).
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { isTriple, safeContentUrl } from './contentCore';

export const PROPOSAL_KINDS = [
  'campaign',
  'campaign_delete',
  'schedule',
  'schedule_delete',
  'hub',
  'hub_delete',
  'member',
  'member_delete',
  'campaign_photo',
  'site_content',
];

export const PROPOSALS_CHANGED_EVENT = 'ignisia:proposals-changed';

export function notifyProposalsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROPOSALS_CHANGED_EVENT));
  }
}

export function proposalKindLabel(kind, tr) {
  switch (kind) {
    case 'campaign':
      return tr('Chiến dịch', 'Campaign', '项目');
    case 'campaign_delete':
      return tr('Xóa chiến dịch', 'Delete campaign', '删除项目');
    case 'schedule':
      return tr('Hoạt động CLB', 'Club activity', '社团活动');
    case 'schedule_delete':
      return tr('Xóa hoạt động', 'Delete activity', '删除活动');
    case 'hub':
      return tr('Điểm tiếp nhận', 'Collection point', '接收点');
    case 'hub_delete':
      return tr('Xóa điểm tiếp nhận', 'Delete collection point', '删除接收点');
    case 'member':
      return tr('Nhân sự', 'Team member', '成员');
    case 'member_delete':
      return tr('Xóa nhân sự', 'Delete member', '删除成员');
    case 'campaign_photo':
      return tr('Ảnh hậu trường', 'Behind-the-scenes photo', '幕后照片');
    case 'site_content':
      return tr('Nội dung trang web', 'Website content', '网站内容');
    default:
      return kind;
  }
}

export async function submitProposal({ kind, target = '', summary = '', payload = {} }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('not_configured');
  }
  if (!PROPOSAL_KINDS.includes(kind)) {
    throw new Error('invalid_kind');
  }
  const { data: { user } = {} } = await supabase.auth.getUser();
  if (!user) throw new Error('not_signed_in');

  const row = {
    kind,
    target_id: String(target || ''),
    summary: String(summary || '').slice(0, 240),
    payload: payload && typeof payload === 'object' ? payload : {},
    proposer_id: user.id,
    proposer_email: user.email || '',
    proposer_name: user.user_metadata?.full_name || user.user_metadata?.name || (user.email || '').split('@')[0],
  };

  const { data, error } = await supabase
    .from('change_proposals')
    .insert(row)
    .select()
    .single();
  if (error) throw error;
  notifyProposalsChanged();
  return data;
}

export async function fetchProposals({ status = null, limit = 50 } = {}) {
  if (!isSupabaseConfigured || !supabase) return [];
  let q = supabase
    .from('change_proposals')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export async function reviewProposal(id, status, note = '') {
  if (!isSupabaseConfigured || !supabase) throw new Error('not_configured');
  const { data: { user } = {} } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('change_proposals')
    .update({
      status,
      review_note: String(note || '').slice(0, 400),
      reviewed_by: user?.id || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  notifyProposalsChanged();
  return data;
}

export function proposalErrorMessage(err, tr) {
  if (err && typeof err.userMessage === 'string' && err.userMessage.trim()) {
    return err.userMessage;
  }
  const msg = String(err?.message || err || '');
  if (msg.includes('not_configured')) {
    return tr('Chưa kết nối máy chủ dữ liệu nên chưa gửi được đề xuất.', 'Data server is not connected, so the proposal cannot be sent.', '未连接数据服务器，无法提交提案。');
  }
  if (msg.includes('not_signed_in')) {
    return tr('Bạn cần đăng nhập để gửi đề xuất.', 'Please sign in to send a proposal.', '请先登录再提交提案。');
  }
  if (msg.includes('invalid_site_content')) {
    return tr('Đề xuất nội dung không đầy đủ khóa hoặc dữ liệu nên chưa thể áp dụng.', 'The content proposal is missing its section key or value and cannot be applied.', '该内容提案缺少键名或内容，无法应用。');
  }
  if (msg.includes('row-level security') || msg.includes('permission') || msg.includes('42501')) {
    return tr('Tài khoản hiện tại không có quyền thực hiện thao tác này.', 'Your account does not have permission for this action.', '当前账户无权执行此操作。');
  }
  if (msg.includes('not_found')) {
    return tr('Mục liên quan không còn tồn tại để áp dụng đề xuất này.', 'The related item no longer exists to apply this proposal.', '关联项目已不存在，无法应用该提案。');
  }
  return tr('Không gửi / duyệt được đề xuất. Bạn thử lại sau ít phút.', 'Could not send or review the proposal. Please try again shortly.', '无法提交或审核提案，请稍后再试。');
}

export function summarizeCampaignChange(prev, next, tr) {
  if (!prev) {
    return tr(`Đề xuất thêm chiến dịch “${next.title}”`, `Propose new campaign “${next.title}”`, `提议新增项目“${next.title}”`);
  }
  return tr(`Đề xuất sửa chiến dịch “${next.title}”`, `Propose edits to campaign “${next.title}”`, `提议修改项目“${next.title}”`);
}

/* ------------------------------------------------ So sánh Trước / Sau cho site_content */
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const FIELD_LABELS = {
  title: ['Tiêu đề', 'Title', '标题'],
  subtitle: ['Tiêu đề phụ', 'Subtitle', '副标题'],
  eyebrow: ['Nhãn trên', 'Eyebrow', '顶部标签'],
  badge: ['Huy hiệu', 'Badge', '徽章'],
  lead: ['Đoạn mở đầu', 'Lead', '导语'],
  intro: ['Giới thiệu', 'Intro', '简介'],
  summary: ['Tóm tắt', 'Summary', '摘要'],
  desc: ['Mô tả', 'Description', '描述'],
  description: ['Mô tả', 'Description', '描述'],
  body: ['Nội dung', 'Body', '正文'],
  text: ['Nội dung', 'Text', '文本'],
  name: ['Tên', 'Name', '名称'],
  role: ['Vai trò', 'Role', '角色'],
  label: ['Nhãn', 'Label', '标签'],
  value: ['Giá trị', 'Value', '数值'],
  unit: ['Đơn vị', 'Unit', '单位'],
  quote: ['Trích dẫn', 'Quote', '引语'],
  author: ['Tác giả', 'Author', '作者'],
  date: ['Ngày', 'Date', '日期'],
  year: ['Năm', 'Year', '年份'],
  tag: ['Thẻ', 'Tag', '标签'],
  cta: ['Nút kêu gọi', 'CTA', '行动按钮'],
  button: ['Nút bấm', 'Button', '按钮'],
  question: ['Câu hỏi', 'Question', '问题'],
  q: ['Câu hỏi', 'Question', '问题'],
  answer: ['Câu trả lời', 'Answer', '回答'],
  a: ['Câu trả lời', 'Answer', '回答'],
  url: ['Liên kết', 'Link', '链接'],
  href: ['Liên kết', 'Link', '链接'],
  image: ['Hình ảnh', 'Image', '图片'],
  photo: ['Ảnh', 'Photo', '照片'],
  cover: ['Ảnh bìa', 'Cover', '封面'],
  caption: ['Chú thích ảnh', 'Caption', '图片说明'],
  items: ['Danh sách mục', 'Items', '列表项'],
  steps: ['Các bước', 'Steps', '步骤'],
  points: ['Điểm chính', 'Points', '要点'],
  pillars: ['Trụ cột', 'Pillars', '支柱'],
  departments: ['Các ban', 'Departments', '部门'],
  milestones: ['Cột mốc', 'Milestones', '里程碑'],
  stats: ['Số liệu', 'Stats', '数据'],
  faqs: ['Hỏi đáp', 'FAQs', '常见问题'],
  enabled: ['Bật hiển thị', 'Enabled', '启用'],
};

const IMAGE_KEY_RE = /(image|img|photo|avatar|cover|banner|logo|thumbnail|poster)/i;
const IMAGE_URL_RE = /^(\/images\/|https?:\/\/.+\.(png|jpe?g|webp|gif|svg)(\?.*)?$)/i;

function translateFieldKey(key, tr) {
  const hit = FIELD_LABELS[key];
  if (hit) return tr(hit[0], hit[1], hit[2]);
  return String(key);
}

function formatScalar(val, tr) {
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean') return val ? tr('Có / Bật', 'Yes / On', '是 / 开启') : tr('Không / Tắt', 'No / Off', '否 / 关闭');
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function itemHint(item) {
  if (!isPlainObject(item)) return '';
  const keys = ['title', 'name', 'label', 'q', 'question', 'year', 'tag', 'id'];
  for (const k of keys) {
    const v = item[k];
    const raw = isTriple(v) ? (v.vi || v.en || v.zh || '') : (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
    const clean = raw.trim();
    if (clean) return clean.length > 30 ? `${clean.slice(0, 30)}…` : clean;
  }
  return '';
}

function looksLikeImageField(lastKey, beforeText, afterText) {
  const sample = afterText || beforeText || '';
  if (!sample) return false;
  if (!safeContentUrl(sample)) return false;
  return IMAGE_KEY_RE.test(String(lastKey || '')) || IMAGE_URL_RE.test(sample);
}

/**
 * Tạo danh sách các dòng khác biệt (Trước / Sau) giữa hai giá trị `site_content`.
 * Hỗ trợ chuỗi, số, boolean, object đa ngôn ngữ { vi, en, zh }, object thường và mảng.
 * Mỗi phần tử: { id, label, before, after, change: 'added'|'removed'|'changed', isImage }
 */
export function buildContentDiffRows(before, after, tr, { maxRows = 150 } = {}) {
  const T = tr || ((vi) => vi);
  const rows = [];
  let truncated = false;

  const pushRow = (pathParts, lastKey, beforeText, afterText) => {
    if (beforeText === afterText) return;
    if (rows.length >= maxRows) {
      truncated = true;
      return;
    }
    const change = !beforeText && afterText ? 'added' : beforeText && !afterText ? 'removed' : 'changed';
    const label = pathParts.length ? pathParts.join(' › ') : T('Nội dung mục', 'Section content', '板块内容');
    rows.push({
      id: `${rows.length}-${label}`,
      label,
      before: beforeText,
      after: afterText,
      change,
      isImage: looksLikeImageField(lastKey, beforeText, afterText),
    });
  };

  const walk = (a, b, pathParts, lastKey, depth) => {
    if (rows.length >= maxRows) {
      truncated = true;
      return;
    }
    if (a === b) return;
    if (depth > 8) {
      pushRow(pathParts, lastKey, formatScalar(a, T), formatScalar(b, T));
      return;
    }

    // Object đa ngôn ngữ { vi, en, zh }
    if (isTriple(a) || isTriple(b)) {
      for (const lang of ['vi', 'en', 'zh']) {
        const aText = isPlainObject(a) ? String(a[lang] ?? '') : (lang === 'vi' ? formatScalar(a, T) : '');
        const bText = isPlainObject(b) ? String(b[lang] ?? '') : (lang === 'vi' ? formatScalar(b, T) : '');
        if (aText !== bText) {
          pushRow([...pathParts, lang.toUpperCase()], lastKey, aText, bText);
        }
      }
      return;
    }

    // Mảng
    if (Array.isArray(a) || Array.isArray(b)) {
      const aArr = Array.isArray(a) ? a : [];
      const bArr = Array.isArray(b) ? b : [];
      const len = Math.max(aArr.length, bArr.length);
      for (let i = 0; i < len; i += 1) {
        const hasA = i < aArr.length;
        const hasB = i < bArr.length;
        const hint = itemHint(hasB ? bArr[i] : aArr[i]);
        const seg = hint
          ? T(`Mục #${i + 1} (${hint})`, `Item #${i + 1} (${hint})`, `第 ${i + 1} 项（${hint}）`)
          : T(`Mục #${i + 1}`, `Item #${i + 1}`, `第 ${i + 1} 项`);
        walk(hasA ? aArr[i] : undefined, hasB ? bArr[i] : undefined, [...pathParts, seg], lastKey, depth + 1);
      }
      return;
    }

    // Object thường
    if (isPlainObject(a) || isPlainObject(b)) {
      const aObj = isPlainObject(a) ? a : {};
      const bObj = isPlainObject(b) ? b : {};
      const keys = Array.from(new Set([...Object.keys(aObj), ...Object.keys(bObj)]));
      for (const k of keys) {
        walk(aObj[k], bObj[k], [...pathParts, translateFieldKey(k, T)], k, depth + 1);
      }
      return;
    }

    // Giá trị đơn (chuỗi / số / boolean / null / undefined)
    pushRow(pathParts, lastKey, formatScalar(a, T), formatScalar(b, T));
  };

  walk(before, after, [], '', 0);
  return { rows, truncated };
}