/*
 * Trang riêng cho từng đơn vị đồng hành / nhà tài trợ (/nha-tai-tro/<tên>). Không có bảng dữ liệu riêng:
 * danh sách lấy từ mục "sponsors" mà Ban Điều hành đã nhập công khai trong từng chiến dịch, nên trang chỉ nói lại điều đã công khai
 * (tên, vai trò, các chiến dịch đã đồng hành). Không có số tiền.
 */
import { foldText } from './searchText.js';

export const SPONSOR_PREFIX = '/nha-tai-tro/';

const nameOf = (sp) => String(typeof sp === 'string' ? sp : (sp && sp.name) || '').replace(/\s+/g, ' ').trim();
const roleOf = (sp) => (sp && typeof sp === 'object' ? String(sp.role || '').replace(/\s+/g, ' ').trim() : '');

/** "Công ty Cổ phần Ánh Sáng" → "cong-ty-co-phan-anh-sang". Rỗng nếu tên không có chữ hay số nào. */
export function sponsorSlug(name) {
  return foldText(String(name || ''))
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

export function parseSponsorPath(pathname) {
  const p = String(pathname || '').replace(/\/+$/, '');
  if (!p.toLowerCase().startsWith(SPONSOR_PREFIX)) return null;
  let slug = '';
  try {
    slug = decodeURIComponent(p.slice(SPONSOR_PREFIX.length)).trim().toLowerCase();
  } catch {
    return null;
  }
  return /^[a-z0-9][a-z0-9-]{0,59}$/.test(slug) ? slug : null;
}

/** Gom theo đơn vị: [{slug, name, roles, campaigns}] — nhiều chiến dịch nhất lên đầu, bằng nhau thì theo tên. */
export function collectSponsors(campaigns) {
  const bySlug = new Map();
  (Array.isArray(campaigns) ? campaigns : []).forEach((c) => {
    const list = Array.isArray(c && c.sponsors) ? c.sponsors : [];
    list.forEach((sp) => {
      const name = nameOf(sp);
      const slug = sponsorSlug(name);
      if (!name || !slug) return;
      const entry = bySlug.get(slug) || { slug, name, roles: [], campaigns: [] };
      const role = roleOf(sp);
      if (role && !entry.roles.includes(role)) entry.roles.push(role);
      if (!entry.campaigns.some((x) => x.id === c.id)) entry.campaigns.push(c);
      if (name.length > entry.name.length) entry.name = name; // lấy cách viết đầy đủ nhất
      bySlug.set(slug, entry);
    });
  });
  return [...bySlug.values()].sort((a, b) => b.campaigns.length - a.campaigns.length || a.name.localeCompare(b.name, 'vi'));
}

export function findSponsor(list, slug) {
  return (Array.isArray(list) ? list : []).find((s) => s.slug === slug) || null;
}

export const sponsorPath = (name) => `${SPONSOR_PREFIX}${sponsorSlug(name)}`;
