import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarPlus, Download, ExternalLink } from 'lucide-react';
import { downloadIcs, googleCalendarUrl } from '../lib/ics';
import { parseTimeRange } from '../lib/workshopStatus';
import { noticeDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

/**
 * Nút "Thêm vào lịch": tải tệp .ics (Apple, Outlook, Google) hoặc mở thẳng Google Calendar.
 * Tự tách khoảng giờ (vd "08:00 - 11:30") và chặn nổi bọt click khi đặt trong thẻ có onClick.
 * event: { uid, title, date, startTime, endTime, location, description, url, tentative }
 * sessions: [{ label, event }]  dùng khi một sự kiện có nhiều ca; mỗi ca có một cặp lựa chọn riêng.
 */
export default function AddToCalendar({ event, sessions, compact = false, align = 'left', className = '' }) {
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

  const items = useMemo(() => {
    const raw = Array.isArray(sessions) && sessions.length ? sessions : event ? [{ label: '', event }] : [];
    return raw
      .map((it) => {
        const { startTime, endTime } = parseTimeRange(it.event?.startTime, it.event?.endTime);
        const ev = { ...it.event, startTime: startTime || it.event?.startTime || '', endTime: endTime || it.event?.endTime || '' };
        return { label: it.label || '', event: ev, gUrl: googleCalendarUrl(ev) };
      })
      .filter((it) => it.gUrl); // chưa có ngày hợp lệ thì không hiện
  }, [event, sessions]);

  if (items.length === 0) return null;
  const multi = items.length > 1;

  const onIcs = (e, it) => {
    e.stopPropagation();
    setOpen(false);
    if (!downloadIcs(it.event, it.event.title)) {
      noticeDialog({
        message: tr('Sự kiện này chưa có ngày hợp lệ để thêm vào lịch.', 'This event has no valid date to add to a calendar.', '该活动没有有效日期，无法添加到日历。'),
        tone: 'warning',
      });
    }
  };

  const itemCls =
    'flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-brand';

  return (
    <div ref={ref} onClick={(e) => e.stopPropagation()} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white font-bold text-brand-ember transition hover:bg-orange-50 ${
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
        }`}
      >
        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr('Thêm vào lịch', 'Add to calendar', '添加到日历')}</span>
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-30 mt-1.5 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl`}
        >
          {items.map((it, idx) => (
            <div key={it.event.uid || idx} className={idx > 0 ? 'mt-1 border-t border-slate-100 pt-1' : ''}>
              {multi && it.label && <p className="px-4 pt-1.5 pb-0.5 text-[11px] font-bold text-slate-500">{it.label}</p>}
              <a
                role="menuitem"
                href={it.gUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                }}
                className={itemCls}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Google Calendar</span>
              </a>
              <button type="button" role="menuitem" onClick={(e) => onIcs(e, it)} className={itemCls}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr('Tải tệp .ics (Apple, Outlook)', 'Download .ics (Apple, Outlook)', '下载 .ics（Apple、Outlook）')}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
