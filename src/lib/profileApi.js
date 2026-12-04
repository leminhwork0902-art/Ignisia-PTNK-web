/* Hồ sơ cá nhân, theo dõi, hoạt động. Mọi thứ đi qua hàm RPC của supabase/social-v2.sql. */
import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export function isMissingSchemaError(err) {
  const code = err?.code || '';
  const msg = String(err?.message || '');
  return (
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    code === '42883' ||
    code === '42P01' ||
    /could not find the (function|table)/i.test(msg) ||
    /schema cache/i.test(msg)
  );
}

export function profileErrorMessage(err, tr) {
  const msg = String(err?.message || err || '');
  if (isMissingSchemaError(err)) {
    return tr(
      'Hệ thống hồ sơ chưa được bật. Ban Dev cần chạy supabase/social-v2.sql trước.',
      'Profiles are not enabled yet. The web team needs to run supabase/social-v2.sql first.',
      '个人资料功能尚未启用，需要网站组先运行 supabase/social-v2.sql。'
    );
  }
  if (msg.includes('username_taken')) {
    return tr('Tên người dùng này đã có người dùng.', 'That username is already taken.', '该用户名已被占用。');
  }
  if (msg.includes('invalid_username')) {
    return tr(
      'Tên người dùng gồm 3–30 ký tự: chữ thường, số, dấu chấm hoặc gạch dưới.',
      'Usernames are 3–30 characters: lowercase letters, digits, dots or underscores.',
      '用户名为 3–30 个字符：小写字母、数字、点或下划线。'
    );
  }
  if (msg.includes('display_name_too_long')) {
    return tr('Tên tài khoản tối đa 60 ký tự.', 'Display name can be at most 60 characters.', '账户名称最多 60 个字符。');
  }
  if (msg.includes('not_authenticated')) {
    return tr('Bạn cần đăng nhập lại.', 'Please sign in again.', '请重新登录。');
  }
  return tr('Có lỗi xảy ra, bạn thử lại nhé.', 'Something went wrong, please try again.', '出错了，请重试。');
}

function need() {
  if (!isSupabaseConfigured || !supabase) throw new Error('supabase_not_configured');
  return supabase;
}

export async function ensureMyProfile() {
  const { data, error } = await need().rpc('ensure_my_profile');
  if (error) throw error;
  return data;
}

export async function saveMyProfile(payload) {
  const sb = need();
  const { data, error } = await sb.rpc('save_my_profile', { p: payload });
  if (error) throw error;
  // Đồng bộ tên + ảnh sang tài khoản đăng nhập để thanh menu cập nhật ngay.
  try {
    const meta = {};
    if (data?.display_name) meta.full_name = data.display_name;
    if (data?.avatar_url) meta.avatar_url = data.avatar_url;
    if (data?.phone !== undefined) meta.phone_unit = data.phone || '';
    if (Object.keys(meta).length) await sb.auth.updateUser({ data: meta });
  } catch {
    // không chặn việc lưu hồ sơ
  }
  notifyProfileChanged(data);
  return data;
}

export async function setMyUsername(username) {
  const { data, error } = await need().rpc('set_my_username', { p_username: username });
  if (error) throw error;
  notifyProfileChanged(data);
  return data;
}

export async function getPublicProfile(username) {
  const { data, error } = await need().rpc('get_public_profile', { p_username: username });
  if (error) throw error;
  return data;
}

export async function getProfileActivity(userId) {
  const { data, error } = await need().rpc('profile_activity', { p_user: userId });
  if (error) throw error;
  return data || [];
}

export async function toggleFollow(type, id) {
  const { data, error } = await need().rpc('toggle_follow', { p_type: type, p_id: String(id) });
  if (error) throw error;
  return Boolean(data);
}

export async function fetchMyFollows() {
  const { data, error } = await need().rpc('my_follows');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function isFollowing(type, id) {
  const sb = need();
  const { data: sess } = await sb.auth.getSession();
  const uid = sess?.session?.user?.id;
  if (!uid) return false;
  const { data } = await sb
    .from('follows')
    .select('target_id')
    .eq('follower_id', uid)
    .eq('target_type', type)
    .eq('target_id', String(id))
    .maybeSingle();
  return Boolean(data);
}

/* Bộ nhớ chung cho hồ sơ của chính mình: sửa xong, mọi nơi đang dùng đều thấy ngay. */
const profileListeners = new Set();
let cachedProfile = null;
let cachedFor = null;
function notifyProfileChanged(p) {
  cachedProfile = p || cachedProfile;
  profileListeners.forEach((fn) => fn(cachedProfile));
}

export function useMyProfile(user) {
  const uid = user?.id || null;
  const [profile, setProfile] = useState(() => (cachedFor === uid ? cachedProfile : null));
  const [loading, setLoading] = useState(Boolean(uid) && !(cachedFor === uid && cachedProfile));
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!uid || !isSupabaseConfigured) {
      setLoading(false);
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const p = await ensureMyProfile();
      cachedProfile = p;
      cachedFor = uid;
      setProfile(p);
      return p;
    } catch (e) {
      setError(e);
      return null;
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (cachedFor !== uid) {
      cachedProfile = null;
      cachedFor = uid;
      setProfile(null);
    }
    if (uid) reload();
    else setLoading(false);
  }, [uid, reload]);

  useEffect(() => {
    const fn = (p) => setProfile(p);
    profileListeners.add(fn);
    return () => profileListeners.delete(fn);
  }, []);

  return { profile, loading, error, reload, setProfile: notifyProfileChanged };
}

/* Đường dẫn trang cá nhân công khai. */
export function profilePath(username) {
  return username ? `/u/${encodeURIComponent(username)}` : '/trang-ca-nhan';
}

export function goToProfile(username) {
  if (typeof window === 'undefined') return;
  const path = profilePath(username);
  if (window.location.pathname !== path) window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function goToPath(path) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname !== path) window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Hồ sơ của mình (có username, ảnh) để gắn vào bình luận. Dùng bộ nhớ nếu đã có, chưa có thì gọi một lần. */
export async function getMyProfileOnce(uid) {
  if (cachedFor === uid && cachedProfile) return cachedProfile;
  try {
    const p = await ensureMyProfile();
    cachedProfile = p;
    cachedFor = uid;
    return p;
  } catch {
    return null;
  }
}
