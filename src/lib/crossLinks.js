/*
 * Liên kết hai chiều giữa tổ chức đồng hành và chiến dịch.
 *  - Khung chi tiết tổ chức: tên chiến dịch đồng hành trở thành liên kết tới /chien-dich/<mã> khi khớp một chiến dịch có thật.
 *  - Trang chiến dịch: tên nhà tài trợ khớp một tổ chức trong danh sách thì trở thành liên kết tới trang Tổ chức tin tưởng.
 * Khớp theo tên đã bỏ dấu và dấu câu; không khớp thì để nguyên chữ, không tạo liên kết sai. Thuần JS để kiểm thử được.
 */
import { foldText } from './searchText.js';

const squash = (v) => foldText(v).replace(/[^a-z0-9]+/g, ' ').trim();

const words = (s) => (s ? s.split(' ').length : 0);
/** Chuỗi ngắn nằm trọn trong chuỗi dài chỉ tính là khớp khi nó đủ đặc trưng: từ 2 từ trở lên và dài ≥ 10 ký tự. */
const specific = (shorter) => words(shorter) >= 2 && shorter.length >= 10;

// Từ quá chung không đủ để nhận ra một chiến dịch ("Workshop", "Chiến dịch"...).
const GENERIC = new Set(['workshop', 'chien', 'dich', 'chuong', 'trinh', 'htt', 'httt', 'talkshow', 'hoat', 'dong', 'merch', 'order', 'ignisia', 'ptnk', 'club', 'giang', 'sinh']);

/**
 * Tên kiểu "Workshop Solace (12/2024)" (có ngày trong ngoặc) so với tên chiến dịch "Workshop Giáng sinh “Solace”":
 * bỏ phần trong ngoặc, mọi từ còn lại đều có trong tên chiến dịch, và có ít nhất một từ đặc trưng (≥ 5 ký tự, không phải từ chung).
 */
function tokenSubset(name, title) {
  const q = squash(String(name == null ? '' : name).replace(/\([^)]*\)/g, ' '));
  const tokens = q ? q.split(' ') : [];
  if (!tokens.length) return false;
  if (!tokens.some((x) => x.length >= 5 && !GENERIC.has(x))) return false;
  const pool = new Set(title.split(' '));
  return tokens.every((x) => pool.has(x));
}

/** Tên chiến dịch hoặc mã (không phân biệt dấu): bằng nhau thì khớp; hoặc tên đủ đặc trưng nằm trọn trong tên kia, hoặc cùng các từ đặc trưng. */
export function findCampaignByName(name, campaigns) {
  const q = squash(String(name == null ? '' : name));
  if (q.length < 3 || !Array.isArray(campaigns)) return null;
  let best = null;
  for (const c of campaigns) {
    if (!c) continue;
    const title = squash(c.title);
    const code = squash(c.code);
    if (q === title || (code && q === code)) return c;
    if (!best && title && ((title.includes(q) && specific(q)) || (q.includes(title) && specific(title)) || tokenSubset(name, title))) best = c;
  }
  return best;
}

/** Tổ chức khớp một tên nhà tài trợ (bằng nhau, hoặc tên đủ đặc trưng nằm trọn trong tên kia). */
export function findOrgForSponsor(sponsorName, orgs) {
  const q = squash(sponsorName);
  if (q.length < 3 || !Array.isArray(orgs)) return null;
  let best = null;
  for (const o of orgs) {
    if (!o) continue;
    const name = squash(o.name);
    const code = squash(o.code);
    if (q === name || (code && q === code)) return o;
    if (!best && name && ((name.includes(q) && specific(q)) || (q.includes(name) && specific(name)))) best = o;
  }
  return best;
}

/** Chiến dịch liên quan tới một tổ chức: theo danh sách `org.campaigns` (tên) và theo `campaign.sponsors` nhắc tên tổ chức. */
export function campaignsOfOrg(org, campaigns) {
  if (!org || !Array.isArray(campaigns)) return [];
  const out = [];
  const seen = new Set();
  const add = (c) => {
    if (c && !seen.has(c.id)) {
      seen.add(c.id);
      out.push(c);
    }
  };
  (Array.isArray(org.campaigns) ? org.campaigns : []).forEach((n) => add(findCampaignByName(n, campaigns)));
  campaigns.forEach((c) => {
    const list = Array.isArray(c && c.sponsors) ? c.sponsors : [];
    if (list.some((s) => findOrgForSponsor(typeof s === 'string' ? s : s && s.name, [org]))) add(c);
  });
  return out;
}
