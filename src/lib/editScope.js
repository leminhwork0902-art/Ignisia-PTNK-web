/*
 * "Tôi được sửa nội dung web không?" — hỏi máy chủ (RPC my_edit_scope trong supabase/dot-10.sql).
 *
 * Máy chủ là nguồn thật: Ban Điều hành hoặc Ban Dev (ban CHÍNH hoặc ban PHỤ) và các email trong danh sách quản trị cũ
 * được sửa mọi thứ. Trưởng/Phó của ban khác thì KHÔNG sửa trực tiếp (chỉ gửi đề xuất). Chưa chạy dot-10.sql hoặc lỗi mạng:
 * trả về null, khi đó web giữ cách tính quyền cũ nên không ai mất quyền hay được thêm quyền ngoài ý muốn.
 */
import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';

/** Chuẩn hóa kết quả RPC về dạng cố định; sai dạng thì null. */
export function normalizeScope(data) {
  if (!data || typeof data !== 'object') return null;
  return {
    orgEditor: data.org_editor === true,
    dev: data.dev === true,
    legacy: data.legacy === true,
    adminNow: data.admin_now === true,
    member: data.member === true,
    lead: data.lead === true,
  };
}

/** Ai được coi là "Ban Điều hành / Ban Dev" trên giao diện? */
export function scopeIsEditor(scope) {
  return Boolean(scope && (scope.orgEditor || scope.legacy));
}

/** Ai được coi là Trưởng / Phó ban không thuộc Ban Điều hành / Ban Dev? */
export function scopeIsLead(scope) {
  return Boolean(scope && !scopeIsEditor(scope) && scope.lead);
}

/** Ai có thể mở trình sửa nội dung (trực tiếp hoặc gửi đề xuất)? */
export function scopeCanProposeContent(scope) {
  return Boolean(scope && (scopeIsEditor(scope) || scope.lead));
}

export function useEditScope(email, refreshKey = 0) {
  const [scope, setScope] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!email || !isSupabaseConfigured || !supabase) {
      setScope(null);
      return undefined;
    }
    (async () => {
      try {
        const { data, error } = await supabase.rpc('my_edit_scope');
        if (!alive) return;
        setScope(error ? null : normalizeScope(data));
      } catch {
        if (alive) setScope(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [email, refreshKey]);
  return scope;
}