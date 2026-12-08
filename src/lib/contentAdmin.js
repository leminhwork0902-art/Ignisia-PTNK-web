/*
 * Thao tác của Ban Điều hành / Ban Dev trên nội dung động. Mọi hàm trả về { ok, ... } và KHÔNG ném lỗi,
 * để giao diện luôn hiện được lý do bằng tiếng người thay vì màn hình trắng.
 * Quyền thật nằm ở RLS (supabase/dot-10.sql); ở đây chỉ gọi và diễn giải kết quả.
 */
import { sameShape } from './contentCore.js';

/** Vì sao lệnh ghi bị từ chối? Chỉ đọc, không ghi gì. */
export async function explainDenied(client) {
  try {
    const { data: s } = await client.auth.getSession();
    if (!s || !s.session) return { kind: 'no_session' };
  } catch {
    return { kind: 'unknown' };
  }
  try {
    const { data } = await client.rpc('my_edit_scope');
    if (data && data.admin_now) return { kind: 'unknown' };
    if (data && (data.org_editor || data.legacy)) return { kind: 'needs_aal2' };
    return { kind: 'not_admin' };
  } catch {
    return { kind: 'unknown' };
  }
}

export function deniedMessage(kind, tr) {
  switch (kind) {
    case 'no_session':
      return tr('Bạn chưa đăng nhập hoặc phiên đã hết hạn. Hãy đăng nhập lại.', 'You are signed out or your session expired. Please sign in again.', '你尚未登录或登录已过期，请重新登录。');
    case 'needs_aal2':
      return tr('Tài khoản của bạn đã bật xác thực 2 yếu tố nhưng phiên này chưa nhập mã. Đăng xuất, đăng nhập lại và nhập mã 6 số.', 'Your account has two-step verification on, but this session has not entered the code yet. Sign out, sign in again and enter the 6-digit code.', '你的账户已开启两步验证，但本次会话尚未输入验证码。请退出后重新登录并输入 6 位验证码。');
    case 'not_admin':
      return tr('Máy chủ không coi tài khoản này là Ban Điều hành hoặc Ban Dev. Hãy nhờ quản trị viên kiểm tra email và ban của bạn trong danh sách nhân sự.', 'The server does not treat this account as Executive Board or Dev. Ask an admin to check your email and department in the member list.', '服务器未将此账户识别为执行委员会或开发组成员。请让管理员检查人员名单中的邮箱与部门。');
    default:
      return tr('Không lưu được. Bạn thử lại sau ít phút nhé.', 'Could not save. Please try again in a moment.', '保存失败，请稍后再试。');
  }
}

function errText(error, tr) {
  const msg = String((error && error.message) || '');
  if (/does not exist|schema cache|could not find the table/i.test(msg)) {
    return tr('Chưa chạy supabase/dot-10.sql nên chưa lưu được nội dung động.', 'supabase/dot-10.sql has not been run yet, so dynamic content cannot be saved.', '尚未运行 supabase/dot-10.sql，因此无法保存动态内容。');
  }
  return tr('Không lưu được. Bạn thử lại sau ít phút nhé.', 'Could not save. Please try again in a moment.', '保存失败，请稍后再试。');
}

export function createContentAdmin({ client, store = null, tr }) {
  const T = tr || ((vi) => vi);

  async function afterDenied() {
    const why = await explainDenied(client);
    return { ok: false, reason: why.kind, message: deniedMessage(why.kind, T) };
  }

  return {
    /** Lưu (xuất bản) một phần nội dung. `base` là bản gốc trong mã, dùng để chặn lưu sai kiểu. */
    async publish(key, value, base) {
      if (base !== undefined && !sameShape(base, value)) {
        return { ok: false, reason: 'shape', message: T('Nội dung sai cấu trúc (ví dụ mất một trường bắt buộc), nên chưa lưu.', 'The content has the wrong structure (for example a required field is missing), so it was not saved.', '内容结构不正确（例如缺少必填项），因此未保存。') };
      }
      try {
        const { data, error } = await client.from('site_content').upsert({ key, value }, { onConflict: 'key' }).select('key');
        if (error) {
          if (error.code === '42501') return afterDenied();
          return { ok: false, reason: 'error', message: errText(error, T) };
        }
        if (!data || !data.length) return afterDenied();
        if (store) store.setLocal(key, value);
        try {
          await client.from('site_content_drafts').delete().eq('key', key);
        } catch {
          // bản nháp cũ còn lại cũng không sao
        }
        return { ok: true };
      } catch {
        return { ok: false, reason: 'error', message: errText(null, T) };
      }
    },

    async saveDraft(key, value) {
      try {
        const { data, error } = await client.from('site_content_drafts').upsert({ key, value }, { onConflict: 'key' }).select('key');
        if (error) return error.code === '42501' ? afterDenied() : { ok: false, reason: 'error', message: errText(error, T) };
        if (!data || !data.length) return afterDenied();
        return { ok: true };
      } catch {
        return { ok: false, reason: 'error', message: errText(null, T) };
      }
    },

    async loadDraft(key) {
      try {
        const { data, error } = await client.from('site_content_drafts').select('value,updated_at').eq('key', key).maybeSingle();
        if (error || !data) return { ok: true, draft: null };
        return { ok: true, draft: data.value, at: data.updated_at };
      } catch {
        return { ok: true, draft: null };
      }
    },

    /** Đặt lại về nội dung gốc trong mã (xóa dòng bản sửa; bản cũ vẫn nằm trong lịch sử 20 bản). */
    async reset(key) {
      try {
        const { data, error } = await client.from('site_content').delete().eq('key', key).select('key');
        if (error) return error.code === '42501' ? afterDenied() : { ok: false, reason: 'error', message: errText(error, T) };
        if (store) store.removeLocal(key);
        return { ok: true, removed: Array.isArray(data) ? data.length : 0 };
      } catch {
        return { ok: false, reason: 'error', message: errText(null, T) };
      }
    },

    async history(key) {
      try {
        const { data, error } = await client
          .from('site_content_history')
          .select('id,value,saved_at')
          .eq('key', key)
          .order('id', { ascending: false })
          .limit(20);
        if (error) return { ok: false, reason: 'error', message: errText(error, T), items: [] };
        return { ok: true, items: data || [] };
      } catch {
        return { ok: false, reason: 'error', message: errText(null, T), items: [] };
      }
    },

    async listAudit(limit = 100) {
      try {
        const { data, error } = await client.from('admin_audit').select('id,at,actor_email,tbl,op,key').order('id', { ascending: false }).limit(limit);
        if (error) return { ok: false, items: [] };
        return { ok: true, items: data || [] };
      } catch {
        return { ok: false, items: [] };
      }
    },

    async listTrash() {
      try {
        const { data, error } = await client.from('deleted_items').select('id,tbl,row_id,row_data,deleted_at').order('deleted_at', { ascending: false }).limit(100);
        if (error) return { ok: false, items: [] };
        return { ok: true, items: data || [] };
      } catch {
        return { ok: false, items: [] };
      }
    },

    async restoreTrash(id) {
      try {
        const { error } = await client.rpc('restore_deleted_item', { p_id: id });
        if (error) return { ok: false, message: T('Không khôi phục được (có thể mục này đã được tạo lại).', 'Could not restore (the item may have been recreated).', '无法恢复（该条目可能已被重新创建）。') };
        return { ok: true };
      } catch {
        return { ok: false, message: errText(null, T) };
      }
    },
  };
}
