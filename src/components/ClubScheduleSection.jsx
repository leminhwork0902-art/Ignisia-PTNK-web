import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Flame,
  Lock,
  MapPin,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  getStatusBadge,
  SCHEDULE_DEPARTMENTS,
  SCHEDULE_STATUS_OPTIONS,
} from '../data/clubSchedule';
import { getTodayVn } from '../lib/time';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';
import { scheduleAddress } from '../lib/mapPlaces';
import { SITE_ORIGIN } from '../lib/site';
import AddToCalendar from './AddToCalendar';
import CalendarFeedLink from './CalendarFeedLink';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const EMPTY_FORM = {
  title: '',
  date: '',
  startTime: '08:00',
  endTime: '11:00',
  location: '',
  address: '',
  department: 'Toàn CLB',
  status: 'upcoming',
  description: '',
};

function toISODate(year, monthZeroIndexed, day) {
  return `${year}-${String(monthZeroIndexed + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatVietnameseDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  const weekdayNames = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return `${weekdayNames[dateObj.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export default function ClubScheduleSection({
  scheduleItems,
  focusId = null,
  onFocusDone,
  onSaveItem,
  onDeleteItem,
  onOpenMap,
}) {
  const tr = useTr();
  const { mode, guard } = useEditAccess();
  // Thêm hoạt động mới: Ban điều hành lưu thẳng, Trưởng/Phó ban và thành viên gửi đề xuất.
  const addMode = mode('schedule');
  const editExistingMode = mode('schedule_edit');
  const deleteMode = mode('schedule_delete');
  const showAdd = addMode !== 'hidden';
  // "Hôm nay" luôn là ngày ở Việt Nam, kể cả khi người xem ở múi giờ khác.
  const todayStr = useMemo(() => getTodayVn(), []);
  const today = useMemo(() => {
    const [y, m, d] = todayStr.split('-').map(Number);
    return { getFullYear: () => y, getMonth: () => m - 1, getDate: () => d };
  }, [todayStr]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11
  const [deptFilter, setDeptFilter] = useState('ALL');

  // Modal xem chi tiết hoạt động khi bấm vào sự kiện hoặc ô ngày
  const [detailModal, setDetailModal] = useState({
    open: false,
    dateStr: '',
    selectedEventId: null,
  });

  // Modal thêm / sửa hoạt động dành cho Ban Điều Hành
  const [editorModal, setEditorModal] = useState({
    open: false,
    editingItem: null,
  });
  const [form, setForm] = useState(EMPTY_FORM);

  const filteredItems = useMemo(() => {
    return scheduleItems.filter((item) => {
      if (deptFilter !== 'ALL' && item.department !== deptFilter) return false;
      return true;
    });
  }, [scheduleItems, deptFilter]);

  const eventsByDate = useMemo(() => {
    const map = {};
    filteredItems.forEach((item) => {
      if (!item.date) return;
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    });
    Object.keys(map).forEach((d) => {
      map[d].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });
    return map;
  }, [filteredItems]);

  // Liên kết từ bản đồ / tìm kiếm / "Sắp diễn ra": nhảy tới tháng của hoạt động rồi mở chi tiết.
  useEffect(() => {
    if (!focusId) return;
    const target = scheduleItems.find((s) => String(s.id) === String(focusId));
    if (target?.date) {
      const [y, m] = target.date.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
      setDeptFilter('ALL');
      setDetailModal({ open: true, dateStr: target.date, selectedEventId: target.id });
    }
    onFocusDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, scheduleItems]);

  // Tính các ô ngày hiển thị trên lưới lịch tháng (bắt đầu từ Thứ 2)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const totalCells = Math.ceil((startOffset + daysInCurrentMonth) / 7) * 7;
    const cells = [];

    for (let i = 0; i < totalCells; i += 1) {
      if (i < startOffset) {
        const dayNum = daysInPrevMonth - startOffset + i + 1;
        const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
        const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
        cells.push({
          dateStr: toISODate(prevYear, prevMonth, dayNum),
          dayNumber: dayNum,
          inCurrentMonth: false,
        });
      } else if (i < startOffset + daysInCurrentMonth) {
        const dayNum = i - startOffset + 1;
        cells.push({
          dateStr: toISODate(viewYear, viewMonth, dayNum),
          dayNumber: dayNum,
          inCurrentMonth: true,
        });
      } else {
        const dayNum = i - (startOffset + daysInCurrentMonth) + 1;
        const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
        const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
        cells.push({
          dateStr: toISODate(nextYear, nextMonth, dayNum),
          dayNumber: dayNum,
          inCurrentMonth: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  };

  const openAddModal = (presetDate = todayStr) => {
    setEditorModal({ open: true, editingItem: null });
    setForm({
      ...EMPTY_FORM,
      date: presetDate,
    });
  };

  const openEditModal = (item) => {
    setDetailModal({ open: false, dateStr: '', selectedEventId: null });
    setEditorModal({ open: true, editingItem: item });
    setForm({
      title: item.title || '',
      date: item.date || todayStr,
      startTime: item.startTime || '',
      endTime: item.endTime || '',
      location: item.location || '',
      address: item.address || '',
      department: item.department || 'Toàn CLB',
      status: item.status || 'upcoming',
      description: item.description || '',
    });
  };

  const handleEditorSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;

    onSaveItem({
      id: editorModal.editingItem?.id || `sched-${Date.now()}`,
      ...form,
      title: form.title.trim(),
      location: form.location.trim(),
      address: form.address.trim(),
      description: form.description.trim(),
    });
    setEditorModal({ open: false, editingItem: null });
  };

  const handleCellClick = (cell) => {
    const dayEvents = eventsByDate[cell.dateStr] || [];
    if (dayEvents.length > 0) {
      setDetailModal({
        open: true,
        dateStr: cell.dateStr,
        selectedEventId: dayEvents[0].id,
      });
    } else if (showAdd) {
      guard('schedule', () => openAddModal(cell.dateStr));
    }
  };

  const handleEventClick = (e, item) => {
    e.stopPropagation();
    setDetailModal({
      open: true,
      dateStr: item.date,
      selectedEventId: item.id,
    });
  };

  const detailDayEvents = detailModal.dateStr ? eventsByDate[detailModal.dateStr] || [] : [];
  const activeDetailEvent =
    detailDayEvents.find((ev) => ev.id === detailModal.selectedEventId) || detailDayEvents[0] || null;

  return (
    <section id="thoi-khoa-bieu" className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        {/* Thanh điều khiển Lịch tháng */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 bg-white p-5 sm:p-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand">
              <Flame className="h-3.5 w-3.5 fill-brand" />
              <span>Thời khóa biểu IGNISIA PTNK Gen 4.0</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Tháng {String(viewMonth + 1).padStart(2, '0')} / {viewYear}
              </h2>

              <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="rounded-full p-1.5 text-slate-600 transition hover:bg-white hover:text-brand"
                  aria-label="Tháng trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="px-3 py-1 text-xs font-bold text-slate-700 transition hover:text-brand"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="rounded-full p-1.5 text-slate-600 transition hover:bg-white hover:text-brand"
                  aria-label="Tháng sau"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-brand"
            >
              <option value="ALL">Tất cả ban ({scheduleItems.length})</option>
              {SCHEDULE_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {showAdd && (
              <button
                type="button"
                onClick={() => guard('schedule', () => openAddModal(todayStr))}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95 ${
                  addMode === 'locked'
                    ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                    : 'bg-orange-700 text-white shadow-md shadow-orange-200 hover:bg-orange-800'
                }`}
              >
                {addMode === 'locked' ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>
                  {addMode === 'propose'
                    ? tr('Đề xuất hoạt động', 'Propose an activity', '提议活动')
                    : tr('Thêm lịch hoạt động', 'Add an activity', '添加活动')}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Hàng tiêu đề các thứ trong tuần (T2 -> CN) */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
          {WEEKDAYS.map((day, idx) => (
            <div
              key={day}
              className={`py-3 text-center text-xs font-extrabold uppercase tracking-wider ${
                idx >= 5 ? 'text-brand' : 'text-slate-600'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Lưới 7 cột các ngày trong tháng */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {calendarCells.map((cell) => {
            const dayEvents = eventsByDate[cell.dateStr] || [];
            const isToday = cell.dateStr === todayStr;
            const hasEvents = dayEvents.length > 0;

            return (
              <div
                key={cell.dateStr}
                onClick={() => handleCellClick(cell)}
                className={`group relative flex min-h-[88px] flex-col p-1.5 transition sm:min-h-[120px] sm:p-2.5 ${
                  cell.inCurrentMonth ? 'bg-white' : 'bg-slate-50/60 text-slate-500'
                } ${hasEvents || (showAdd && addMode !== 'locked') ? 'cursor-pointer hover:bg-orange-50/30' : ''}`}
              >
                {/* Số ngày + nút + nhanh cho Admin */}
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? 'bg-orange-700 font-extrabold text-white shadow-xs'
                        : cell.inCurrentMonth
                        ? 'text-slate-800'
                        : 'text-slate-500'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {showAdd && addMode !== 'locked' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        guard('schedule', () => openAddModal(cell.dateStr));
                      }}
                      title="Thêm hoạt động ngày này"
                      className="hidden h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-brand opacity-0 transition group-hover:opacity-100 sm:flex"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Danh sách thẻ sự kiện rút gọn trong ô ngày */}
                <div className="mt-1.5 flex-1 space-y-1">
                  {dayEvents.slice(0, 2).map((ev) => {
                    const visual = getStatusBadge(ev.status);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => handleEventClick(e, ev)}
                        className={`flex w-full items-center gap-1 rounded-lg border px-1.5 py-1 text-left text-[10px] font-bold transition sm:text-[11px] ${visual.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${visual.dot}`} />
                        <span className="truncate">
                          {ev.startTime ? `${ev.startTime} ` : ''}
                          {ev.title}
                        </span>
                      </button>
                    );
                  })}

                  {dayEvents.length > 2 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailModal({
                          open: true,
                          dateStr: cell.dateStr,
                          selectedEventId: dayEvents[0].id,
                        });
                      }}
                      className="block w-full rounded-md bg-slate-100 px-1.5 py-0.5 text-left text-[10px] font-bold text-slate-600 hover:bg-orange-100 hover:text-brand"
                    >
                      +{dayEvents.length - 2} hoạt động khác
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Chú thích nhỏ cuối lịch */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand" /> Sắp diễn ra
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Đang diễn ra
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-400" /> Đã hoàn thành
            </span>
          </div>
          <span>Bấm vào sự kiện trên lịch để xem chi tiết</span>
        </div>
      </div>

      {/* MODAL XEM CHI TIẾT HOẠT ĐỘNG KHI BẤM VÀO LỊCH */}
      {detailModal.open && activeDetailEvent && (
        <div
          onClick={() => setDetailModal({ open: false, dateStr: '', selectedEventId: null })}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            {/* Header ngày & nút đóng */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 text-xs font-bold text-brand">
                <CalendarIcon className="h-4 w-4" />
                <span>{formatVietnameseDate(detailModal.dateStr)}</span>
              </div>
              <button
                aria-label="Đóng"
                type="button"
                onClick={() => setDetailModal({ open: false, dateStr: '', selectedEventId: null })}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Nếu ngày đó có nhiều hơn 1 hoạt động, hiện tabs chọn nhanh */}
            {detailDayEvents.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {detailDayEvents.map((ev, index) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      setDetailModal((prev) => ({ ...prev, selectedEventId: ev.id }))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      ev.id === activeDetailEvent.id
                        ? 'bg-orange-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-orange-50'
                    }`}
                  >
                    Hoạt động {index + 1}
                  </button>
                ))}
              </div>
            )}

            {/* Nội dung chi tiết sự kiện */}
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const visual = getStatusBadge(activeDetailEvent.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${visual.badge}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${visual.dot}`} />
                      {visual.label}
                    </span>
                  );
                })()}

                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-brand" />
                  {activeDetailEvent.department}
                </span>
              </div>

              <h3 className="text-xl font-extrabold leading-snug text-slate-900">
                {activeDetailEvent.title}
              </h3>

              <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-700">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-brand" />
                  <span>
                    <strong>Thời gian:</strong>{' '}
                    {activeDetailEvent.startTime || 'Chưa cập nhật'}
                    {activeDetailEvent.endTime ? ` – ${activeDetailEvent.endTime}` : ''}
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>
                    <strong>Địa điểm:</strong>{' '}
                    {activeDetailEvent.location || activeDetailEvent.address || 'Chưa cập nhật địa điểm'}
                    {activeDetailEvent.address && activeDetailEvent.location ? (
                      <span className="block text-slate-500">{activeDetailEvent.address}</span>
                    ) : null}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onOpenMap && scheduleAddress(activeDetailEvent) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDetailModal({ open: false, dateStr: '', selectedEventId: null });
                        onOpenMap({ scheduleId: activeDetailEvent.id });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand"
                    >
                      <MapPin className="h-3.5 w-3.5 text-brand" />
                      <span>{tr('Xem trên bản đồ', 'View on the map', '在地图上查看')}</span>
                    </button>
                  )}
                  <AddToCalendar
                    compact
                    event={{
                      uid: `schedule-${activeDetailEvent.id}@ignisia-ptnk`,
                      title: activeDetailEvent.title,
                      date: activeDetailEvent.date,
                      startTime: activeDetailEvent.startTime,
                      endTime: activeDetailEvent.endTime,
                      location: activeDetailEvent.address || activeDetailEvent.location || '',
                      description: activeDetailEvent.description || '',
                      url: `${SITE_ORIGIN}/thoi-khoa-bieu`,
                    }}
                  />
                </div>
              </div>

              {activeDetailEvent.description && (
                <div>
                  <p className="text-xs font-bold text-slate-800">Nội dung chi tiết:</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {activeDetailEvent.description}
                  </p>
                </div>
              )}
            </div>

            {/* Nút hành động cuối modal */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              {showAdd ? (
                <div className="flex flex-wrap gap-2">
                  {editExistingMode !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => guard('schedule_edit', () => openEditModal(activeDetailEvent))}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold ${
                        editExistingMode === 'locked'
                          ? 'border-slate-200 bg-slate-100 text-slate-500'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-brand'
                      }`}
                    >
                      {editExistingMode === 'locked' ? <Lock className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                      <span>{tr('Chỉnh sửa', 'Edit', '编辑')}</span>
                    </button>
                  )}

                  {deleteMode !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() =>
                        guard('schedule_delete', async () => {
                          await onDeleteItem(activeDetailEvent.id);
                          setDetailModal({ open: false, dateStr: '', selectedEventId: null });
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold ${
                        deleteMode === 'locked'
                          ? 'border-slate-200 bg-slate-100 text-slate-500'
                          : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {deleteMode === 'locked' ? <Lock className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                      <span>{tr('Xóa', 'Delete', '删除')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      guard('schedule', () => {
                        const d = detailModal.dateStr;
                        setDetailModal({ open: false, dateStr: '', selectedEventId: null });
                        openAddModal(d);
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-brand hover:bg-orange-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {addMode === 'propose'
                        ? tr('Đề xuất thêm vào ngày này', 'Propose one for this day', '提议在这一天添加')
                        : tr('Thêm vào ngày này', 'Add to this day', '添加到这一天')}
                    </span>
                  </button>
                </div>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => setDetailModal({ open: false, dateStr: '', selectedEventId: null })}
                className="rounded-full bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA LỊCH HOẠT ĐỘNG CHO BAN ĐIỀU HÀNH */}
      {editorModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-brand">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {editorModal.editingItem ? 'Chỉnh sửa lịch hoạt động' : 'Thêm lịch hoạt động'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cập nhật trực tiếp lên Thời khóa biểu IGNISIA PTNK
                  </p>
                </div>
              </div>
              <button
                aria-label="Đóng"
                type="button"
                onClick={() => setEditorModal({ open: false, editingItem: null })}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditorSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tên hoạt động / Sự kiện *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nhập tên hoạt động..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Ngày diễn ra *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Giờ bắt đầu</label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Giờ kết thúc</label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Ban phụ trách
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  >
                    {SCHEDULE_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Trạng thái</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  >
                    {SCHEDULE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Địa điểm / Link họp
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Nhập địa điểm hoặc đường dẫn..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Địa chỉ trên bản đồ (không bắt buộc)', 'Map address (optional)', '地图地址（选填）')}
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder={tr('VD: 153 Nguyễn Chí Thanh, Quận 5, TP.HCM', 'e.g. 153 Nguyen Chi Thanh, District 5, HCMC', '例：胡志明市5郡 阮志青路153号')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {tr(
                    'Có địa chỉ thì hoạt động sẽ hiện thành ghim trên Bản đồ thiện nguyện. Hoạt động online thì để trống.',
                    'With an address the activity appears as a pin on the Charity Map. Leave it empty for online activities.',
                    '填写地址后，该活动会显示在慈善地图上。线上活动请留空。'
                  )}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nội dung chi tiết
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Nhập thông tin chi tiết về hoạt động..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditorModal({ open: false, editingItem: null })}
                  className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-orange-700 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 hover:bg-orange-800"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {addMode === 'propose' && !editorModal.editingItem
                      ? tr('Gửi đề xuất', 'Send proposal', '提交提案')
                      : editExistingMode === 'propose' && editorModal.editingItem
                        ? tr('Gửi đề xuất sửa', 'Send edit proposal', '提交修改提案')
                        : tr('Lưu lên lịch', 'Save to the schedule', '保存到日程')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <CalendarFeedLink className="mt-4" />
    </section>
  );
}