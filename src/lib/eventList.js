/*
 * Danh sách sự kiện: gộp thời khóa biểu và chiến dịch / workshop có ngày, chia "đang & sắp diễn ra" và "đã diễn ra".
 * "Quan tâm" chỉ lưu mã sự kiện trên trình duyệt này, không gửi về máy chủ và không có bộ đếm.
 */
import { foldText } from './searchText.js';
import { isValidIsoDate } from './time';

export const SAVED_EVENTS_KEY = 'ignisia_saved_events_v1';
const MAX_SAVED = 200;
const s = (v) => String(v ?? '').trim();

export function buildEventList({ scheduleItems = [], campaigns = [], todayIso }) {
  const out = [];
  const seen = new Set();
  const push = (ev) => {
    const sig = `${ev.date}|${foldText(ev.title)}`;
    if (!ev.title || seen.has(sig)) return;
    seen.add(sig);
    const phase = ev.done || ev.endDate < todayIso ? 'past' : ev.date <= todayIso ? 'now' : 'next';
    out.push({ ...ev, phase });
  };
  // Chiến dịch đi trước: nếu lịch có mục trùng tên và ngày thì giữ bản mở được trang chi tiết.
  (campaigns || []).forEach((c) => {
    if (!c || !isValidIsoDate(c.eventDate)) return;
    const end = isValidIsoDate(c.endDate) && c.endDate > c.eventDate ? c.endDate : c.eventDate;
    push({ key: `c-${c.id}`, type: 'campaign', id: c.id, camp: c, title: s(c.title), date: c.eventDate, endDate: end, time: s(c.eventTime), place: s(c.eventAddress || c.location), done: false });
  });
  (scheduleItems || []).forEach((it) => {
    if (!it || !isValidIsoDate(it.date)) return;
    const time = [s(it.startTime), s(it.endTime)].filter(Boolean).join(' – ');
    push({ key: `s-${it.id}`, type: 'schedule', id: it.id, title: s(it.title), date: it.date, endDate: it.date, time, place: s(it.location || it.address), done: it.status === 'completed' });
  });
  return out;
}

/** tab: 'upcoming' (gần nhất trước) | 'past' (mới nhất trước) | 'saved' (sắp tới trước, đã qua sau). */
export function filterEvents(events, { tab = 'upcoming', q = '', saved = [] } = {}) {
  const query = foldText(s(q));
  const savedSet = new Set(saved);
  const asc = (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
  const list = (events || []).filter((e) => {
    if (tab === 'past' ? e.phase !== 'past' : tab === 'saved' ? !savedSet.has(e.key) : e.phase === 'past') return false;
    return !query || foldText(`${e.title} ${e.place}`).includes(query);
  });
  if (tab === 'past') return list.sort((a, b) => asc(b, a));
  return list.sort((a, b) => (a.phase === 'past') - (b.phase === 'past') || (a.phase === 'past' ? asc(b, a) : asc(a, b)));
}

export function readSavedEvents(storage) {
  try {
    const v = JSON.parse(storage.getItem(SAVED_EVENTS_KEY) || '[]');
    return Array.isArray(v) ? v.filter((k) => typeof k === 'string').slice(0, MAX_SAVED) : [];
  } catch {
    return [];
  }
}

/** Bật / tắt một sự kiện, trả về danh sách mới. Trình duyệt chặn lưu thì vẫn đổi trong phiên đang mở. */
export function toggleSavedEvent(storage, list, key) {
  const next = list.includes(key) ? list.filter((k) => k !== key) : [key, ...list].slice(0, MAX_SAVED);
  try {
    storage.setItem(SAVED_EVENTS_KEY, JSON.stringify(next));
  } catch {
    // bỏ qua
  }
  return next;
}
