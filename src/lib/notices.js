/*
 * Kho thông báo công khai cho chuông (bảng site_notices).
 *
 * Quy tắc hiển thị (RLS lo phần riêng tư; đây là phần lọc cho đúng người):
 *  - target_type trống: thông báo chung, ai cũng thấy.
 *  - kind = 'campaign' (chiến dịch mới): ai cũng thấy.
 *  - target_type = 'campaign' còn lại (cập nhật chiến dịch): chỉ người đang theo dõi chiến dịch đó.
 *  - target_type = 'user': RLS chỉ trả cho đúng người nhận; ở đây vẫn kiểm lại để chắc chắn.
 *
 * Cập nhật tức thì qua Supabase Realtime, có làm mới 60 giây khi tab đang mở. Bảng chưa tạo hoặc mất mạng:
 * danh sách rỗng, không báo lỗi.
 */
import { isMissingTableError } from './contentStore';

const REFRESH_MS = 60 * 1000;
const LIMIT = 40;
const BADGES = {
  info: ['Thông báo', 'Notice', '通知', 'bg-sky-50 text-sky-700'],
  campaign: ['Chiến dịch mới', 'New campaign', '新项目', 'bg-orange-50 text-brand'],
  post: ['Bài mới', 'New post', '新动态', 'bg-violet-50 text-violet-700'],
  transaction: ['Giao dịch', 'Transaction', '交易', 'bg-emerald-50 text-emerald-700'],
  update: ['Cập nhật', 'Update', '更新', 'bg-amber-50 text-amber-700'],
};

/** Một thông báo có hiện cho người này không. `following` là Set các chuỗi dạng "campaign:<id>". */
export function noticeVisible(n, { following = new Set(), uid = '' } = {}) {
  if (!n || !n.id) return false;
  const type = n.target_type || '';
  if (!type) return true;
  if (type === 'user') return Boolean(uid) && String(n.target_id) === String(uid);
  if (type === 'campaign') {
    if (n.kind === 'campaign') return true;
    return following.has(`campaign:${n.target_id}`);
  }
  return true;
}

const pick = (obj, lang) => {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.vi || obj.en || obj.zh || '';
};

/** Đổi một dòng site_notices thành mục hiển thị trong chuông. */
export function noticeToItem(n, lang = 'vi') {
  const idx = lang === 'en' ? 1 : lang === 'zh' ? 2 : 0;
  const b = BADGES[n.kind] || BADGES.info;
  return {
    id: `notice-${n.id}`,
    noticeId: n.id,
    at: n.at,
    badge: b[idx],
    badgeClass: b[3],
    title: pick(n.title, lang),
    subtitle: pick(n.body, lang),
    path: typeof n.link === 'string' && n.link.startsWith('/') && !n.link.startsWith('//') ? n.link : '/',
  };
}

export function createNoticeStore({ client = null, setTimer = setInterval, clearTimer = clearInterval } = {}) {
  let rows = [];
  let status = client ? 'idle' : 'offline';
  let version = 0;
  let channel = null;
  let timer = null;
  const subs = new Set();

  const emit = () => {
    version += 1;
    subs.forEach((fn) => {
      try {
        fn();
      } catch {
        // một người nghe lỗi không được làm hỏng người khác
      }
    });
  };

  const sortDesc = (list) => [...list].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));

  async function load() {
    if (!client) return false;
    try {
      const { data, error } = await client
        .from('site_notices')
        .select('id,at,kind,title,body,link,target_type,target_id')
        .order('at', { ascending: false })
        .limit(LIMIT);
      if (error) {
        status = isMissingTableError(error) ? 'missing' : 'error';
        return false;
      }
      status = 'ready';
      const next = sortDesc(Array.isArray(data) ? data : []);
      if (JSON.stringify(next.map((r) => r.id)) !== JSON.stringify(rows.map((r) => r.id))) {
        rows = next;
        emit();
      }
      return true;
    } catch {
      status = 'error';
      return false;
    }
  }

  function onChange(payload) {
    const type = payload && payload.eventType;
    if (type === 'INSERT' && payload.new && payload.new.id) {
      if (rows.some((r) => r.id === payload.new.id)) return;
      rows = sortDesc([payload.new, ...rows]).slice(0, LIMIT);
      emit();
    } else if (type === 'DELETE' && payload.old && payload.old.id) {
      const next = rows.filter((r) => r.id !== payload.old.id);
      if (next.length !== rows.length) {
        rows = next;
        emit();
      }
    }
  }

  function start() {
    if (!client || channel || timer) return;
    try {
      channel = client
        .channel('site-notices')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_notices' }, onChange)
        .subscribe();
    } catch {
      channel = null;
    }
    timer = setTimer(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (status === 'missing') return;
      load();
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
    getRows: () => rows,
    getVersion: () => version,
    getStatus: () => status,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    load,
    start,
    stop,
    /** Dùng khi thêm thông báo ngay sau khi chính mình tạo, hoặc khi đăng nhập/đăng xuất (đọc lại để lấy thông báo riêng). */
    reload: load,
    clear() {
      if (rows.length) {
        rows = [];
        emit();
      }
    },
  };
}
