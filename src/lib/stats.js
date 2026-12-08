/*
 * Thống kê ẩn danh (không cookie, không IP, không định danh):
 *  - mỗi lượt truy cập chỉ đếm 1 lần cho mỗi tab mở (sessionStorage),
 *  - tìm kiếm không ra kết quả / câu hỏi bot không khớp chỉ ghi lại cụm từ đã LỌC thông tin cá nhân (tối đa 60 ký tự).
 * Lỗi mạng hoặc chưa chạy SQL thì bỏ qua lặng lẽ: thống kê không bao giờ được làm hỏng web.
 */
import { redactSensitive } from './chatText';

const KINDS = new Set(['visit', 'search_miss', 'faq_miss', 'chat_ai', 'chat_faq', 'chat_limit', 'push_on']);

/** Chuẩn hóa cụm từ trước khi gửi: lọc email/số điện thoại/mật khẩu, bỏ ký tự điều khiển, cắt 60 ký tự. */
export function cleanStatKey(text) {
  const raw = String(text || '');
  const redacted = redactSensitive(raw, []);
  // Có gì bị che nghĩa là câu có dữ liệu cá nhân: không ghi lại gì cả.
  if (redacted !== raw) return '';
  const s = redacted.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!s) return '';
  // Còn dấu hiệu dữ liệu cá nhân (chuỗi số dài, địa chỉ email sót) thì bỏ hẳn thay vì đoán.
  if (/\d{6,}/.test(s) || /@/.test(s)) return '';
  return s.slice(0, 60);
}

export function createStats({ client, storage = null } = {}) {
  const sent = new Set();
  async function bump(kind, key = '') {
    if (!client || !KINDS.has(kind)) return false;
    const clean = kind === 'search_miss' || kind === 'faq_miss' ? cleanStatKey(key) : '';
    if ((kind === 'search_miss' || kind === 'faq_miss') && !clean) return false;
    try {
      const { error } = await client.rpc('stat_bump', { p_kind: kind, p_key: clean });
      return !error;
    } catch {
      return false;
    }
  }
  async function visit() {
    const mark = 'ignisia_ptnk_visit_counted';
    try {
      if (storage && storage.getItem(mark)) return false;
      if (!storage && sent.has(mark)) return false;
    } catch {
      // storage bị chặn: dùng bộ nhớ tạm
      if (sent.has(mark)) return false;
    }
    sent.add(mark);
    try {
      if (storage) storage.setItem(mark, '1');
    } catch {
      // bỏ qua
    }
    return bump('visit');
  }
  return { bump, visit };
}
