/*
 * Kho theo dõi (người dùng / câu lạc bộ / chiến dịch) dùng chung cho cả web.
 * Ghi qua RPC `toggle_follow`, đọc số người theo dõi qua `follow_count`, danh sách của mình qua `my_follows`.
 * Chưa chạy dot-10b.sql thì `available` = false và nút theo dõi tự ẩn thay vì báo lỗi.
 */

export const followKey = (type, id) => `${type}:${id}`;

export function isMissingFollowError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST202' || // function not found in schema cache
    code === '42883' || // undefined_function
    code === '23514' || // check_violation: ràng buộc cũ chưa cho 'campaign'
    msg.includes('could not find the function') ||
    msg.includes('follows_target_type_check') ||
    msg.includes('does not exist')
  );
}

export function createFollowStore({ client = null } = {}) {
  let uid = '';
  let set = new Set();
  const counts = new Map();
  const asked = new Set();
  let available = Boolean(client);
  let version = 0;
  const subs = new Set();
  const emit = () => {
    version += 1;
    subs.forEach((fn) => {
      try {
        fn();
      } catch {
        // bỏ qua
      }
    });
  };

  async function loadMine() {
    if (!client || !uid) return;
    const me = uid;
    try {
      const { data, error } = await client.rpc('my_follows');
      if (me !== uid) return;
      if (error) {
        if (isMissingFollowError(error)) available = false;
        return;
      }
      set = new Set((Array.isArray(data) ? data : []).map((r) => followKey(r.target_type, r.target_id)));
      emit();
    } catch {
      // bỏ qua
    }
  }

  async function loadCount(type, id, { force = false } = {}) {
    if (!client || !available) return;
    const k = followKey(type, id);
    if (!force && (asked.has(k) || counts.has(k))) return;
    asked.add(k);
    try {
      const { data, error } = await client.rpc('follow_count', { p_type: type, p_id: String(id) });
      if (error) {
        asked.delete(k);
        if (isMissingFollowError(error)) {
          available = false;
          emit();
        }
        return;
      }
      counts.set(k, Number(data) || 0);
      emit();
    } catch {
      asked.delete(k);
    }
  }

  async function toggle(type, id) {
    if (!client || !available) return { ok: false, reason: 'unavailable' };
    if (!uid) return { ok: false, reason: 'login' };
    const k = followKey(type, id);
    const was = set.has(k);
    const prevCount = counts.get(k);
    // Cập nhật ngay cho mượt, sai thì trả lại.
    const next = new Set(set);
    if (was) next.delete(k);
    else next.add(k);
    set = next;
    if (typeof prevCount === 'number') counts.set(k, Math.max(0, prevCount + (was ? -1 : 1)));
    emit();
    try {
      const { data, error } = await client.rpc('toggle_follow', { p_type: type, p_id: String(id) });
      if (error) throw error;
      const now = Boolean(data);
      if (now !== !was) {
        const fix = new Set(set);
        if (now) fix.add(k);
        else fix.delete(k);
        set = fix;
        emit();
      }
      loadCount(type, id, { force: true });
      return { ok: true, following: now };
    } catch (e) {
      const back = new Set(set);
      if (was) back.add(k);
      else back.delete(k);
      set = back;
      if (typeof prevCount === 'number') counts.set(k, prevCount);
      if (isMissingFollowError(e)) available = false;
      emit();
      return { ok: false, reason: 'error', error: e };
    }
  }

  return {
    setUser(next) {
      const id = next || '';
      if (id === uid) return;
      uid = id;
      set = new Set();
      emit();
      if (uid) loadMine();
    },
    reload: loadMine,
    loadCount,
    toggle,
    isFollowing: (type, id) => set.has(followKey(type, id)),
    count: (type, id) => counts.get(followKey(type, id)),
    all: () => set,
    isAvailable: () => available,
    getVersion: () => version,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
