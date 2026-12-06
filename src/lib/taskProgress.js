// Tính toán thuần cho đầu việc: tiến độ checklist, hạn chót, thống kê theo ban / theo người, dòng CSV.
// Không gọi mạng, nên test được bằng node.
import { getTodayVn } from './time';

/**
 * Ở chế độ bảng riêng, cột `checklist` của club_tasks chỉ lưu trạng thái tick: [{ id, done }].
 * Nội dung checklist (chữ) vẫn nằm trong task_blocks do Trưởng ban soạn. Nhờ vậy người được giao
 * tick được mà không cần quyền sửa cả đầu việc.
 */
export function overlayMap(task) {
  const map = new Map();
  (Array.isArray(task?.checklist) ? task.checklist : []).forEach((e) => {
    if (e && typeof e.id === 'string') map.set(e.id, Boolean(e.done));
  });
  return map;
}

/** task_blocks đã áp trạng thái tick lên các mục checklist. */
export function blocksWithProgress(task, useOverlay) {
  const blocks = Array.isArray(task?.taskBlocks) ? task.taskBlocks : [];
  if (!useOverlay) return blocks;
  const map = overlayMap(task);
  if (map.size === 0) return blocks;
  return blocks.map((b) => {
    if (b.type !== 'checklist' || !Array.isArray(b.items)) return b;
    return { ...b, items: b.items.map((it) => (map.has(it.id) ? { ...it, done: map.get(it.id) } : it)) };
  });
}

/** Danh sách tick mới sau khi đảo một mục: gồm tất cả mục hợp lệ nên giữ nguyên khi Trưởng ban sửa chữ. */
export function toggleOverlay(task, itemId) {
  const blocks = blocksWithProgress(task, true);
  const out = [];
  blocks.forEach((b) => {
    if (b.type !== 'checklist' || !Array.isArray(b.items)) return;
    b.items.forEach((it) => {
      if (!it.text || !String(it.text).trim()) return;
      out.push({ id: it.id, done: it.id === itemId ? !it.done : Boolean(it.done) });
    });
  });
  return out.slice(0, 50);
}

/** { done, total, pct } theo checklist; total = 0 nếu đầu việc không có checklist. */
export function checklistProgress(task, useOverlay) {
  let total = 0;
  let done = 0;
  blocksWithProgress(task, useOverlay).forEach((b) => {
    if (b.type !== 'checklist' || !Array.isArray(b.items)) return;
    b.items.forEach((it) => {
      if (!it.text || !String(it.text).trim()) return;
      total += 1;
      if (it.done) done += 1;
    });
  });
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function dayNumber(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/**
 * Trạng thái hạn chót của một đầu việc. Việc đã xong thì không bao giờ "quá hạn".
 * @returns {{state:'none'|'done'|'overdue'|'today'|'soon'|'ok', days:number}}
 */
export function deadlineInfo(task, today = getTodayVn()) {
  if (!task?.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return { state: 'none', days: 0 };
  if (task.status === 'done') return { state: 'done', days: 0 };
  const days = dayNumber(task.dueDate) - dayNumber(today);
  if (days < 0) return { state: 'overdue', days };
  if (days === 0) return { state: 'today', days };
  if (days <= 3) return { state: 'soon', days };
  return { state: 'ok', days };
}

/** Thống kê theo ban và theo người phụ trách. Việc "xong" = status done. */
export function taskStats(tasks, today = getTodayVn()) {
  const byDept = new Map();
  const byPerson = new Map();
  const bump = (map, key, label, task) => {
    const cur = map.get(key) || { key, label, total: 0, done: 0, overdue: 0, points: 0 };
    cur.total += 1;
    if (task.status === 'done') {
      cur.done += 1;
      cur.points += Number(task.points) || 0;
    }
    if (deadlineInfo(task, today).state === 'overdue') cur.overdue += 1;
    map.set(key, cur);
  };
  (tasks || []).forEach((t) => {
    bump(byDept, t.department || 'ALL', t.department || 'ALL', t);
    const who = String(t.assigneeEmail || t.assigneeName || '').trim().toLowerCase();
    if (who) bump(byPerson, who, t.assigneeName || t.assigneeEmail, t);
  });
  const sort = (m) => [...m.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  return { byDept: sort(byDept), byPerson: sort(byPerson) };
}

export const TASK_CSV_HEADERS = {
  vi: ['Mã', 'Đầu việc', 'Ban', 'Người phụ trách', 'Email', 'Ưu tiên', 'Trạng thái', 'Hạn chót', 'Tiến độ checklist', 'Điểm'],
  en: ['ID', 'Task', 'Department', 'Assignee', 'Email', 'Priority', 'Status', 'Due date', 'Checklist progress', 'Points'],
  zh: ['编号', '任务', '部门', '负责人', '邮箱', '优先级', '状态', '截止日期', '清单进度', '积分'],
};

export function taskCsvRows(tasks, statusLabel, priorityLabel, useOverlay) {
  return (tasks || []).map((t) => {
    const p = checklistProgress(t, useOverlay);
    return [
      t.id,
      t.title,
      t.department,
      t.assigneeName,
      t.assigneeEmail,
      priorityLabel(t.priority),
      statusLabel(t.status),
      t.dueDate || '',
      p.total ? `${p.done}/${p.total}` : '',
      Number(t.points) || 0,
    ];
  });
}
