/*
 * Kho "nội dung động" phía trình duyệt.
 *
 * - Đọc bảng site_content (công khai) một lần khi mở web, nhớ bản gần nhất trong localStorage để lần sau hiện ngay.
 * - Cập nhật theo thời gian thực qua Supabase Realtime; nếu Realtime không chạy thì làm mới mỗi 60 giây khi tab đang mở.
 * - Bảng chưa tạo (chưa chạy dot-10.sql) hoặc lỗi mạng: KHÔNG báo lỗi, trả về "không có bản sửa" để web dùng nội dung gốc trong mã.
 *
 * `client` được truyền vào (không import supabaseClient ở đây) để test được bằng client giả.
 */

const CACHE_KEY = 'ignisia_ptnk_content_v1';
const REFRESH_MS = 60 * 1000;

/** Lỗi nghĩa là "bảng này chưa tồn tại / không đọc được": coi như chưa có bản sửa nào. */
export function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' || // relation does not exist
    code === 'PGRST205' || // table not in schema cache
    code === 'PGRST200' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

export function createContentStore({ client = null, storage = null, now = Date.now, setTimer = setInterval, clearTimer = clearInterval } = {}) {
  let rows = {};
  let stamps = {};
  let status = client ? 'idle' : 'offline'; // idle | loading | ready | missing | error | offline
  let version = 0;
  let channel = null;
  let timer = null;
  let lastLoadAt = 0;
  const subs = new Set();

  try {
    const raw = storage && storage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.rows && typeof parsed.rows === 'object') {
        rows = parsed.rows;
        stamps = parsed.stamps && typeof parsed.stamps === 'object' ? parsed.stamps : {};
      }
    }
  } catch {
    rows = {};
  }

  function persist() {
    try {
      if (storage) storage.setItem(CACHE_KEY, JSON.stringify({ rows, stamps, at: now() }));
    } catch {
      // bộ nhớ đầy hoặc bị chặn: bỏ qua
    }
  }

  function emit() {
    version += 1;
    subs.forEach((fn) => {
      try {
        fn();
      } catch {
        // một người nghe lỗi không được làm hỏng người khác
      }
    });
  }

  function replaceAll(list) {
    const nextRows = {};
    const nextStamps = {};
    (list || []).forEach((r) => {
      if (r && typeof r.key === 'string') {
        nextRows[r.key] = r.value;
        nextStamps[r.key] = r.updated_at || '';
      }
    });
    const same = JSON.stringify(nextRows) === JSON.stringify(rows);
    rows = nextRows;
    stamps = nextStamps;
    persist();
    if (!same) emit();
  }

  async function load({ force = false } = {}) {
    if (!client) return false;
    if (!force && status === 'loading') return false;
    status = 'loading';
    try {
      const { data, error } = await client.from('site_content').select('key,value,updated_at').limit(2000);
      lastLoadAt = now();
      if (error) {
        if (isMissingTableError(error)) {
          status = 'missing';
          if (Object.keys(rows).length) {
            rows = {};
            stamps = {};
            persist();
            emit();
          }
          return false;
        }
        status = 'error';
        return false;
      }
      status = 'ready';
      replaceAll(Array.isArray(data) ? data : []);
      return true;
    } catch {
      status = 'error';
      return false;
    }
  }

  function applyChange(payload) {
    const type = payload && payload.eventType;
    const row = payload && (type === 'DELETE' ? payload.old : payload.new);
    if (!row || typeof row.key !== 'string') return;
    if (type === 'DELETE') {
      if (!(row.key in rows)) return;
      const next = { ...rows };
      delete next[row.key];
      rows = next;
    } else {
      rows = { ...rows, [row.key]: row.value };
      stamps = { ...stamps, [row.key]: row.updated_at || '' };
    }
    persist();
    emit();
  }

  function start() {
    if (!client || channel || timer) return;
    try {
      channel = client
        .channel('site-content')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_content' }, applyChange)
        .subscribe();
    } catch {
      channel = null;
    }
    // Làm mới định kỳ: bù cho trường hợp Realtime rớt kết nối, và chỉ chạy khi tab đang hiển thị.
    timer = setTimer(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (status === 'missing') return;
      load({ force: true });
    }, REFRESH_MS);
  }

  function stop() {
    try {
      if (channel && client) client.removeChannel(channel);
    } catch {
      // bỏ qua
    }
    channel = null;
    if (timer) clearTimer(timer);
    timer = null;
  }

  return {
    get: (key, fallback) => (Object.prototype.hasOwnProperty.call(rows, key) && rows[key] !== null && rows[key] !== undefined ? rows[key] : fallback),
    getRows: () => rows,
    getVersion: () => version,
    getStatus: () => status,
    getLastLoadAt: () => lastLoadAt,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    load,
    start,
    stop,
    // Dùng sau khi chính mình lưu: hiện ngay không đợi Realtime.
    setLocal(key, value) {
      rows = { ...rows, [key]: value };
      persist();
      emit();
    },
    removeLocal(key) {
      if (!(key in rows)) return;
      const next = { ...rows };
      delete next[key];
      rows = next;
      persist();
      emit();
    },
  };
}
