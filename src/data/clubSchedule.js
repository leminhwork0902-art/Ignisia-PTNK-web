export const SCHEDULE_STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Sắp diễn ra' },
  { value: 'ongoing', label: 'Đang diễn ra' },
  { value: 'completed', label: 'Đã hoàn thành' },
];

export const SCHEDULE_DEPARTMENTS = [
  'Toàn CLB',
  'EXECUTIVE',
  'WEB DEVELOPER',
  'HR-ER',
  'CONTENT',
  'LOGS',
  'DESIGN',
  'PHOTOGRAPHY',
  'PR',
];

export function getStatusBadge(status = 'upcoming') {
  if (status === 'ongoing') {
    return {
      label: 'Đang diễn ra',
      badge: 'bg-moss-100 text-moss-800 border-moss-300',
      pill: 'bg-moss-50 text-moss-800 border-moss-200 hover:bg-moss-100',
      dot: 'bg-moss-500',
    };
  }
  if (status === 'completed') {
    return {
      label: 'Đã hoàn thành',
      badge: 'bg-slate-100 text-slate-600 border-slate-200',
      pill: 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/70',
      dot: 'bg-slate-400',
    };
  }
  return {
    label: 'Sắp diễn ra',
    badge: 'bg-ember-100 text-ember-700 border-ember-300',
    pill: 'bg-ember-50 text-ember-700 border-ember-200 hover:bg-ember-100',
    dot: 'bg-ember',
  };
}

// Không khởi tạo dữ liệu giả — Ban Điều Hành sẽ tự thêm lịch thật trên giao diện
export const INITIAL_CLUB_SCHEDULE = [];