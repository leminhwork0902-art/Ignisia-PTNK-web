import React, { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { downloadIcs, googleCalendarUrl } from '../lib/ics';
import { getTodayVn } from '../lib/time';
import { noticeDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

/** Lịch nhắc ủng hộ lặp lại mỗi tháng (.ics hoặc Google Calendar). Không tự trừ tiền: chỉ nhắc. */
export default function MonthlyReminderButton({ clubConfig, donorCode = '', className = '' }) {
  const tr = useTr();
  const [day, setDay] = useState(() => Math.min(28, Number(getTodayVn().slice(8, 10)) || 1));
  const syntax = clubConfig?.fundAccount?.defaultSyntax || 'IGNISIA UNG HO';
  const nextDate = () => {
    const today = getTodayVn();
    const [y, m, d] = today.split('-').map(Number);
    let yy = y;
    let mm = m;
    if (d >= day) {
      mm += 1;
      if (mm > 12) {
        mm = 1;
        yy += 1;
      }
    }
    return `${yy}-${String(mm).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };
  const event = () => ({
    uid: `nhac-ung-ho-${day}`,
    title: tr('Ủng hộ IGNISIA PTNK (nhắc hằng tháng)', 'Give to IGNISIA PTNK (monthly reminder)', '支持 IGNISIA PTNK（每月提醒）'),
    date: nextDate(),
    startTime: '19:00',
    endTime: '19:15',
    recurrence: 'MONTHLY',
    description: tr(
      `Nội dung chuyển khoản: ${syntax}${donorCode ? ` ${donorCode}` : ''}. Xem sao kê công khai tại trang web của câu lạc bộ.`,
      `Transfer note: ${syntax}${donorCode ? ` ${donorCode}` : ''}. See the public ledger on the club’s website.`,
      `转账备注：${syntax}${donorCode ? ` ${donorCode}` : ''}。可在社团网站查看公开账目。`
    ),
  });
  const onIcs = () => {
    if (!downloadIcs(event(), 'nhac-ung-ho-ignisia')) {
      noticeDialog({ message: tr('Chưa tạo được lời nhắc.', 'Could not create the reminder.', '无法创建提醒。'), tone: 'warning' });
    }
  };
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
        {tr('Ngày', 'Day', '日')}
        <select value={day} onChange={(e) => setDay(Number(e.target.value))} className="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold" data-testid="reminder-day">
          {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={onIcs} className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800" data-testid="reminder-ics">
        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
        {tr('Tải lời nhắc (.ics)', 'Download reminder (.ics)', '下载提醒 (.ics)')}
      </button>
      <a href={googleCalendarUrl(event())} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-brand ring-1 ring-orange-200 hover:bg-orange-50">
        Google Calendar
      </a>
    </div>
  );
}
