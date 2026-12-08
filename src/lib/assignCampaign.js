/*
 * Ban Điều hành gán lại chiến dịch cho một giao dịch (ví dụ khoản chuyển khoản quên ghi mã đang nằm ở "Quỹ chung").
 * Ghi qua RPC `assign_transaction_campaign` (kiểm tra quyền ở máy chủ, có ghi nhật ký). /api/sync-statement không đổi.
 */
export const GENERAL_FUND = 'Quỹ chung IGNISIA';

/** Danh sách lựa chọn: Quỹ chung + tên các chiến dịch + giá trị hiện tại (nếu khác), không trùng, giữ thứ tự. */
export function campaignOptions(campaigns = [], current = '') {
  const out = [];
  const seen = new Set();
  const add = (v) => {
    const s = String(v || '').trim();
    if (!s || s.length > 160 || seen.has(s)) return;
    seen.add(s);
    out.push(s);
  };
  add(GENERAL_FUND);
  (campaigns || []).forEach((c) => add(c && c.title));
  add(current);
  return out;
}

export function assignErrorKey(error) {
  const msg = String((error && error.message) || error || '').toLowerCase();
  const code = String((error && error.code) || '');
  if (code === 'PGRST202' || msg.includes('could not find the function')) return 'missing';
  if (msg.includes('forbidden') || code === '42501') return 'denied';
  if (msg.includes('not_found')) return 'not_found';
  if (msg.includes('invalid_campaign')) return 'invalid';
  return 'other';
}

/** @returns {Promise<{ok:true}|{ok:false,error:'missing'|'denied'|'not_found'|'invalid'|'other'|'same'}>} */
export async function assignTransactionCampaign(client, txId, campaignTitle, current = '') {
  const id = String(txId || '').trim();
  const title = String(campaignTitle || '').trim();
  if (!client || typeof client.rpc !== 'function') return { ok: false, error: 'missing' };
  if (!id) return { ok: false, error: 'not_found' };
  if (title.length < 1 || title.length > 160) return { ok: false, error: 'invalid' };
  if (title === String(current || '').trim()) return { ok: false, error: 'same' };
  try {
    const { error } = await client.rpc('assign_transaction_campaign', { p_tx: id, p_campaign: title });
    return error ? { ok: false, error: assignErrorKey(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: assignErrorKey(e) };
  }
}
