/*
 * Nạp bộ hỏi đáp cho trình duyệt: ưu tiên bảng `faq` trên Supabase (quản trị viên sửa được, RLS tự lọc mục chỉ-thành-viên),
 * không có / lỗi thì dùng bộ gốc đóng gói sẵn (src/data/faqSeed.js, nạp lười để không làm nặng trang đầu).
 */
import { supabase } from './supabaseClient';
import { mergeFaq, visibleFaq } from './faqEngine';

const TTL_MS = 60 * 1000;
let cache = { at: 0, value: null, inflight: null };

export function clearFaqCache() {
  cache = { at: 0, value: null, inflight: null };
}

async function loadSeed() {
  const m = await import('../data/faqSeed.js');
  return { seed: m.FAQ_SEED, categories: m.FAQ_CATEGORIES };
}

async function loadRows() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('faq')
      .select('id,category,q,a,kw,link,audience,status,sort')
      .eq('status', 'published')
      .order('sort', { ascending: true })
      .limit(600);
    if (error || !Array.isArray(data)) return null;
    return data;
  } catch {
    return null;
  }
}

/** @returns {Promise<{list: object[], categories: object[]}>} */
export async function loadFaq({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.value && now - cache.at < TTL_MS) return cache.value;
  if (cache.inflight) return cache.inflight;
  cache.inflight = (async () => {
    const [{ seed, categories }, rows] = await Promise.all([loadSeed(), loadRows()]);
    // RLS đã quyết định người này được thấy mục nào: ở đây chỉ bỏ mục hỏng / không hiển thị.
    const value = { list: visibleFaq(mergeFaq(seed, rows), { member: true }), categories };
    cache = { at: Date.now(), value, inflight: null };
    return value;
  })().catch((err) => {
    cache.inflight = null;
    throw err;
  });
  return cache.inflight;
}
