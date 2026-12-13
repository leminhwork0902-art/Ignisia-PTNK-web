/*
 * Khóa nơi nhận tiền (supabase/dot-12d-fund-lock.sql).
 * Đổi tài khoản quỹ hoặc ảnh mã QR chỉ đi qua hàm set_fund_config ở máy chủ, kèm phiên OTP email còn mới.
 * Phiên OTP đó là phiên "tạm" của bước xác nhận lại (reauthCore), nên hàm RPC được gọi bằng chính client tạm ấy.
 */
import { bankConfigChanged } from './reauthCore';

const FUND_KEYS = ['owner', 'bank', 'accountNumber', 'defaultSyntax'];
const norm = (v) => String(v == null ? '' : v).trim();

/** Chỉ gồm các mục thực sự thay đổi: { fundAccount?: {...}, qrImage?: string }. Rỗng nếu không đổi gì. */
export function buildFundPayload(prev, next) {
  const out = {};
  if (!next || typeof next !== 'object') return out;
  const a = (prev && prev.fundAccount) || {};
  const b = next.fundAccount;
  if (b && typeof b === 'object') {
    const changed = {};
    FUND_KEYS.forEach((k) => {
      if (norm(a[k]) !== norm(b[k])) changed[k] = norm(b[k]);
    });
    if (Object.keys(changed).length) out.fundAccount = changed;
  }
  if (Object.prototype.hasOwnProperty.call(next, 'qrImage') && norm(prev && prev.qrImage) !== norm(next.qrImage)) out.qrImage = norm(next.qrImage);
  return out;
}

/** Mã lỗi gọn từ lỗi của Supabase. */
export function fundErrorKey(error) {
  const msg = String((error && error.message) || error || '').toLowerCase();
  const code = String((error && error.code) || '');
  if (code === 'PGRST202' || msg.includes('could not find the function')) return 'missing';
  if (msg.includes('fund_forbidden')) return 'forbidden';
  if (msg.includes('fund_need_otp')) return 'need_otp';
  if (msg.includes('fund_locked')) return 'locked';
  if (msg.includes('not_signed_in')) return 'signed_out';
  if (msg.includes('invalid_input')) return 'invalid';
  if (msg.includes('network') || msg.includes('fetch')) return 'network';
  return 'other';
}

/** Câu thông báo cho người dùng theo mã lỗi (3 ngôn ngữ qua tr). */
export function fundErrorMessage(key, tr) {
  switch (key) {
    case 'forbidden':
      return tr(
        'Chỉ Chủ nhiệm, 2 Phó Chủ nhiệm và Trưởng ban, Phó ban Dev mới được đổi nơi nhận tiền. Tài khoản này chưa nằm trong nhóm đó.',
        'Only the President, the two Vice Presidents and the Dev lead and vice lead can change where the club receives money. This account is not in that group.',
        '只有社长、两位副社长以及开发部的正副部长可以更改收款信息。该账号不在此范围内。'
      );
    case 'need_otp':
      return tr(
        'Mã OTP đã hết hạn hoặc chưa được xác nhận. Bạn bấm Lưu lại và nhập mã mới gửi về email nhé.',
        'The one-time code expired or was not confirmed. Press Save again and enter the new code sent to your email.',
        '验证码已过期或未确认。请再次点击保存，并输入发送到邮箱的新验证码。'
      );
    case 'locked':
      return tr(
        'Máy chủ đã khóa tài khoản quỹ và ảnh mã QR. Có thể trang của bạn đang giữ bản cũ: hãy tải lại trang rồi sửa tiếp phần bạn cần.',
        'The server has locked the fund account and the QR image. Your page may hold an old copy: reload it and then continue with your change.',
        '服务器已锁定基金账户和二维码图片。可能是你的页面还是旧版本：请刷新页面后再继续修改。'
      );
    case 'signed_out':
      return tr('Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại rồi thử lại nhé.', 'Your session has expired. Sign in again and retry.', '登录已过期，请重新登录后再试。');
    case 'invalid':
      return tr(
        'Thông tin tài khoản hoặc ảnh QR chưa hợp lệ (ảnh phải là đường dẫn https hoặc ảnh có sẵn của web).',
        'The account details or QR image are not valid (the image must be an https link or one of the site images).',
        '账户信息或二维码图片无效（图片必须是 https 链接或网站自带图片）。'
      );
    default:
      return tr(
        'Chưa đổi được nơi nhận tiền. Bạn kiểm tra mạng rồi thử lại, chưa có gì bị thay đổi.',
        'Could not change the payment details. Check your connection and try again; nothing was changed.',
        '未能更改收款信息，请检查网络后重试，目前没有任何更改。'
      );
  }
}

/**
 * Áp thay đổi nơi nhận tiền lên máy chủ.
 * @param {{ proof: any, prev: any, next: any }} args  proof = client tạm đã xác minh OTP (reauth.proofClient())
 * @returns {Promise<{ok:true, skipped?: 'nochange'|'missing'} | {ok:false, error:string}>}
 *   `skipped: 'missing'` = hàm chưa được cài trên Supabase (chưa chạy dot-12d): để luồng cũ tiếp tục, web không bị kẹt.
 */
export async function applyFundChange({ proof, prev, next }) {
  if (!bankConfigChanged(prev, next)) return { ok: true, skipped: 'nochange' };
  const payload = buildFundPayload(prev, next);
  if (!Object.keys(payload).length) return { ok: true, skipped: 'nochange' };
  if (!proof || typeof proof.rpc !== 'function') return { ok: false, error: 'need_otp' };
  try {
    const { error } = await proof.rpc('set_fund_config', { p: payload });
    if (!error) return { ok: true };
    const key = fundErrorKey(error);
    return key === 'missing' ? { ok: true, skipped: 'missing' } : { ok: false, error: key };
  } catch (e) {
    return { ok: false, error: fundErrorKey(e) };
  }
}
