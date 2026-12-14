/*
 * Tông nền khung logo. Logo chữ trắng hoặc nền trong suốt màu sáng cần khung tối mới đọc được.
 * Cách đặt: thêm `logoTone: 'dark'` vào đúng tổ chức trong trustedOrgsSeed.js, hoặc điền mã `id` của tổ chức vào DARK_LOGO_IDS dưới đây.
 * Bảng `trusted_orgs` trên Supabase chưa có cột này; nếu sau này thêm cột `logo_tone` ('light' | 'dark') thì khung cũng đọc cột đó.
 */
export const DARK_LOGO_IDS = new Set([]);

export function logoToneOf(org) {
  if (!org) return 'light';
  const t = String(org.logoTone || org.logo_tone || '').toLowerCase();
  if (t === 'dark') return 'dark';
  if (t === 'light') return 'light';
  return DARK_LOGO_IDS.has(org.id) ? 'dark' : 'light';
}
