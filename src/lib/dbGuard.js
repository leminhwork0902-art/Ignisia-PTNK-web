/*
 * Sửa hoặc xóa một dòng trên Supabase và XÁC NHẬN máy chủ đã làm thật.
 * Khi chính sách RLS chặn, lệnh update/delete trả về 0 dòng nhưng KHÔNG báo lỗi, nên giao diện không được cập nhật trước
 * khi máy chủ xác nhận. Hai hàm này luôn gắn .select(khóa) để đếm số dòng bị ảnh hưởng.
 * Nhận `client` từ ngoài để kiểm thử; không bao giờ đụng tới state của giao diện.
 */
import { diagnoseDeniedWrite } from './writeDenied.js';

function deniedError(kind) {
  const err = new Error('permission_denied');
  err.code = 'permission_denied';
  err.denied = kind || 'unknown';
  return err;
}

/**
 * Xóa các dòng khớp `key = value`. Trả về { deleted, alreadyGone }.
 * - Có lỗi từ máy chủ: ném lỗi gốc.
 * - 0 dòng: nếu dòng đã không còn (chẩn đoán row_missing) thì coi như đã xóa; ngược lại ném `permission_denied`.
 */
export async function deleteConfirmed(client, table, value, { key = 'id' } = {}) {
  if (!client) throw new Error('not_configured');
  const { data, error } = await client.from(table).delete().eq(key, value).select(key);
  if (error) throw error;
  if (Array.isArray(data) && data.length > 0) return { deleted: data.length, alreadyGone: false };
  const why = key === 'id' ? await diagnoseDeniedWrite(client, { table, id: value }) : { kind: 'unknown' };
  if (why.kind === 'row_missing') return { deleted: 0, alreadyGone: true };
  throw deniedError(why.kind);
}

/** Sửa các dòng khớp `key = value`. Trả về số dòng đã sửa; 0 dòng thì ném `permission_denied`. */
export async function updateConfirmed(client, table, patch, value, { key = 'id' } = {}) {
  if (!client) throw new Error('not_configured');
  const { data, error } = await client.from(table).update(patch).eq(key, value).select(key);
  if (error) throw error;
  if (!Array.isArray(data) || data.length === 0) throw deniedError('unknown');
  return data.length;
}

export const isPermissionDenied = (err) => Boolean(err) && (err.code === 'permission_denied' || String(err.message || '') === 'permission_denied');
