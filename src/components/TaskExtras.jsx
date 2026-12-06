import React, { useMemo, useState } from 'react';
import { BarChart3, CalendarClock, Download, Kanban, LayoutGrid, List } from 'lucide-react';
import { downloadCsv } from '../lib/csv';
import { TASK_CSV_HEADERS, checklistProgress, deadlineInfo, taskCsvRows, taskStats } from '../lib/taskProgress';
import { getTodayVn } from '../lib/time';
import { useTr } from '../lib/tr';

export function useStatusLabel() {
  const tr = useTr();
  const map = {
    todo: tr('Cần làm', 'To do', '待办'),
    in_progress: tr('Đang thực hiện', 'In progress', '进行中'),
    review: tr('Chờ duyệt', 'In review', '待审核'),
    done: tr('Hoàn thành', 'Done', '已完成'),
  };
  return (s) => map[s] || map.todo;
}

export function usePriorityLabel() {
  const tr = useTr();
  const map = {
    urgent: tr('Khẩn cấp', 'Urgent', '紧急'),
    high: tr('Ưu tiên cao', 'High priority', '高优先级'),
    normal: tr('Tiêu chuẩn', 'Normal', '普通'),
  };
  return (p) => map[p] || map.normal;
}

/** Nhãn hạn chót: quá hạn (đỏ), hôm nay, sắp đến hạn (cam), còn xa (xám). Việc đã xong thì không hiện. */
export function DeadlineBadge({ task }) {
  const tr = useTr();
  const info = deadlineInfo(task);
  if (info.state === 'none' || info.state === 'done') return null;
  const n = Math.abs(info.days);
  const cfg = {
    overdue: ['bg-rose-50 text-rose-700 border-rose-200', tr(`Quá hạn ${n} ngày`, `${n} day${n === 1 ? '' : 's'} overdue`, `已逾期 ${n} 天`)],
    today: ['bg-orange-50 text-[#C2410C] border-orange-200', tr('Hạn hôm nay', 'Due today', '今天截止')],
    soon: ['bg-amber-50 text-amber-800 border-amber-200', tr(`Còn ${n} ngày`, `${n} day${n === 1 ? '' : 's'} left`, `还剩 ${n} 天`)],
    ok: ['bg-slate-50 text-slate-600 border-slate-200', tr(`Còn ${n} ngày`, `${n} days left`, `还剩 ${n} 天`)],
  }[info.state];
  return (
    <span data-testid="deadline-badge" data-state={info.state} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${cfg[0]}`}>
      <CalendarClock className="h-3 w-3" aria-hidden="true" />
      {cfg[1]}
    </span>
  );
}

export function ProgressBar({ task, useOverlay }) {
  const tr = useTr();
  const p = checklistProgress(task, useOverlay);
  if (!p.total) return null;
  return (
    <div className="mt-3" data-testid="task-progress">
      <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span>{tr('Tiến độ checklist', 'Checklist progress', '清单进度')}</span>
        <span className="text-[#FF6B2C]">{p.done}/{p.total} • {p.pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-[#FF6B2C] transition-all" style={{ width: `${p.pct}%` }} />
      </div>
    </div>
  );
}

/** Chuyển kiểu hiển thị: thẻ / bảng cột (kanban) / danh sách. */
export function ViewSwitch({ value, onChange }) {
  const tr = useTr();
  const items = [
    ['cards', LayoutGrid, tr('Thẻ', 'Cards', '卡片')],
    ['board', Kanban, tr('Bảng cột', 'Board', '看板')],
    ['list', List, tr('Danh sách', 'List', '列表')],
  ];
  return (
    <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label={tr('Kiểu hiển thị', 'View', '视图')}>
      {items.map(([id, Icon, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          data-view={id}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${value === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-[#FF6B2C]'}`}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function Row({ row }) {
  const pct = row.total ? Math.round((row.done / row.total) * 100) : 0;
  return (
    <tr className="border-t border-slate-100">
      <td className="max-w-[160px] truncate py-1.5 pr-2 font-bold text-slate-800">{row.label}</td>
      <td className="px-2 text-center">{row.total}</td>
      <td className="px-2 text-center text-emerald-700">{row.done}</td>
      <td className={`px-2 text-center ${row.overdue ? 'font-extrabold text-rose-600' : 'text-slate-400'}`}>{row.overdue}</td>
      <td className="px-2 text-center text-[#C2410C]">{row.points}</td>
      <td className="w-24 pl-2">
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
      </td>
    </tr>
  );
}

/** Thống kê theo ban và theo người. Bảng theo người (có tên, email khi xuất CSV) chỉ dành cho người quản lý. */
export function TaskStatsPanel({ tasks, isManager, useOverlay }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const statusLabel = useStatusLabel();
  const priorityLabel = usePriorityLabel();
  const stats = useMemo(() => (open ? taskStats(tasks) : null), [open, tasks]);

  const exportCsv = () => {
    const headers = TASK_CSV_HEADERS[tr.lang] || TASK_CSV_HEADERS.vi;
    downloadCsv(`ignisia-cong-viec-${getTodayVn()}.csv`, headers, taskCsvRows(tasks, statusLabel, priorityLabel, useOverlay));
  };

  const head = (
    <thead>
      <tr className="text-left text-[10px] font-bold uppercase tracking-wide text-slate-400">
        <th className="py-1 pr-2" />
        <th className="px-2 text-center">{tr('Việc', 'Tasks', '任务')}</th>
        <th className="px-2 text-center">{tr('Xong', 'Done', '完成')}</th>
        <th className="px-2 text-center">{tr('Quá hạn', 'Late', '逾期')}</th>
        <th className="px-2 text-center">{tr('Điểm', 'Pts', '分')}</th>
        <th />
      </tr>
    </thead>
  );

  return (
    <div className="mt-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5" data-testid="task-stats">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 hover:text-[#FF6B2C]">
          <BarChart3 className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
          {open ? tr('Ẩn thống kê', 'Hide statistics', '隐藏统计') : tr('Xem thống kê theo ban và theo người', 'Show statistics by department and person', '查看按部门和个人的统计')}
        </button>
        {isManager && (
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Xuất CSV', 'Export CSV', '导出 CSV')}
          </button>
        )}
      </div>
      {stats && (
        <div className="mt-3 grid gap-4 text-xs lg:grid-cols-2">
          <div>
            <p className="mb-1 font-extrabold text-slate-700">{tr('Theo ban', 'By department', '按部门')}</p>
            <table className="w-full">{head}<tbody>{stats.byDept.map((r) => <Row key={r.key} row={r} />)}</tbody></table>
          </div>
          {isManager && (
            <div>
              <p className="mb-1 font-extrabold text-slate-700">{tr('Theo người phụ trách', 'By assignee', '按负责人')}</p>
              <table className="w-full">{head}<tbody>{stats.byPerson.slice(0, 30).map((r) => <Row key={r.key} row={r} />)}</tbody></table>
              {stats.byPerson.length === 0 && <p className="text-slate-400">{tr('Chưa có việc nào được giao cho ai.', 'No task has an assignee yet.', '暂无已分配的任务。')}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const COLUMNS = ['todo', 'in_progress', 'review', 'done'];
const COLUMN_TONE = {
  todo: 'border-slate-200 bg-slate-50',
  in_progress: 'border-sky-200 bg-sky-50/60',
  review: 'border-amber-200 bg-amber-50/60',
  done: 'border-emerald-200 bg-emerald-50/60',
};

function StatusSelect({ task, canMarkDone, onStatus }) {
  const tr = useTr();
  return (
    <select
      value={task.status}
      onChange={(e) => onStatus(task, e.target.value)}
      onClick={(e) => e.stopPropagation()}
      aria-label={tr('Đổi trạng thái', 'Change status', '更改状态')}
      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none focus:border-[#FF6B2C]"
    >
      <option value="todo">{tr('Cần làm', 'To do', '待办')}</option>
      <option value="in_progress">{tr('Đang thực hiện', 'In progress', '进行中')}</option>
      <option value="review">{tr('Chờ duyệt', 'In review', '待审核')}</option>
      {(canMarkDone || task.status === 'done') && <option value="done" disabled={!canMarkDone}>{tr('Hoàn thành', 'Done', '已完成')}</option>}
    </select>
  );
}

/** Hai kiểu xem gọn: bảng cột (kanban) và danh sách. Thẻ đầy đủ vẫn là kiểu mặc định. */
export function TaskCompactViews({ view, tasks, canChangeStatus, canMarkDone, onStatus, onOpen, useOverlay }) {
  const tr = useTr();
  const statusLabel = useStatusLabel();

  if (view === 'list') {
    return (
      <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white" data-testid="task-list-view">
        <ul className="divide-y divide-slate-100">
          {tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-xs">
              <button type="button" onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-extrabold text-slate-900 hover:text-[#FF6B2C]">{t.title}</span>
                <span className="text-[11px] text-slate-500">{t.department} • {t.assigneeName}{t.dueDate ? ` • ${t.dueDate}` : ''}</span>
              </button>
              <DeadlineBadge task={t} />
              {canChangeStatus(t) ? (
                <StatusSelect task={t} canMarkDone={canMarkDone(t)} onStatus={onStatus} />
              ) : (
                <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">{statusLabel(t.status)}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4" data-testid="task-board-view">
      {COLUMNS.map((col) => {
        const items = tasks.filter((t) => t.status === col);
        return (
          <div key={col} className={`rounded-3xl border p-3 ${COLUMN_TONE[col]}`}>
            <p className="mb-2 flex items-center justify-between px-1 text-xs font-extrabold text-slate-700">
              <span>{statusLabel(col)}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px]">{items.length}</span>
            </p>
            <div className="space-y-2">
              {items.map((t) => (
                <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-2xs">
                  <button type="button" onClick={() => onOpen(t)} className="block w-full text-left">
                    <span className="block text-[11px] font-extrabold text-[#FF6B2C]">{t.department}</span>
                    <span className="mt-0.5 block text-sm font-extrabold text-slate-900 hover:text-[#FF6B2C]">{t.title}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">{t.assigneeName}</span>
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <DeadlineBadge task={t} />
                  </div>
                  <ProgressBar task={t} useOverlay={useOverlay} />
                  {canChangeStatus(t) && (
                    <div className="mt-2">
                      <StatusSelect task={t} canMarkDone={canMarkDone(t)} onStatus={onStatus} />
                    </div>
                  )}
                </div>
              ))}
              {items.length === 0 && <p className="px-1 py-2 text-[11px] text-slate-400">{tr('Trống', 'Empty', '空')}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
