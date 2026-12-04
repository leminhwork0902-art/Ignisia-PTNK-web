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
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      pill: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
      dot: 'bg-emerald-500 animate-pulse',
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
    badge: 'bg-orange-100 text-[#d94e14] border-orange-300',
    pill: 'bg-orange-50 text-[#d94e14] border-orange-200 hover:bg-orange-100',
    dot: 'bg-[#FF6B2C]',
  };
}

// Không khởi tạo dữ liệu giả — Ban Điều Hành sẽ tự thêm lịch thật trên giao diện
export const INITIAL_CLUB_SCHEDULE = [];