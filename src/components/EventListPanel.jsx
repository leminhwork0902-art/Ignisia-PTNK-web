import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, CalendarDays, MapPin, Search } from 'lucide-react';
import AddToCalendar from './AddToCalendar';
import Pager from './Pager';
import { loadEventInterest, setEventInterest } from '../lib/eventInterest';
import { buildEventList, filterEvents, readSavedEvents, toggleSavedEvent } from '../lib/eventList';
import { formatDateIso } from '../lib/format';
import { paginate } from '../lib/pager';
import { SITE_ORIGIN, toCampaignSlug } from '../lib/site';
import { supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

const PAGE_SIZE = 6;
const store = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/** Danh sách sự kiện dưới lịch tháng: sắp diễn ra, đã diễn ra, sự kiện mình quan tâm; có tìm kiếm và phân trang. */
export default function EventListPanel({
  scheduleItems = [],
  campaigns = [],
  todayIso,
  onOpenCampaign,
  onOpenSchedule,
  currentUser = null,
}) {
  const tr = useTr();
  const [tab, setTab] = useState('upcoming');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState(() => readSavedEvents(store()));
  const [server, setServer] = useState({ available: false, totals: {}, mine: [] });
  const [busy, setBusy] = useState('');
  const [warn, setWarn] = useState('');
  const me = currentUser?.email || '';

  // Số lượt quan tâm từ máy chủ (dot-15). Đã đăng nhập thì gộp thêm sự kiện từng lưu ở máy khác vào danh sách trên trình duyệt này.
  useEffect(() => {
    let alive = true;
    loadEventInterest(supabase).then((r) => {
      if (!alive) return;
      setServer(r);
      if (me && r.mine.length) {
        setSaved((list) => r.mine.filter((k) => !list.includes(k)).reduce((acc, k) => toggleSavedEvent(store(), acc, k), list));
      }
    });
    return () => {
      alive = false;
    };
  }, [me]);

  const toggle = async (key) => {
    if (busy) return;
    const want = !saved.includes(key);
    setWarn('');
    setSaved((list) => toggleSavedEvent(store(), list, key));
    if (!me || !server.available) return;
    const had = server.mine.includes(key);
    if (had === want) return;
    setBusy(key);
    const ok = await setEventInterest(supabase, key, want);
    setBusy('');
    if (!ok) {
      setSaved((list) => toggleSavedEvent(store(), list, key)); // trả về như trước khi bấm
      setWarn(
        tr(
          'Chưa lưu được lên web. Bạn thử bấm lại sau nhé.',
          'Could not save to the site. Please try again later.',
          '未能保存到网站，请稍后再试。'
        )
      );
      return;
    }
    setServer((s) => ({
      ...s,
      mine: want ? [...s.mine, key] : s.mine.filter((k) => k !== key),
      totals: { ...s.totals, [key]: Math.max(0, (s.totals[key] || 0) + (want ? 1 : -1)) },
    }));
  };

  const events = useMemo(
    () => buildEventList({ scheduleItems, campaigns, todayIso }),
    [scheduleItems, campaigns, todayIso]
  );
  const found = useMemo(() => filterEvents(events, { tab, q: query, saved }), [events, tab, query, saved]);
  const counts = useMemo(
    () => ({
      upcoming: filterEvents(events, { tab: 'upcoming' }).length,
      past: filterEvents(events, { tab: 'past' }).length,
      saved: filterEvents(events, { tab: 'saved', saved }).length,
    }),
    [events, saved]
  );
  const info = paginate(found, page, PAGE_SIZE);

  const tabs = [
    ['upcoming', tr('Đang & sắp diễn ra', 'Now & upcoming', '进行中与即将举行')],
    ['past', tr('Đã diễn ra', 'Past', '已结束')],
    ['saved', tr('Quan tâm', 'Saved', '已关注')],
  ];
  const phaseLabel = {
    now: [tr('Đang diễn ra', 'Happening now', '进行中'), 'bg-emerald-50 text-emerald-800'],
    next: [tr('Sắp diễn ra', 'Upcoming', '即将举行'), 'bg-orange-50 text-brand'],
    past: [tr('Đã diễn ra', 'Past', '已结束'), 'bg-slate-100 text-slate-700'],
  };
  const emptyText = query.trim()
    ? tr('Không có sự kiện nào khớp từ khóa.', 'No events match your search.', '没有匹配的活动。')
    : tab === 'saved'
      ? tr(
          'Bạn chưa lưu sự kiện nào. Bấm "Quan tâm" ở một sự kiện để lưu lại.',
          'You have not saved any events. Press "Interested" on an event to keep it here.',
          '你还没有关注活动。点击活动上的“关注”即可保存。'
        )
      : tab === 'past'
        ? tr('Chưa có sự kiện nào đã diễn ra.', 'No past events yet.', '暂无已结束的活动。')
        : tr(
            'Hiện chưa có sự kiện mới. Bạn có thể xem các sự kiện đã diễn ra.',
            'No new events right now. You can browse past events.',
            '目前没有新活动，可以查看已结束的活动。'
          );

  return (
    <section
      aria-labelledby="event-list-title"
      className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      data-testid="event-list"
    >
      <h2 id="event-list-title" className="text-xl font-extrabold text-slate-900 sm:text-2xl">
        {tr('Danh sách sự kiện', 'Event list', '活动列表')}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {server.available && me
          ? tr(
              'Gồm lịch của câu lạc bộ, chiến dịch và workshop có ngày. Sự kiện bạn quan tâm được lưu vào tài khoản; mọi người chỉ thấy tổng số, không thấy tên bạn.',
              'Club schedule, campaigns and workshops with a date. Events you save are kept in your account; others only see the total, never your name.',
              '包括社团日程、有日期的项目与工作坊。你关注的活动保存在账号中；他人只能看到总数，看不到你的姓名。'
            )
          : tr(
          'Gồm lịch của câu lạc bộ, chiến dịch và workshop có ngày. Sự kiện bạn quan tâm được lưu trên trình duyệt này.',
          'Club schedule, campaigns and workshops with a date. Events you save stay in this browser.',
          '包括社团日程、有日期的项目与工作坊。你关注的活动保存在本浏览器中。'
        )}
      </p>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label={tr('Lọc sự kiện', 'Filter events', '筛选活动')} className="flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              data-testid={`event-tab-${id}`}
              onClick={() => {
                setTab(id);
                setPage(1);
              }}
              className={`min-h-9 rounded-full px-3.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-orange-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand'
              }`}
            >
              {label} ({counts[id]})
            </button>
          ))}
        </div>
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">{tr('Tìm sự kiện', 'Search events', '搜索活动')}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={tr('Tên sự kiện hoặc địa điểm', 'Event name or place', '活动名称或地点')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand"
            data-testid="event-search"
          />
        </label>
      </div>

      <p role="status" className="mt-2 text-xs font-semibold text-red-700">
        {warn}
      </p>
      {info.rows.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          {emptyText}
        </p>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {info.rows.map((ev) => {
            const isSaved = saved.includes(ev.key);
            const [text, cls] = phaseLabel[ev.phase];
            return (
              <li
                key={ev.key}
                className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4"
                data-testid="event-card"
              >
                <span className={`self-start rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>{text}</span>
                <button
                  type="button"
                  onClick={() => (ev.type === 'campaign' ? onOpenCampaign?.(ev.camp) : onOpenSchedule?.(ev.id))}
                  className="mt-2 line-clamp-2 min-h-6 text-left text-sm font-extrabold leading-snug text-slate-900 hover:text-brand"
                >
                  {ev.title}
                </button>
                <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                  <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                  <span>
                    {formatDateIso(ev.date, tr.lang)}
                    {ev.endDate !== ev.date ? ` – ${formatDateIso(ev.endDate, tr.lang)}` : ''}
                    {ev.time && ev.endDate === ev.date ? ` · ${ev.time}` : ''}
                  </span>
                </p>
                {ev.place && (
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                    <span className="line-clamp-2">{ev.place}</span>
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                  <button
                    type="button"
                    aria-pressed={isSaved}
                    aria-label={tr(`Quan tâm: ${ev.title}`, `Interested: ${ev.title}`, `关注：${ev.title}`)}
                    disabled={busy === ev.key}
                    onClick={() => toggle(ev.key)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition ${
                      isSaved
                        ? 'border-orange-200 bg-orange-50 text-brand'
                        : 'border-slate-200 text-slate-700 hover:border-brand hover:text-brand'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                    {isSaved ? tr('Đã quan tâm', 'Saved', '已关注') : tr('Quan tâm', 'Interested', '关注')}
                  </button>
                  {ev.phase !== 'past' && (
                    <AddToCalendar
                      compact
                      event={{
                        uid: ev.key,
                        title: ev.title,
                        date: ev.date,
                        startTime: ev.time,
                        location: ev.place,
                        url: ev.type === 'campaign' ? `${SITE_ORIGIN}/chien-dich/${toCampaignSlug(ev.camp)}` : `${SITE_ORIGIN}/thoi-khoa-bieu`,
                      }}
                    />
                  )}
                  {server.totals[ev.key] > 0 && (
                    <span className="text-xs text-slate-600" data-testid="event-interest">
                      {tr(
                        `${server.totals[ev.key]} người quan tâm`,
                        `${server.totals[ev.key]} interested`,
                        `${server.totals[ev.key]} 人关注`
                      )}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager
        info={info}
        onPage={setPage}
        label={tr('Trang danh sách sự kiện', 'Event pages', '活动列表分页')}
        testId="event-pager"
      />
    </section>
  );
}
