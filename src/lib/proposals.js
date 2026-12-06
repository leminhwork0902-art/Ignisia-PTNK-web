// Đề xuất chỉnh sửa: Trưởng/Phó ban (và thành viên với vài loại nhất định) gửi đề xuất,
// Ban điều hành + Dev xem và duyệt. Dữ liệu nằm ở bảng `proposals` (supabase/dot-6.sql).
// Khi duyệt: App áp dụng thay đổi bằng chính hàm lưu có sẵn, rồi mới đánh dấu "đã duyệt".
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isMissingSchemaError } from './profileApi';

export const PROPOSAL_KIND_LABEL = {
  campaign: ['Sửa / thêm chiến dịch', 'Edit / add campaign', '修改或新增项目'],
  campaign_delete: ['Xóa chiến dịch', 'Delete campaign', '删除项目'],
  campaign_photo: ['Ảnh hậu trường cho chiến dịch', 'Behind-the-scenes photo for a campaign', '项目幕后照片'],
  schedule: ['Hoạt động trong thời khóa biểu', 'Schedule activity', '日程活动'],
  schedule_delete: ['Xóa hoạt động khỏi thời khóa biểu', 'Remove schedule activity', '删除日程活动'],
  hub: ['Điểm trên bản đồ', 'Map location', '地图地点'],
  hub_delete: ['Xóa điểm khỏi bản đồ', 'Remove map location', '删除地图地点'],
  member: ['Thẻ nhân sự', 'Member card', '成员资料'],
  member_delete: ['Xóa thẻ nhân sự', 'Remove member card', '删除成员资料'],
};

export function proposalKindLabel(kind, tr) {
  const l = PROPOSAL_KIND_LABEL[kind];
  return l ? tr(l[0], l[1], l[2]) : kind;
}

function need() {
  if (!isSupabaseConfigured || !supabase) throw new Error('supabase_not_configured');
  return supabase;
}

export function proposalErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg.includes('supabase_not_configured')) {
    return tr('Website chưa kết nối máy chủ nên chưa gửi đề xuất được.', 'The site is not connected to the server yet, so proposals cannot be sent.', '网站尚未连接服务器，暂时无法提交提案。');
  }
  if (isMissingSchemaError(err)) {
    return tr('Tính năng đề xuất chưa được bật. Ban Dev cần chạy supabase/dot-6.sql trước.', 'Proposals are not enabled yet. The web team needs to run supabase/dot-6.sql first.', '提案功能尚未启用，需要网站组先运行 supabase/dot-6.sql。');
  }
  if (err?.code === '23514' || /proposals_payload/i.test(msg)) return tr('Nội dung đề xuất quá dài (tối đa khoảng 100 KB). Hãy bớt ảnh hoặc đoạn văn rồi gửi lại.', 'The proposal is too large (about 100 KB maximum). Remove some images or text and send again.', '提案内容过大（最多约 100 KB），请减少图片或文字后重新提交。');
  if (msg.includes('forbidden')) return tr('Tài khoản của bạn chưa có quyền gửi loại đề xuất này.', 'Your account cannot send this kind of proposal.', '你的账号无权提交此类提案。');
  if (msg.includes('too_many')) return tr('Hôm nay bạn đã gửi khá nhiều đề xuất, thử lại vào ngày mai nhé.', 'You have sent many proposals today. Please try again tomorrow.', '今天提交的提案较多，请明天再试。');
  if (msg.includes('not_pending')) return tr('Đề xuất này đã được xử lý rồi.', 'This proposal has already been handled.', '该提案已处理。');
  return tr('Có lỗi xảy ra, bạn thử lại nhé.', 'Something went wrong, please try again.', '出错了，请重试。');
}

/** Gửi đề xuất. Cùng người + cùng loại + cùng đối tượng đang chờ thì bản mới thay bản cũ. */
export async function submitProposal({ kind, target = '', summary = '', payload = {} }) {
  const { data, error } = await need().rpc('submit_proposal', {
    p_kind: kind,
    p_target: String(target || ''),
    p_summary: String(summary || '').slice(0, 300),
    p_payload: payload || {},
  });
  if (error) throw error;
  return data;
}

/** Quản trị: các đề xuất đang chờ. Người khác: đề xuất của chính mình (RLS tự lọc). */
export async function fetchProposals({ status = null, limit = 100 } = {}) {
  try {
    let q = need().from('proposals').select('*').order('created_at', { ascending: false }).limit(limit);
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (isMissingSchemaError(err) || String(err?.message).includes('supabase_not_configured')) return [];
    throw err;
  }
}

export async function reviewProposal(id, decision, note = '') {
  const { data, error } = await need().rpc('review_proposal', { p_id: id, p_decision: decision, p_note: note || '' });
  if (error) throw error;
  return data;
}

/** Người gửi rút lại đề xuất đang chờ của mình. */
export async function withdrawProposal(id) {
  const { error } = await need().from('proposals').delete().eq('id', id);
  if (error) throw error;
}

// Tóm tắt một dòng cho thông báo / danh sách duyệt.
export function summarizeCampaignChange(prev, next, tr) {
  if (!prev) return tr(`Thêm chiến dịch mới: ${next?.title || ''}`, `Add new campaign: ${next?.title || ''}`, `新增项目：${next?.title || ''}`);
  const fields = [
    ['title', tr('tiêu đề', 'title', '标题')],
    ['summary', tr('mô tả ngắn', 'summary', '简介')],
    ['goal', tr('mục tiêu', 'goal', '目标')],
    ['location', tr('địa điểm', 'location', '地点')],
    ['endDate', tr('ngày kết thúc', 'end date', '结束日期')],
    ['eventDate', tr('ngày diễn ra', 'event date', '活动日期')],
    ['image', tr('ảnh bìa', 'cover image', '封面')],
  ];
  const changed = fields.filter(([k]) => String(prev?.[k] ?? '') !== String(next?.[k] ?? '')).map(([, label]) => label);
  const extra = JSON.stringify(prev?.contentBlocks || []) !== JSON.stringify(next?.contentBlocks || []) ? [tr('nội dung bài', 'story content', '正文')] : [];
  const all = [...changed, ...extra];
  return tr(
    `Sửa chiến dịch “${next?.title || prev?.title}”${all.length ? `: ${all.join(', ')}` : ''}`,
    `Edit campaign “${next?.title || prev?.title}”${all.length ? `: ${all.join(', ')}` : ''}`,
    `修改项目“${next?.title || prev?.title}”${all.length ? `：${all.join('、')}` : ''}`
  );
}
