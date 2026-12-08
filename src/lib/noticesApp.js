import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createNoticeStore, noticeToItem, noticeVisible } from './notices';
import { useMyFollows } from './follow';

export const noticeStore = createNoticeStore({ client: isSupabaseConfigured ? supabase : null });

let started = false;
export function startNotices() {
  if (started) return;
  started = true;
  noticeStore.load();
  noticeStore.start();
}

/** Các mục thông báo công khai/riêng cho chuông, đã lọc theo người dùng và đúng ngôn ngữ. */
export function useSiteNotices({ uid = '', lang = 'vi' } = {}) {
  const v = useSyncExternalStore(noticeStore.subscribe, noticeStore.getVersion, noticeStore.getVersion);
  const { followingSet } = useMyFollows(uid);
  useEffect(() => {
    startNotices();
  }, []);
  // Đăng nhập/đăng xuất: đọc lại để có (hoặc bỏ) thông báo riêng của người này.
  useEffect(() => {
    noticeStore.reload();
  }, [uid]);
  return useMemo(
    () =>
      noticeStore
        .getRows()
        .filter((n) => noticeVisible(n, { following: followingSet, uid }))
        .map((n) => noticeToItem(n, lang)),
    [v, followingSet, uid, lang]
  );
}
