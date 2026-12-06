// Các cuộc gọi nhỏ tới hàm RPC của supabase/dot-6.sql: huy hiệu thành viên, nối thẻ nhân sự với tài khoản,
// đăng ký hỗ trợ chiến dịch, lịch sử hoạt động thiện nguyện, tự sửa thẻ của mình.
// Chưa chạy dot-6.sql thì mọi hàm trả về rỗng thay vì làm hỏng trang.
import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { isMissingSchemaError } from './profileApi';

function ready() {
  return Boolean(isSupabaseConfigured && supabase);
}

async function safeRpc(name, args) {
  if (!ready()) return { data: null, error: { message: 'supabase_not_configured' } };
  try {
    return await supabase.rpc(name, args);
  } catch (error) {
    return { data: null, error };
  }
}

/* ---------------------------------------------------------------- nối thẻ nhân sự với tài khoản */
let linkedCache = { at: 0, map: {} };
/** @returns {Promise<Record<string,{username:string,avatarUrl:string}>>} theo mã thẻ nhân sự */
export async function fetchLinkedMembers(force = false) {
  if (!force && Date.now() - linkedCache.at < 60000) return linkedCache.map;
  const { data, error } = await safeRpc('org_members_linked');
  if (error || !Array.isArray(data)) return linkedCache.map;
  const map = {};
  data.forEach((r) => {
    map[r.member_id] = { username: r.username || '', avatarUrl: r.avatar_url || '' };
  });
  linkedCache = { at: Date.now(), map };
  return map;
}

/** Quản trị: email gắn với từng thẻ nhân sự (không công khai). */
export async function fetchMemberEmails() {
  const { data, error } = await safeRpc('admin_org_member_emails');
  if (error || !Array.isArray(data)) return {};
  const map = {};
  data.forEach((r) => {
    // Hàm SQL trả cột `id`; chấp nhận cả `member_id` cho các bản SQL cũ hơn.
    map[r.member_id ?? r.id] = r.email || '';
  });
  return map;
}

export function useLinkedMembers(enabled = true) {
  const [map, setMap] = useState(linkedCache.map);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    fetchLinkedMembers().then((m) => alive && setMap(m));
    const onChanged = () => fetchLinkedMembers(true).then((m) => alive && setMap(m));
    window.addEventListener('ignisia:profile-changed', onChanged);
    return () => {
      alive = false;
      window.removeEventListener('ignisia:profile-changed', onChanged);
    };
  }, [enabled]);
  return map;
}

/* ---------------------------------------------------------------- huy hiệu thành viên CLB trên bình luận */
const badgeCache = new Map();
export async function fetchMemberBadges(userIds) {
  const ids = [...new Set((userIds || []).filter(Boolean))];
  const need = ids.filter((id) => !badgeCache.has(id));
  if (need.length) {
    const { data, error } = await safeRpc('member_badges', { p_user_ids: need.slice(0, 200) });
    if (!error && Array.isArray(data)) {
      need.forEach((id) => badgeCache.set(id, null));
      data.forEach((r) => badgeCache.set(r.user_id, { department: r.department || '', role: r.role || '', isAdmin: Boolean(r.is_admin) }));
    }
  }
  const out = {};
  ids.forEach((id) => {
    const b = badgeCache.get(id);
    if (b) out[id] = b;
  });
  return out;
}

export function useMemberBadges(userIds) {
  const [map, setMap] = useState({});
  const key = [...new Set((userIds || []).filter(Boolean))].sort().join(',');
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    fetchMemberBadges(key.split(',')).then((m) => alive && setMap(m));
    return () => {
      alive = false;
    };
  }, [key]);
  return map;
}

/* ---------------------------------------------------------------- thẻ của chính mình */
export async function fetchMyMemberCard() {
  const { data, error } = await safeRpc('my_member_card');
  if (error) return null;
  return data && data.id ? data : null;
}

export async function updateMyMemberCard(payload) {
  const { data, error } = await safeRpc('update_my_member_card', { p: payload });
  if (error) throw error;
  return data;
}

/* ---------------------------------------------------------------- đăng ký hỗ trợ chiến dịch */
export async function getSignupCount(campaignId) {
  const { data, error } = await safeRpc('campaign_signup_count', { p_campaign_id: campaignId });
  return error ? null : Number(data) || 0;
}

export async function fetchMySignup(campaignId, userId) {
  if (!ready() || !userId) return null;
  try {
    const { data, error } = await supabase.from('campaign_signups').select('*').eq('campaign_id', campaignId).eq('user_id', userId).maybeSingle();
    return error ? null : data;
  } catch {
    return null;
  }
}

export async function signupCampaign(campaignId, title, note = '') {
  const { data, error } = await safeRpc('signup_campaign', { p_campaign_id: campaignId, p_title: title || '', p_note: note || '' });
  if (error) throw error;
  return data;
}

export async function cancelSignup(campaignId) {
  const { error } = await safeRpc('cancel_signup', { p_campaign_id: campaignId });
  if (error) throw error;
}

/** Quản trị: danh sách đăng ký của một chiến dịch. */
export async function fetchCampaignSignups(campaignId) {
  if (!ready()) return [];
  const { data, error } = await supabase.from('campaign_signups').select('*').eq('campaign_id', campaignId).order('created_at', { ascending: true }).limit(300);
  if (error) {
    if (isMissingSchemaError(error)) return [];
    throw error;
  }
  return data || [];
}

export async function confirmSignup(id, status, points = 0) {
  const { data, error } = await safeRpc('admin_confirm_signup', { p_id: id, p_status: status, p_points: points });
  if (error) throw error;
  return data;
}

export async function fetchMyVolunteerHistory() {
  const { data, error } = await safeRpc('my_volunteer_history');
  return error || !Array.isArray(data) ? [] : data;
}

export function clubApiErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg.includes('supabase_not_configured')) return tr('Website chưa kết nối máy chủ.', 'The site is not connected to the server.', '网站尚未连接服务器。');
  if (isMissingSchemaError(err)) return tr('Tính năng này cần chạy supabase/dot-6.sql trước.', 'This feature needs supabase/dot-6.sql to be run first.', '此功能需要先运行 supabase/dot-6.sql。');
  if (msg.includes('not_authenticated')) return tr('Bạn cần đăng nhập trước.', 'Please sign in first.', '请先登录。');
  if (msg.includes('too_many')) return tr('Hôm nay bạn đã đăng ký khá nhiều, thử lại vào ngày mai nhé.', 'You have signed up for many already today. Please try again tomorrow.', '今天报名较多，请明天再试。');
  if (msg.includes('invalid_link')) return tr('Liên kết Facebook / TikTok không hợp lệ.', 'The Facebook / TikTok link is not valid.', 'Facebook / TikTok 链接无效。');
  if (msg.includes('no_member_card')) return tr('Chưa có thẻ nhân sự nào gắn với email của bạn. Nhờ Ban điều hành nối giúp.', 'No member card is linked to your email yet. Ask the Executive Board to link it.', '尚无与你邮箱关联的成员资料，请联系执行委员会。');
  if (msg.includes('forbidden')) return tr('Bạn chưa có quyền thực hiện thao tác này.', 'You do not have permission for this.', '你没有执行此操作的权限。');
  return tr('Có lỗi xảy ra, bạn thử lại nhé.', 'Something went wrong, please try again.', '出错了，请重试。');
}
