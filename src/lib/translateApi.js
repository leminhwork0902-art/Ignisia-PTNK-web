/* Gọi /api/translate (chỉ Ban Điều hành / Ban Dev). Trả { ok, translations } hoặc { ok:false, message }, không ném lỗi. */
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { collectTriples, getAtPath, setAtPath } from './contentCore';
import { applyTranslation } from './translateCore';

export async function requestTranslations(items, targets = ['en', 'zh'], { fetchImpl = fetch, getToken } = {}) {
  try {
    let token = '';
    if (getToken) token = await getToken();
    else if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data?.session?.access_token || '';
    }
    if (!token) return { ok: false, message: 'Bạn cần đăng nhập lại để dùng gợi ý dịch.' };
    const res = await fetchImpl('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ items, targets }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || !json.ok) return { ok: false, message: (json && json.error) || 'Chưa dịch được lúc này, bạn thử lại sau nhé.' };
    return { ok: true, translations: json.translations || {} };
  } catch {
    return { ok: false, message: 'Chưa kết nối được máy chủ dịch.' };
  }
}

/**
 * Dịch mọi ô {vi,en,zh} trong `value` còn thiếu EN/ZH (hoặc tất cả khi overwrite). Trả về giá trị mới.
 * Mỗi lượt gọi tối đa 40 ô, chia lượt nếu nhiều hơn.
 */
export async function translateTree(value, { overwrite = false, onlyPaths = null, ...opts } = {}) {
  const all = collectTriples(value).filter((t) => t.vi.trim() && (overwrite || !t.en.trim() || !t.zh.trim()));
  const picked = onlyPaths ? all.filter((t) => onlyPaths.some((p) => JSON.stringify(p) === JSON.stringify(t.path))) : all;
  if (!picked.length) return { ok: true, value, count: 0 };
  let next = value;
  let count = 0;
  for (let i = 0; i < picked.length; i += 40) {
    const chunk = picked.slice(i, i + 40);
    const r = await requestTranslations(chunk.map((t, j) => ({ id: String(i + j), vi: t.vi })), ['en', 'zh'], opts);
    if (!r.ok) return { ok: false, value: next, count, message: r.message };
    chunk.forEach((t, j) => {
      const sug = r.translations[String(i + j)];
      if (!sug) return;
      next = setAtPath(next, t.path, applyTranslation(getAtPath(next, t.path), sug, overwrite));
      count += 1;
    });
  }
  return { ok: true, value: next, count };
}
