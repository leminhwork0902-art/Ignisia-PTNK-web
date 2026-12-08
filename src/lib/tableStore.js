/*
 * Kho "đọc cả bảng" nhỏ cho các bảng công khai ít dòng (trusted_orgs, journey_entries…): tải một lần,
 * làm mới theo Realtime (gộp các thay đổi liên tiếp thành một lần tải) và mỗi 60 giây khi tab đang mở.
 * Bảng chưa tạo hoặc lỗi mạng: trả danh sách rỗng, KHÔNG báo lỗi (web dùng bản gốc trong mã).
 */
import { isMissingTableError } from './contentStore';

export function createTableStore({ client = null, table, select = '*', order = null, limit = 500, setTimer = setInterval, clearTimer = clearInterval, debounceMs = 300 } = {}) {
  let rows = [];
  let status = client ? 'idle' : 'offline';
  let version = 0;
  let channel = null;
  let timer = null;
  let debounce = null;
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

  async function load() {
    if (!client) return false;
    try {
      let q = client.from(table).select(select);
      if (order) q = q.order(order.column, { ascending: order.ascending !== false });
      const { data, error } = await q.limit(limit);
      if (error) {
        status = isMissingTableError(error) ? 'missing' : 'error';
        if (status === 'missing' && rows.length) {
          rows = [];
          emit();
        }
        return false;
      }
      status = 'ready';
      const next = Array.isArray(data) ? data : [];
      if (JSON.stringify(next) !== JSON.stringify(rows)) {
        rows = next;
        emit();
      }
      return true;
    } catch {
      status = 'error';
      return false;
    }
  }

  function scheduleLoad() {
    if (debounce) return;
    debounce = setTimeout(() => {
      debounce = null;
      load();
    }, debounceMs);
  }

  return {
    getRows: () => rows,
    getVersion: () => version,
    getStatus: () => status,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    load,
    start() {
      if (!client || channel || timer) return;
      try {
        channel = client
          .channel(`table-${table}`)
          .on('postgres_changes', { event: '*', schema: 'public', table }, scheduleLoad)
          .subscribe();
      } catch {
        channel = null;
      }
      timer = setTimer(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        if (status === 'missing') return;
        load();
      }, 60 * 1000);
    },
    stop() {
      try {
        if (channel && client) client.removeChannel(channel);
      } catch {
        // bỏ qua
      }
      channel = null;
      if (timer) clearTimer(timer);
      timer = null;
      if (debounce) clearTimeout(debounce);
      debounce = null;
    },
    reload: load,
  };
}
