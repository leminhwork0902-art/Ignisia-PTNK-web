// Nhật ký làm việc của task (supabase/dot-7.sql). Chưa chạy dot-7.sql thì mọi hàm trả về
// { supported: false } và khung "Làm task / Nộp task" vẫn dùng được, chỉ không có nhật ký.
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isMissingSchemaError } from './profileApi';

export const AUDIT_EVENTS = [
  'open',
  'exit_request',
  'exit_cancel',
  'exit_confirm',
  'session_end',
  'submit',
  'approved',
  'changes_requested',
  'rejected',
  'doc_change',
];

export function newSessionId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* dùng cách dự phòng bên dưới */
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function mapAuditRow(r) {
  return {
    id: r.id,
    taskId: r.task_id,
    userId: r.user_id || '',
    userName: r.user_name || '',
    event: r.event,
    sessionId: r.session_id || '',
    docLabel: r.doc_label || '',
    durationSeconds: r.duration_seconds == null ? null : Number(r.duration_seconds),
    finished: r.finished == null ? null : Boolean(r.finished),
    note: r.note || '',
    createdAt: r.created_at || '',
  };
}

/** @returns {Promise<{supported:boolean, rows:any[]}>} */
export async function fetchTaskAudit(taskId, limit = 120) {
  if (!isSupabaseConfigured || !supabase) return { supported: false, rows: [] };
  const { data, error } = await supabase
    .from('task_audit_log')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    if (isMissingSchemaError(error)) return { supported: false, rows: [] };
    throw error;
  }
  return { supported: true, rows: (data || []).map(mapAuditRow) };
}

function rpcArgs({ taskId, event, sessionId, doc, seconds, finished, note }) {
  return {
    p_task_id: taskId,
    p_event: event,
    p_session: sessionId || '',
    p_doc: doc || '',
    p_seconds: Number.isFinite(seconds) ? Math.max(0, Math.min(86400, Math.round(seconds))) : null,
    p_finished: typeof finished === 'boolean' ? finished : null,
    p_note: String(note || '').slice(0, 300),
  };
}

/** Ghi một sự kiện thao tác. Không bao giờ ném lỗi: nhật ký hỏng không được làm hỏng việc đang làm. */
export async function logTaskEvent(payload) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, unsupported: true };
  try {
    const { error } = await supabase.rpc('log_task_event', rpcArgs(payload));
    if (error) return { ok: false, unsupported: isMissingSchemaError(error), error };
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function getAccessToken() {
  if (!isSupabaseConfigured || !supabase) return '';
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

/**
 * Dùng khi người dùng đóng tab / thoát trang: yêu cầu thường bị hủy nên dùng fetch keepalive.
 * Chỉ gửi mã phiên đăng nhập của chính người dùng (đã có sẵn trong trình duyệt), không lưu ở đâu cả.
 */
export function logTaskEventOnUnload(payload, accessToken) {
  const base = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || !accessToken || typeof fetch === 'undefined') return false;
  try {
    fetch(`${base.replace(/\/+$/, '')}/rest/v1/rpc/log_task_event`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: key,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(rpcArgs(payload)),
    }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
