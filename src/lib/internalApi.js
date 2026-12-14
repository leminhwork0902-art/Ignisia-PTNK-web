// Không gian nội bộ: công việc, bài nộp, bảng tin.
// Dữ liệu mới nằm ở các bảng riêng (supabase/dot-6.sql): club_tasks, task_submissions, club_announcements,
// mỗi hàng một bản ghi nên hai người sửa hai việc khác nhau không còn ghi đè lên nhau.
// Chưa chạy dot-6.sql thì mọi hàm báo 'legacy' và App tự dùng cách lưu cũ (một khối JSON), website vẫn chạy bình thường.
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isMissingSchemaError } from './profileApi';
import { formatVnHm, getTodayVn } from './time';
import { deleteConfirmed } from './dbGuard';

// Giao diện cũ hiển thị giờ dạng "2026-12-06 • 14:20" (giờ Việt Nam), giữ nguyên cho khớp.
function vnStamp(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso || '') : `${getTodayVn(d)} • ${formatVnHm(d)}`;
}

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'];

function need() {
  if (!isSupabaseConfigured || !supabase) throw new Error('supabase_not_configured');
  return supabase;
}

/* ---------------------------------------------------------------- ánh xạ hàng <-> đối tượng */
export function mapTaskRow(r) {
  return {
    id: r.id,
    title: r.title || '',
    description: r.description || '',
    department: r.department || '',
    assigneeName: r.assignee_name || '',
    assigneeEmail: r.assignee_email || '',
    priority: r.priority || 'normal',
    status: r.status || 'todo',
    dueDate: r.due_date || '',
    docUrl: r.doc_url || '',
    taskBlocks: Array.isArray(r.task_blocks) ? r.task_blocks : [],
    checklist: Array.isArray(r.checklist) ? r.checklist : [],
    points: Number(r.points) || 0,
    createdBy: r.created_by || '',
    createdById: r.created_by_id || '',
    createdAt: r.created_at || '',
    updatedAt: r.updated_at || '',
  };
}

export function taskToRow(t) {
  const row = {
    id: t.id,
    title: String(t.title || '').trim(),
    description: t.description || '',
    department: t.department || 'ALL',
    assignee_name: t.assigneeName || '',
    assignee_email: String(t.assigneeEmail || '').trim().toLowerCase(),
    priority: ['urgent', 'high', 'normal'].includes(t.priority) ? t.priority : 'normal',
    status: TASK_STATUSES.includes(t.status) ? t.status : 'todo',
    due_date: /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate || '') ? t.dueDate : null,
    doc_url: t.docUrl || '',
    task_blocks: Array.isArray(t.taskBlocks) ? t.taskBlocks : [],
    checklist: Array.isArray(t.checklist) ? t.checklist : [],
    points: Math.max(0, Math.min(50, Number(t.points) || 0)),
  };
  return row;
}

export function mapSubmissionRow(r) {
  return {
    id: r.id,
    taskId: r.task_id,
    userId: r.user_id,
    authorName: r.author_name || '',
    url: r.url || '',
    note: r.note || '',
    version: Number(r.version) || 1,
    status: r.status || 'submitted',
    reviewNote: r.review_note || '',
    reviewerName: r.reviewer_name || '',
    reviewedAt: r.reviewed_at || '',
    pointsAwarded: Number(r.points_awarded) || 0,
    createdAt: r.created_at || '',
  };
}

export function mapAnnouncementRow(r) {
  return {
    id: r.id,
    title: r.title || '',
    content: r.content || '',
    department: r.department || 'ALL',
    pinned: Boolean(r.pinned),
    bgTheme: r.bg_theme || 'none',
    imageUrl: r.image_url || '',
    feeling: r.feeling || '',
    location: r.place || '',
    taggedPeople: r.tagged_people || '',
    milestone: r.milestone || '',
    author: r.author_name || '',
    authorRole: r.author_role || '',
    authorEmail: r.author_email || '',
    authorId: r.author_id || '',
    likes: Array.isArray(r.likes) ? r.likes : [],
    comments: Array.isArray(r.legacy_comments) ? r.legacy_comments : [],
    createdAt: r.created_at ? vnStamp(r.created_at) : '',
    createdAtIso: r.created_at || '',
  };
}

export function announcementToRow(a) {
  return {
    id: a.id,
    title: a.title || '',
    content: a.content || '',
    department: a.department || 'ALL',
    pinned: Boolean(a.pinned),
    bg_theme: a.bgTheme || 'none',
    image_url: a.imageUrl || '',
    feeling: a.feeling || '',
    place: a.location || '',
    tagged_people: a.taggedPeople || '',
    milestone: a.milestone || '',
    author_name: a.author || '',
    author_role: a.authorRole || '',
    author_email: a.authorEmail || '',
  };
}

/* ---------------------------------------------------------------- tải dữ liệu */
/**
 * @returns {Promise<{mode:'tables', tasks:any[], announcements:any[]} | {mode:'legacy'}>}
 */
export async function loadInternal() {
  const db = need();
  const [t, a] = await Promise.all([
    db.from('club_tasks').select('*').order('due_date', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false }).limit(500),
    db.from('club_announcements').select('*').order('created_at', { ascending: false }).limit(300),
  ]);
  if (t.error || a.error) {
    const err = t.error || a.error;
    if (isMissingSchemaError(err)) return { mode: 'legacy' };
    throw err;
  }
  return {
    mode: 'tables',
    tasks: (t.data || []).map(mapTaskRow),
    announcements: (a.data || []).map(mapAnnouncementRow),
  };
}

