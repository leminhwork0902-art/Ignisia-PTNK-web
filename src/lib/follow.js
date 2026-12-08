import { useEffect, useSyncExternalStore } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createFollowStore, followKey } from './followCore';
import { requestLogin } from './engagement';

export const followStore = createFollowStore({ client: isSupabaseConfigured ? supabase : null });

function useFollowVersion() {
  return useSyncExternalStore(followStore.subscribe, followStore.getVersion, followStore.getVersion);
}

/** Danh sách theo dõi của người đang đăng nhập (dùng cho chuông để lọc thông báo chiến dịch). */
export function useMyFollows(uid) {
  const v = useFollowVersion();
  useEffect(() => {
    followStore.setUser(uid || '');
  }, [uid]);
  return { followingSet: followStore.all(), version: v };
}

/** Trạng thái theo dõi + số người theo dõi một mục; `toggle()` tự mở khung đăng nhập nếu chưa đăng nhập. */
export function useFollow(type, id) {
  useFollowVersion();
  useEffect(() => {
    if (id !== undefined && id !== null && id !== '') followStore.loadCount(type, String(id));
  }, [type, id]);
  return {
    available: followStore.isAvailable(),
    following: followStore.isFollowing(type, String(id)),
    count: followStore.count(type, String(id)),
    toggle: async () => {
      const r = await followStore.toggle(type, String(id));
      if (!r.ok && r.reason === 'login') requestLogin('login');
      return r;
    },
  };
}

export { followKey };
