/*
 * Dữ liệu có cấu trúc (JSON-LD) cho trang một chiến dịch, để Google hiểu đây là một sự kiện / trang chiến dịch của CLB.
 * Thuần dữ liệu: không đọc DOM, không gọi mạng. Chỉ dùng thông tin vốn đã hiện công khai trên trang chiến dịch.
 */
const isIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const https = (u) => (/^https:\/\/[^\s"<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');

function startDateOf(date, time) {
  const m = String(time || '').match(/(\d{1,2})\s*(?::|h|g)\s*(\d{2})?/i);
  if (!m) return date;
  const h = Number(m[1]);
  const mi = m[2] ? Number(m[2]) : 0;
  if (h > 23 || mi > 59) return date;
  return `${date}T${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:00+07:00`;
}

/**
 * @param {{ origin: string, slug: string, title: string, summary?: string, image?: string, location?: string,
 *   eventDate?: string, eventTime?: string, eventAddress?: string, soldOut?: boolean, registrationUrl?: string }} c
 * @param {{ name: string, url?: string }} org
 * @returns {object|null}
 */
export function buildCampaignJsonLd(c, org = { name: 'IGNISIA PTNK' }) {
  if (!c || !clip(c.title, 160) || !c.slug || !c.origin) return null;
  const url = `${String(c.origin).replace(/\/+$/, '')}/chien-dich/${c.slug}`;
  const name = clip(c.title, 160);
  const description = clip(c.summary, 300);
  const image = https(c.image);
  const organizer = { '@type': 'NGO', name: clip(org.name, 120) || 'IGNISIA PTNK', url: org.url || undefined };
  if (!isIso(c.eventDate)) {
    return { '@context': 'https://schema.org', '@type': 'WebPage', name, url, ...(description ? { description } : {}), ...(image ? { primaryImageOfPage: image } : {}), publisher: organizer };
  }
  const place = clip(c.eventAddress, 200) || clip(c.location, 120);
  const reg = https(c.registrationUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name,
    url,
    ...(description ? { description } : {}),
    ...(image ? { image: [image] } : {}),
    startDate: startDateOf(c.eventDate, c.eventTime),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(place ? { location: { '@type': 'Place', name: place, address: place } } : {}),
    organizer,
    ...(reg && !c.soldOut ? { offers: { '@type': 'Offer', url: reg, availability: 'https://schema.org/InStock' } } : {}),
    ...(c.soldOut ? { offers: { '@type': 'Offer', url: reg || url, availability: 'https://schema.org/SoldOut' } } : {}),
  };
}
