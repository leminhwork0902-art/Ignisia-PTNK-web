/*
 * Tìm kiếm mờ (không dấu, sai chính tả nhẹ) và sắp xếp danh sách chiến dịch.
 * Thuần JS để kiểm thử; CampaignSection chỉ gọi hàm này.
 */
import { buildIndex, normalizeSearch, scoreAt } from './fuzzy.js';

export const CAMPAIGN_SORTS = ['default', 'ending', 'progress', 'raised'];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function campaignText(c) {
  return [c.title, c.category, c.code, c.location, c.eventAddress, c.recipientAddress, c.shortDescription, c.summary, c.description]
    .filter(Boolean)
    .join(' ');
}

export function campaignProgress(c) {
  const goal = num(c.goal);
  return goal > 0 ? Math.min(100, Math.round((num(c.raised) / goal) * 100)) : 0;
}

/**
 * @param {object[]} items
 * @param {{ q?:string, sort?:string, threshold?:number }} o
 * @returns {{ item:object, percent:number|null }[]} có `q` thì chỉ giữ mục đạt ngưỡng, xếp theo độ giống (rồi đến `sort`); không có `q` thì percent = null
 */
export function searchCampaigns(items, { q = '', sort = 'default', threshold = 0.6 } = {}) {
  const list = Array.isArray(items) ? items : [];
  let rows = list.map((item, i) => ({ item, percent: null, i }));
  if (normalizeSearch(q)) {
    const idx = buildIndex(list.map(campaignText));
    rows = rows
      .map((r) => ({ ...r, score: scoreAt(idx, r.i, q) }))
      .filter((r) => r.score >= threshold)
      .map((r) => ({ ...r, percent: Math.round(r.score * 100) }));
  }
  const tie = (a, b) => a.i - b.i;
  const withQ = rows.some((r) => r.percent != null);
  const bySearch = (a, b) => (withQ ? b.percent - a.percent : 0);
  if (sort === 'progress') rows.sort((a, b) => bySearch(a, b) || campaignProgress(b.item) - campaignProgress(a.item) || tie(a, b));
  else if (sort === 'raised') rows.sort((a, b) => bySearch(a, b) || num(b.item.raised) - num(a.item.raised) || tie(a, b));
  else if (sort === 'ending') {
    // Chiến dịch còn mở xếp trước, sắp hết hạn trước; đã kết thúc xuống cuối.
    const key = (c) => (num(c.daysLeft) > 0 ? num(c.daysLeft) : Number.POSITIVE_INFINITY);
    rows.sort((a, b) => bySearch(a, b) || key(a.item) - key(b.item) || tie(a, b));
  } else rows.sort((a, b) => bySearch(a, b) || tie(a, b));
  return rows.map(({ item, percent }) => ({ item, percent }));
}
