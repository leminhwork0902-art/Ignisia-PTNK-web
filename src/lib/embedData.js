/*
 * Tải MỘT chiến dịch cho thẻ nhúng, không cần chạy cả ứng dụng: bản gốc đóng gói sẵn, bảng `campaigns` (công khai)
 * và phần chi tiết trong `club_settings` (công khai) ghi đè theo đúng thứ tự mà trang chiến dịch đang dùng.
 */
import { INITIAL_CAMPAIGNS } from '../data/campaigns';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { campaignSlug } from './seoFeeds.js';

const COLS = 'id, title, code, category, location, goal, raised, supporters, days_left, image, summary';

const fromRow = (row) => ({
  id: row.id,
  title: String(row.title ?? ''),
  code: String(row.code ?? ''),
  category: String(row.category ?? ''),
  location: String(row.location ?? ''),
  goal: Number(row.goal) || 0,
  raised: Number(row.raised) || 0,
  supporters: Number(row.supporters) || 0,
  daysLeft: Number.isFinite(Number(row.days_left)) ? Number(row.days_left) : 15,
  image: row.image || '',
  summary: row.summary || '',
});

export async function loadEmbedCampaign(slug) {
  const seed = INITIAL_CAMPAIGNS.find((c) => campaignSlug(c) === slug) || null;
  if (!isSupabaseConfigured || !supabase) return seed;
  try {
    const [rowsRes, cfgRes] = await Promise.all([
      supabase.from('campaigns').select(COLS),
      supabase.from('club_settings').select('config').eq('id', 'default').maybeSingle(),
    ]);
    const row = !rowsRes.error && Array.isArray(rowsRes.data) ? rowsRes.data.find((r) => campaignSlug(r) === slug) : null;
    if (!row) return seed;
    const details = (cfgRes && !cfgRes.error && cfgRes.data && cfgRes.data.config && cfgRes.data.config.campaignDetailsById) || {};
    const base = fromRow(row);
    const merged = { ...(seed || {}), ...(details[base.id] || {}), ...base };
    if (!merged.image && seed && seed.image) merged.image = seed.image;
    return merged;
  } catch {
    return seed;
  }
}
