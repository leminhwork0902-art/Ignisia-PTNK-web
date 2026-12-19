/*
 * Đồng hành gây quỹ: người ủng hộ soạn lời kêu gọi riêng cho một chiến dịch rồi chia sẻ.
 * Lời kêu gọi và mục tiêu chỉ nằm trong phần chữ người dùng tự đăng, KHÔNG đưa vào địa chỉ link (tránh ai đó gắn chữ lạ lên trang của CLB).
 * Link chỉ mang mã mời công khai (?ref=) nếu đã đăng nhập; tiền luôn vào thẳng tài khoản quỹ.
 */
import { inferCampaignType } from './campaignFilter';
import { isCampaignEnded } from './campaignState';
import { cleanRef } from './inviteRef';
import { toCampaignSlug } from './site';

export const COMPANION_PATH = '/dong-hanh';
export const FUND_PATH = '/tai-khoan-thien-nguyen';
export const MESSAGE_MAX = 400;

/** Chiến dịch còn nhận ủng hộ. */
export function companionCampaigns(campaigns) {
  return (Array.isArray(campaigns) ? campaigns : []).filter((c) => c && c.id && !isCampaignEnded(c) && inferCampaignType(c) !== 'media_support');
}

/** `campaign` null nghĩa là Quỹ chung. `base` là địa chỉ gốc đã chuẩn hóa (printOrigin). */
export function companionLink(campaign, username, base) {
  const path = campaign ? `/chien-dich/${toCampaignSlug(campaign)}` : FUND_PATH;
  const ref = cleanRef(username);
  return `${base}${path}${ref ? `?ref=${encodeURIComponent(ref)}` : ''}`;
}

/** Ghép bài đăng: lời kêu gọi, dòng mục tiêu (nếu có), link. */
export function companionPost({ message, goalLine, link }) {
  return [String(message ?? '').trim().slice(0, MESSAGE_MAX), String(goalLine ?? '').trim(), link].filter(Boolean).join('\n\n');
}

/** Đọc ?cd=<mã chiến dịch> để chọn sẵn; không thấy trong danh sách thì ''. */
export function companionPreset(search, campaigns) {
  const want = String(new URLSearchParams(String(search || '')).get('cd') || '').toLowerCase();
  const hit = want && companionCampaigns(campaigns).find((c) => toCampaignSlug(c) === want);
  return hit ? hit.id : '';
}
