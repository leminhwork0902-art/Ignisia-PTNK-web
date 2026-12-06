import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Download, ExternalLink } from 'lucide-react';
import { downloadIcs, googleCalendarUrl } from '../lib/ics';
import { noticeDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

/**
 * Nút "Thêm vào lịch": tải tệp .ics (Apple, Outlook, Google) hoặc mở thẳng Google Calendar.
 * event: { uid, title, date, startTime, endTime, location, description, url }
 */
export default function AddToCalendar({ event, compact = false, className = '' }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const gUrl = googleCalendarUrl(event);
  if (!gUrl) return null; // chưa có ngày hợp lệ thì không hiện nút

  const onIcs = () => {
    setOpen(false);
    if (!downloadIcs(event, event.title)) {
      noticeDialog({
        message: tr('Sự kiện này chưa có ngày hợp lệ để thêm vào lịch.', 'This event has no valid date to add to a calendar.', '该活动没有有效日期，无法添加到日历。'),
        tone: 'warning',
      });
    }
  };

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white font-bold text-[#E2501A] transition hover:bg-orange-50 ${
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
        }`}
      >
        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr('Thêm vào lịch', 'Add to calendar', '添加到日历')}</span>
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
          <button type="button" role="menuitem" onClick={onIcs} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#FF6B2C]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr('Tải tệp .ics (Apple, Outlook)', 'Download .ics (Apple, Outlook)', '下载 .ics（Apple、Outlook）')}</span>
          </button>
          <a
            role="menuitem"
            href={gUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-[#FF6B2C]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Google Calendar</span>
          </a>
        </div>
      )}
    </div>
  );
}