/* ---------------------------------------------------------------- công việc */
export async function saveTaskRow(task) {
  const { data, error } = await need().from('club_tasks').upsert(taskToRow(task)).select('*').maybeSingle();
  if (error) throw error;
  return data ? mapTaskRow(data) : task;
}

export async function deleteTaskRow(id) {
  // Xác nhận máy chủ đã xóa (RLS chặn thì trả 0 dòng mà không báo lỗi) rồi giao diện mới được bỏ việc khỏi danh sách.
  await deleteConfirmed(need(), 'club_tasks', id);
}

/** Người được giao / thành viên cùng ban cập nhật tiến độ (trạng thái + checklist). */
export async function setTaskProgress(id, status, checklist) {
  const { data, error } = await need().rpc('set_task_progress', {
    p_id: id,
    p_status: status || null,
    p_checklist: Array.isArray(checklist) ? checklist : null,
  });
  if (error) throw error;
  return data ? mapTaskRow(data) : null;
}

/* ---------------------------------------------------------------- bài nộp */
export async function fetchSubmissions(taskId) {
  const { data, error } = await need().from('task_submissions').select('*').eq('task_id', taskId).order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  return (data || []).map(mapSubmissionRow);
}

/** Tất cả bài nộp đang chờ duyệt (người có quyền quản lý ban nào thì RLS chỉ cho thấy ban đó). */
export async function fetchPendingSubmissions() {
  const { data, error } = await need().from('task_submissions').select('*').eq('status', 'submitted').order('created_at', { ascending: true }).limit(200);
  if (error) throw error;
  return (data || []).map(mapSubmissionRow);
}

export async function submitTaskWork(taskId, url, note) {
  const { data, error } = await need().rpc('submit_task_work', { p_task_id: taskId, p_url: url, p_note: note || '' });
  if (error) throw error;
  return data ? mapSubmissionRow(data) : null;
}

export async function reviewTaskSubmission(id, decision, note = '', points = 0) {
  const { data, error } = await need().rpc('review_task_submission', {
    p_id: id,
    p_decision: decision,
    p_note: note || '',
    p_points: Math.max(0, Math.min(50, Number(points) || 0)),
  });
  if (error) throw error;
  return data ? mapSubmissionRow(data) : null;
}

/* ---------------------------------------------------------------- bảng tin */
export async function saveAnnouncementRow(ann, { isNew = true } = {}) {
  const row = announcementToRow(ann);
  const q = isNew
    ? need().from('club_announcements').insert(row)
    : need().from('club_announcements').update(row).eq('id', ann.id);
  const { data, error } = await q.select('*').maybeSingle();
  if (error) throw error;
  if (!data && !isNew) {
    // Sửa mà không trúng dòng nào: bị RLS chặn hoặc dòng đã mất. Không được báo "đã lưu".
    const err = new Error('permission_denied');
    err.code = 'permission_denied';
    throw err;
  }
  return data ? mapAnnouncementRow(data) : ann;
}

export async function deleteAnnouncementRow(id) {
  await deleteConfirmed(need(), 'club_announcements', id);
}

export async function toggleAnnouncementLike(id) {
  const { data, error } = await need().rpc('toggle_announcement_like', { p_id: id });
  if (error) throw error;
  return Array.isArray(data?.likes) ? data.likes : Array.isArray(data) ? data : null;
}

export function internalErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg.includes('supabase_not_configured')) return tr('Website chưa kết nối máy chủ nên chưa lưu được.', 'The site is not connected to the server, so this cannot be saved.', '网站尚未连接服务器，无法保存。');
  if (isMissingSchemaError(err)) return tr('Tính năng này cần chạy supabase/dot-6.sql trước.', 'This feature needs supabase/dot-6.sql to be run first.', '此功能需要先运行 supabase/dot-6.sql。');
  if (msg.includes('invalid_url')) return tr('Liên kết nộp bài phải bắt đầu bằng http:// hoặc https://', 'The submission link must start with http:// or https://', '提交链接必须以 http:// 或 https:// 开头');
  if (msg.includes('too_many')) return tr('Hôm nay bạn đã nộp khá nhiều lần, thử lại vào ngày mai nhé.', 'You have submitted many times today. Please try again tomorrow.', '今天提交次数较多，请明天再试。');
  if (msg.includes('self_review')) return tr('Bạn không thể tự duyệt bài nộp của mình.', 'You cannot review your own submission.', '不能审核自己的提交。');
  if (msg.includes('forbidden') || msg.includes('permission_denied') || msg.includes('row-level security') || err?.code === '42501') {
    return tr('Bạn chưa có quyền thực hiện thao tác này (thường chỉ Trưởng/Phó ban của ban đó hoặc Ban điều hành được làm).', 'You do not have permission for this (usually only the department head or the Executive Board can).', '你没有执行此操作的权限（通常仅所属部门负责人或执行委员会可以）。');
  }
  if (msg.includes('already_reviewed') || msg.includes('not_pending')) return tr('Bài nộp này đã được xử lý rồi.', 'This submission has already been handled.', '该提交已处理。');
  if (msg.includes('not_found')) return tr('Không tìm thấy mục này (có thể đã bị xóa).', 'This item was not found (it may have been deleted).', '找不到该项目（可能已被删除）。');
  return tr('Có lỗi xảy ra, bạn thử lại nhé.', 'Something went wrong, please try again.', '出错了，请重试。');
}
