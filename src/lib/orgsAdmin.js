/*
 * Thao tác của Ban Điều hành với danh sách "Tổ chức tin tưởng" (bảng trusted_orgs). Nhận `client` Supabase từ ngoài để kiểm thử.
 * Gỡ một CLB = đặt visible=false (không xóa hẳn, khôi phục được trong Quản lý nội dung).
 */
import { seedRowsForDb } from './orgsCore.js';

const isHosted = (u) => /^https:\/\/res\.cloudinary\.com\//i.test(String(u || ''));

/** Gỡ một CLB khỏi dải. CLB còn ở bản gốc trong mã (bảng chưa có dòng) thì nhập cả bản gốc vào bảng trước, riêng CLB này đặt ẩn. */
export async function hideOrg(client, org, { seedRows = seedRowsForDb() } = {}) {
  if (!client) return { ok: false, error: 'missing' };
  if (!org || !org.name) return { ok: false, error: 'invalid' };
  try {
    if (org.fromDb) {
      const { data, error } = await client.from('trusted_orgs').update({ visible: false }).eq('id', org.id).select('id');
      if (error) return { ok: false, error: 'db' };
      return Array.isArray(data) && data.length === 0 ? { ok: false, error: 'denied' } : { ok: true };
    }
    const rows = seedRows.map((r) => (r.name === org.name ? { ...r, visible: false } : r));
    const { error } = await client.from('trusted_orgs').insert(rows);
    return error ? { ok: false, error: 'db' } : { ok: true };
  } catch {
    return { ok: false, error: 'db' };
  }
}

export async function restoreOrg(client, id) {
  if (!client || !id) return { ok: false, error: 'missing' };
  try {
    const { data, error } = await client.from('trusted_orgs').update({ visible: true }).eq('id', id).select('id');
    if (error) return { ok: false, error: 'db' };
    return Array.isArray(data) && data.length === 0 ? { ok: false, error: 'denied' } : { ok: true };
  } catch {
    return { ok: false, error: 'db' };
  }
}

/**
 * Lưu logo CLB (đang nằm trên máy chủ khác) về Cloudinary của câu lạc bộ để không bị mất khi nguồn đổi ảnh.
 * @param {{ rehost:(urls:string[])=>Promise<{urls:string[],failed:number}> }} o
 * @returns {Promise<{ok:boolean,saved:number,failed:number,error?:string}>}
 */
export async function importOrgLogos(client, { rehost, seedRows = seedRowsForDb() } = {}) {
  if (!client || !rehost) return { ok: false, saved: 0, failed: 0, error: 'missing' };
  try {
    const read = () => client.from('trusted_orgs').select('id,name,logo_url').limit(500);
    let { data, error } = await read();
    if (error) return { ok: false, saved: 0, failed: 0, error: 'db' };
    if (!Array.isArray(data) || data.length === 0) {
      const ins = await client.from('trusted_orgs').insert(seedRows);
      if (ins.error) return { ok: false, saved: 0, failed: 0, error: 'db' };
      ({ data, error } = await read());
      if (error || !Array.isArray(data)) return { ok: false, saved: 0, failed: 0, error: 'db' };
    }
    const todo = data.filter((r) => /^https:\/\//i.test(String(r.logo_url || '')) && !isHosted(r.logo_url));
    if (!todo.length) return { ok: true, saved: 0, failed: 0 };
    const res = await rehost(todo.map((r) => r.logo_url));
    let saved = 0;
    let failed = res.failed || 0;
    for (let i = 0; i < todo.length; i += 1) {
      const next = res.urls[i];
      if (!isHosted(next)) continue;
      const { data: done, error: e } = await client.from('trusted_orgs').update({ logo_url: next }).eq('id', todo[i].id).select('id');
      if (e || (Array.isArray(done) && done.length === 0)) failed += 1;
      else saved += 1;
    }
    return { ok: true, saved, failed };
  } catch {
    return { ok: false, saved: 0, failed: 0, error: 'db' };
  }
}
