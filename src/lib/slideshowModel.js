/*
 * Trình chiếu sự kiện (/trinh-chieu): chiếu lần lượt giới thiệu CLB, các chiến dịch đang mở (kèm mã QR) và trang sao kê công khai.
 * Dùng cho màn hình ở gian hàng hoặc sự kiện. Chỉ dùng thông tin vốn đã công khai.
 */
import { qrDataUri } from './qr.js';
import { campaignFigures } from './campaignFacts.js';
import { clip, printOrigin } from './printSheet.js';
import { campaignSlug } from './seoFeeds.js';

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 30;
export const DEFAULT_SECONDS = 9;
export const MAX_CAMPAIGN_SLIDES = 6;

/** Số giây mỗi slide từ ?s= trên đường dẫn; ngoài khoảng cho phép thì kéo về khoảng đó, không hiểu thì dùng mặc định. */
export function slideSeconds(search) {
  const raw = new URLSearchParams(String(search || '')).get('s');
  if (raw === null || raw.trim() === '') return DEFAULT_SECONDS;
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_SECONDS;
  return Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(n)));
}

/** Chỉ số slide kế tiếp (dir = 1) hoặc trước đó (dir = -1), vòng lại ở hai đầu. */
export function stepIndex(index, count, dir) {
  if (!count || count < 1) return 0;
  return (((index + (dir < 0 ? -1 : 1)) % count) + count) % count;
}

const isOpen = (c) => (Number(c && c.daysLeft) || 0) > 0 && c.soldOut !== true;

/** Chiến dịch đưa vào trình chiếu: đang mở trước (giữ thứ tự sẵn có), thiếu thì bù bằng chiến dịch gần đây đã kết thúc. */
export function pickCampaigns(campaigns, max = MAX_CAMPAIGN_SLIDES) {
  const list = (Array.isArray(campaigns) ? campaigns : []).filter((c) => c && String(c.title || '').trim() && campaignSlug(c));
  const open = list.filter(isOpen);
  const rest = list.filter((c) => !isOpen(c));
  return [...open, ...rest].slice(0, max);
}

/**
 * @returns {{key:string, kind:'intro'|'campaign'|'closing', title:string, text:string, image:string, qr:string, shortUrl:string,
 *            ended:boolean, fund:{mode:string, raised:number, goal:number, pct:number}|null}[]}
 */
export function buildSlides({ campaigns = [], origin = '', clubName = 'IGNISIA PTNK', max = MAX_CAMPAIGN_SLIDES } = {}) {
  const base = printOrigin(origin);
  const mk = (url) => ({ qr: qrDataUri(url, { border: 0 }), shortUrl: url.replace(/^https:\/\//, '').replace(/\?.*$/, '') });
  const slides = [];
  const home = `${base}/?utm_source=slideshow`;
  slides.push({ key: 'intro', kind: 'intro', title: clubName, text: '', image: '', ended: false, fund: null, ...mk(home) });
  pickCampaigns(campaigns, max).forEach((c) => {
    const url = `${base}/chien-dich/${campaignSlug(c)}?utm_source=slideshow`;
    const f = campaignFigures(c);
    slides.push({
      key: `c-${campaignSlug(c)}`,
      kind: 'campaign',
      title: clip(c.title, 90),
      text: clip(c.summary, 190),
      image: String(c.image || ''),
      ended: !isOpen(c),
      fund: f.mode === 'pending' ? null : { mode: f.mode, raised: f.raised, goal: f.goal, pct: f.pct },
      ...mk(url),
    });
  });
  slides.push({ key: 'closing', kind: 'closing', title: '', text: '', image: '', ended: false, fund: null, ...mk(`${base}/sao-ke?utm_source=slideshow`) });
  return slides;
}
