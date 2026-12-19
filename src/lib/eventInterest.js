/*
 * Đếm lượt quan tâm sự kiện (bảng event_interests, supabase/dot-15-dong-hanh.sql). Máy chủ chỉ trả con số, không trả danh sách người.
 * Chưa chạy SQL thì `available: false`: "Quan tâm" chỉ lưu trên trình duyệt như trước và không hiện số nào.
 */
export async function loadEventInterest(client) {
  const none = { available: false, totals: {}, mine: [] };
  if (!client) return none;
  try {
    const { data, error } = await client.rpc('event_interest_state');
    if (error) return none;
    const totals = {};
    const mine = [];
    (Array.isArray(data) ? data : []).forEach((r) => {
      const key = String(r?.event_key ?? '');
      const n = Math.floor(Number(r?.total));
      if (!key || !(n > 0)) return;
      totals[key] = n;
      if (r.mine === true) mine.push(key);
    });
    return { available: true, totals, mine };
  } catch {
    return none;
  }
}

/** Đưa về đúng trạng thái mong muốn. Hàm máy chủ chỉ biết bật/tắt, nên lệch (đã bấm ở máy khác) thì gọi thêm một lần. */
export async function setEventInterest(client, key, want) {
  if (!client) return false;
  try {
    for (let i = 0; i < 2; i += 1) {
      const { data, error } = await client.rpc('toggle_event_interest', { p_key: key });
      if (error) return false;
      if (data === want) return true;
    }
  } catch {
    // mạng lỗi: báo chưa lưu được
  }
  return false;
}
