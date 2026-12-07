/*
 * Khi một lệnh sửa hoặc xóa trên Supabase trả về 0 dòng (chính sách RLS chặn, hoặc dòng không còn), Supabase KHÔNG báo lỗi.
 * Hàm này chỉ ĐỌC (không ghi gì) để đoán nguyên nhân, giúp báo đúng việc cần làm thay vì một câu chung chung.
 * Mọi bước đều bọc try/catch; không bao giờ ném lỗi.
 *
 * Kết quả { kind, email }:
 *  - no_session:  chưa đăng nhập hoặc phiên đã hết hạn.
 *  - needs_aal2:  tài khoản đã bật TOTP nhưng phiên hiện tại chưa nhập mã (aal1); máy chủ chỉ cho Quản trị viên ở aal2.
 *  - row_missing: dòng không còn trên máy chủ (đã bị xóa).
 *  - not_admin:   dòng còn, phiên hợp lệ, nhưng máy chủ không coi tài khoản này là Quản trị viên.
 *  - unknown:     không đọc được trạng thái.
 */
export async function diagnoseDeniedWrite(client, { table, id }) {
  let email = '';
  try {
    const { data } = await client.auth.getSession();
    const session = data && data.session;
    if (!session) return { kind: 'no_session', email: '' };
    email = String((session.user && session.user.email) || '');
  } catch {
    return { kind: 'unknown', email: '' };
  }
  try {
    const { data } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') return { kind: 'needs_aal2', email };
  } catch {
    // không đọc được mức xác thực: đi tiếp
  }
  try {
    const { data, error } = await client.from(table).select('id').eq('id', id).maybeSingle();
    if (!error && !data) return { kind: 'row_missing', email };
  } catch {
    // không đọc được dòng: đi tiếp
  }
  return { kind: 'not_admin', email };
}
