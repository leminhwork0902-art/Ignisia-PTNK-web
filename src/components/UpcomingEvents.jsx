import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, Timer } from 'lucide-react';
import AddToCalendar from './AddToCalendar';
import { campaignUrl } from '../lib/site';
import { isValidIsoDate } from '../lib/time';
import { formatCountdownLabel, getEventCountdown, getWorkshopMerchStatus, parseTimeRange } from '../lib/workshopStatus';
import { useTr } from '../lib/tr';

function formatDay(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const loc = lang === 'en' ? 'en-GB' : lang === 'zh' ? 'zh-CN' : 'vi-VN';
  return {
    day: String(d).padStart(2, '0'),
    month: dt.toLocaleDateString(loc, { month: 'short', timeZone: 'UTC' }),
    weekday: dt.toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' }),
  };
}

/**
 * Khối "Sắp diễn ra" ở trang chủ: tối đa 4 mục gần nhất từ thời khóa biểu và workshop / chiến dịch có ngày diễn ra.
 * Có đếm ngược theo giờ Việt Nam, nhãn trạng thái tự động (Early Bird / Regular / Hết vé / Đã đóng),
 * bấm địa chỉ nhảy thẳng tới ghim Bản đồ và nút Thêm vào lịch Google Calendar / .ics.
 */
export default function UpcomingEvents({ scheduleItems = [], campaigns = [], todayIso, onOpenCampaign, onOpenSchedule, onOpenMap }) {
  const tr = useTr();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const events = useMemo(() => {
    const list = [];
    scheduleItems.forEach((s) => {
      if (!isValidIsoDate(s.date) || (todayIso && s.date < todayIso) || s.status === 'completed') return;
      const parsed = parseTimeRange(s.startTime, s.endTime);
      list.push({
        key: `s-${s.id}`,
        type: 'schedule',
        id: s.id,
        title: s.title,
        date: s.date,
        rawTime: s.endTime ? `${s.startTime || ''} – ${s.endTime}` : s.startTime || '',
        startTime: parsed.startTime || s.startTime || '',
        endTime: parsed.endTime || s.endTime || '',
        place: s.address || s.location || '',
        placeSlug: s.placeSlug || '',
        description: s.description || '',
      });
    });
    campaigns.forEach((c) => {
      if (!isValidIsoDate(c.eventDate) || (todayIso && c.eventDate < todayIso)) return;
      const parsed = parseTimeRange(c.eventTime);
      list.push({
        key: `c-${c.id}`,
        type: 'campaign',
        id: c.id,
        camp: c,
        title: c.title,
        date: c.eventDate,
        rawTime: c.eventTime || '',
        startTime: parsed.startTime || c.eventTime || '',
        endTime: parsed.endTime || '',
        place: c.eventAddress || c.location || '',
        placeSlug: c.placeSlug || '',
        description: c.summary || '',
      });
    });
    list.sort((a, b) => (a.date === b.date ? String(a.startTime).localeCompare(String(b.startTime)) : a.date < b.date ? -1 : 1));
    return list.slice(0, 4);
  }, [scheduleItems, campaigns, todayIso]);

  if (events.length === 0) return null;

  return (
    <section aria-labelledby="upcoming-title" className="border-b border-slate-100 bg-white py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-brand">{tr('Đừng bỏ lỡ', 'Don’t miss', '请勿错过')}</p>
            <h2 id="upcoming-title" className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {tr('Sắp diễn ra', 'Coming up', '即将举行')}
            </h2>
          </div>
        </div>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {events.map((ev) => {
            const fd = formatDay(ev.date, tr.lang);
            const url = ev.type === 'campaign' ? campaignUrl(ev.camp) : `${window.location.origin}/thoi-khoa-bieu`;
            const countdown = getEventCountdown(ev.date, ev.startTime, now);
            const countdownText = formatCountdownLabel(countdown, tr.lang);
            const status = ev.type === 'campaign' ? getWorkshopMerchStatus(ev.camp, todayIso) : null;
            const mapTarget =
              ev.type === 'campaign'
                ? { campaignId: ev.id, placeSlug: ev.placeSlug, address: ev.place }
                : { scheduleId: ev.id, placeSlug: ev.placeSlug, address: ev.place };

            return (
              <li key={ev.key} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-200 hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5">
                  {countdownText ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        countdown?.isToday ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-orange-50 text-brand'
                      }`}
                    >
                      <Timer className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {countdownText}
                    </span>
                  ) : <span />}
                  {status ? (
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${status.badgeClass}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} aria-hidden="true" />
                      {status.label[tr.lang] || status.label.vi}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-orange-50 text-brand">
                    <span className="text-lg font-extrabold leading-none">{fd.day}</span>
                    <span className="mt-0.5 text-[10px] font-bold uppercase">{fd.month}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => (ev.type === 'campaign' ? onOpenCampaign?.(ev.camp) : onOpenSchedule?.(ev.id))}
                      className="line-clamp-2 min-h-6 text-left text-sm font-extrabold text-slate-900 hover:text-brand"
                    >
                      {ev.title}
                    </button>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold capitalize text-slate-500">
                      <CalendarDays className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{fd.weekday}</span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-[11px] text-slate-500">
                  {ev.rawTime && (
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                      <span>{ev.rawTime}</span>
                    </p>
                  )}
                  {ev.place && (
                    onOpenMap ? (
                      <button
                        type="button"
                        onClick={() => onOpenMap(mapTarget)}
                        className="flex w-full items-start gap-1.5 text-left transition hover:text-brand"
                      >
                        <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                        <span className="line-clamp-2 underline-offset-2 hover:underline">{ev.place}</span>
                      </button>
                    ) : (
                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
                        <span className="line-clamp-2">{ev.place}</span>
                      </p>
                    )
                  )}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <AddToCalendar
                    compact
                    event={{ uid: ev.key, title: ev.title, date: ev.date, startTime: ev.startTime, endTime: ev.endTime, location: ev.place, description: ev.description, url }}
                  />
                  {ev.place && onOpenMap && (
                    <button
                      type="button"
                      onClick={() => onOpenMap(mapTarget)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-brand hover:text-brand"
                    >
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {tr('Xem trên bản đồ', 'View on map', '在地图上查看')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}