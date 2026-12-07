import React, { useMemo, useState } from 'react';
import { BellRing } from 'lucide-react';
import { buildReminders, hideReminderToday, isReminderHidden } from '../lib/taskReminders';
import { useVnToday } from '../lib/time';
import { useTr } from '../lib/tr';
import { DeadlineBadge } from './TaskExtras';

const SHOW_FIRST = 5;

/**
 * Khung "Việc cần chú ý của bạn": việc của chính người đăng nhập đã quá hạn, hạn hôm nay hoặc hạn trong 3 ngày tới.
 * Không có việc nào cần nhắc thì không hiện gì. Có nút "Ẩn hôm nay" (nhớ trong trình duyệt, sang ngày mới hiện lại).
 * onOpenTask(task): chuyển tới việc đó trong danh sách bên dưới.
 */
export default function TaskReminders({ tasks, currentUser, onOpenTask }) {
  const tr = useTr();
  const today = useVnToday();
  const [hiddenTick, setHiddenTick] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const reminders = useMemo(() => buildReminders(tasks, currentUser, today), [tasks, currentUser, today]);
  const hidden = useMemo(() => isReminderHidden(currentUser, today), [currentUser, today, hiddenTick]);

  if (!reminders.total || hidden) return null;

  const items = [...reminders.overdue, ...reminders.today, ...reminders.soon];
  const shown = showAll ? items : items.slice(0, SHOW_FIRST);
  const parts = [];
  if (reminders.overdue.length) parts.push(tr(`${reminders.overdue.length} quá hạn`, `${reminders.overdue.length} overdue`, `${reminders.overdue.length} 项已逾期`));
  if (reminders.today.length) parts.push(tr(`${reminders.today.length} hạn hôm nay`, `${reminders.today.length} due today`, `${reminders.today.length} 项今天截止`));
  if (reminders.soon.length) parts.push(tr(`${reminders.soon.length} trong 3 ngày tới`, `${reminders.soon.length} due in the next 3 days`, `${reminders.soon.length} 项未来 3 天内截止`));

  return (
    <section
      aria-labelledby="task-reminders-title"
      data-testid="task-reminders"
      className="mt-6 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <BellRing className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <h2 id="task-reminders-title" className="text-sm font-extrabold text-slate-900">
            {tr('Việc cần chú ý của bạn', 'Tasks that need your attention', '需要您关注的任务')}
          </h2>
        </div>
        <button
          type="button"
          data-testid="task-reminders-hide"
          onClick={() => {
            hideReminderToday(currentUser, today);
            setHiddenTick((n) => n + 1);
          }}
          className="shrink-0 rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100"
        >
          {tr('Ẩn hôm nay', 'Hide for today', '今天隐藏')}
        </button>
      </div>
      <p className="mt-1 text-xs font-semibold text-slate-700" data-testid="task-reminders-summary">
        {parts.join(' • ')}
      </p>
      <ul className="mt-3 divide-y divide-amber-100 rounded-2xl border border-amber-100 bg-white">
        {shown.map(({ task }) => (
          <li key={task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2" data-testid="task-reminder-item">
            <DeadlineBadge task={task} />
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900">{task.title}</span>
            {task.department && task.department !== 'ALL' && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">{task.department}</span>
            )}
            <button
              type="button"
              onClick={() => onOpenTask && onOpenTask(task)}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-800 transition hover:border-brand hover:text-brand"
            >
              {tr('Xem việc', 'View task', '查看任务')}
              <span className="sr-only"> {task.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {items.length > SHOW_FIRST && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-2 text-xs font-bold text-slate-800 underline decoration-amber-400 underline-offset-2 hover:text-brand"
        >
          {showAll
            ? tr('Thu gọn', 'Show fewer', '收起')
            : tr(`Xem thêm ${items.length - SHOW_FIRST} việc`, `Show ${items.length - SHOW_FIRST} more`, `再显示 ${items.length - SHOW_FIRST} 项`)}
        </button>
      )}
    </section>
  );
}
