/*
 * Phần thuần (không phụ thuộc trình duyệt) của cập nhật tức thời cho lượt tim và bình luận.
 * Dễ kiểm thử; engagement.js chỉ việc áp kết quả vào kho.
 */

const TARGETS = new Set(['campaign', 'social_post', 'comment']);

/**
 * Từ một sự kiện Realtime của bảng `reactions` suy ra thay đổi:
 *  { key, delta, mine }  (mine: true/false nếu là chính mình, null nếu của người khác)
 * Trả về null nếu sự kiện không dùng được. Khóa chính của reactions là (target_type, target_id, user_id)
 * nên sự kiện DELETE cũng mang đủ thông tin.
 */
export function reactionChange(payload, myUid = '') {
  const type = payload && payload.eventType;
  if (type !== 'INSERT' && type !== 'DELETE') return null;
  const row = type === 'INSERT' ? payload.new : payload.old;
  if (!row || !TARGETS.has(row.target_type) || row.target_id === undefined || row.target_id === null) return null;
  const mineEvent = Boolean(myUid) && String(row.user_id || '') === String(myUid);
  return {
    key: `${row.target_type}:${row.target_id}`,
    delta: type === 'INSERT' ? 1 : -1,
    mine: mineEvent ? type === 'INSERT' : null,
    own: mineEvent,
  };
}

/**
 * Sự kiện của bảng `comments` → cần đọc lại số bình luận của khóa nào.
 * INSERT biết rõ mục tiêu; DELETE (chỉ có id) thì trả 'all' để đọc lại các mục đang hiển thị.
 */
export function commentRefresh(payload) {
  const type = payload && payload.eventType;
  if (type === 'INSERT' || type === 'UPDATE') {
    const row = payload.new;
    if (!row || !row.target_type || row.target_id === undefined || row.target_id === null) return null;
    return { key: `${row.target_type}:${row.target_id}` };
  }
  if (type === 'DELETE') {
    const row = payload.old || {};
    if (row.target_type && row.target_id !== undefined && row.target_id !== null) return { key: `${row.target_type}:${row.target_id}` };
    return 'all';
  }
  return null;
}

/** Áp thay đổi tim vào Map đếm, không cho âm; chỉ đổi khi đã có số của mục đó (mục chưa tải thì lần tải đầu sẽ có số đúng). */
export function applyHeartDelta(hearts, change) {
  if (!change || !hearts.has(change.key)) return false;
  hearts.set(change.key, Math.max(0, (hearts.get(change.key) || 0) + change.delta));
  return true;
}
