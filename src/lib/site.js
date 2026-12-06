export const SITE_ORIGIN = 'https://ignisia-ptnk-web.vercel.app';

export function toCampaignSlug(camp) {
  return String(camp?.code || camp?.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
}

export function campaignUrl(camp) {
  return `${SITE_ORIGIN}/chien-dich/${toCampaignSlug(camp)}`;
}
