// Nhắc việc đến hạn cho người đang đăng nhập: việc của MÌNH quá hạn, hạn hôm nay, hạn trong 3 ngày tới.
// Việc đã xong hoặc đang chờ duyệt (người làm không còn gì để làm) thì không nhắc.
import { deadlineInfo } from './taskProgress';

/** Việc có phải của người này? Khớp email, hoặc tên đầy đủ nằm trong tên người phụ trách. */
export function isAssignedTo(task, user) {
  const email = String(user?.email || '').trim().toLowerCase();
  const name = String(user?.fullName || '').trim().toLowerCase();
  if (email && String(task?.assigneeEmail || '').trim().toLowerCase() === email) return true;
  // Tên quá ngắn (VD "An") dễ khớp nhầm nhiều người nên bỏ qua.
  if (name.length >= 4 && String(task?.assigneeName || '').toLowerCase().includes(name)) return true;
  return false;
}

/** @returns {{ overdue: any[], today: any[], soon: any[], total: number }} mỗi phần tử { task, days } */
export function buildReminders(tasks, user, today) {
  const out = { overdue: [], today: [], soon: [], total: 0 };
  (tasks || []).forEach((task) => {
    if (!isAssignedTo(task, user) || task.status === 'review') return;
    const info = deadlineInfo(task, today);
    if (info.state === 'overdue' || info.state === 'today' || info.state === 'soon') {
      out[info.state].push({ task, days: info.days });
    }
  });
  const byDays = (a, b) => a.days - b.days || String(a.task.title).localeCompare(String(b.task.title));
  out.overdue.sort(byDays);
  out.today.sort(byDays);
  out.soon.sort(byDays);
  out.total = out.overdue.length + out.today.length + out.soon.length;
  return out;
}

const HIDE_KEY = 'ignisia_task_reminder_hidden';

/** Đã bấm "Ẩn hôm nay" cho người này trong ngày này chưa? */
export function isReminderHidden(user, today) {
  try {
    const who = String(user?.email || user?.fullName || '').toLowerCase();
    return window.localStorage.getItem(HIDE_KEY) === `${who}|${today}`;
  } catch {
    return false;
  }
}

export function hideReminderToday(user, today) {
  try {
    const who = String(user?.email || user?.fullName || '').toLowerCase();
    window.localStorage.setItem(HIDE_KEY, `${who}|${today}`);
  } catch {
    // trình duyệt chặn lưu trữ: chỉ ẩn trong lần xem này
  }
}
