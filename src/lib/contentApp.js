/*
 * Cầu nối React: một kho nội dung dùng chung cho cả web, cùng các hook đọc nội dung.
 * Mọi hook đều trả về nội dung gốc trong mã khi chưa có bản sửa, nên không bao giờ trống.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createContentStore } from './contentStore';
import { mergeSections, safeSection } from './contentCore';
import { INTRO } from '../data/introContent';

export const contentStore = createContentStore({
  client: isSupabaseConfigured ? supabase : null,
  storage: typeof localStorage !== 'undefined' ? localStorage : null,
});

let started = false;
/** Gọi một lần ở App: tải nội dung và bật cập nhật tức thời. */
export function startContent() {
  if (started) return;
  started = true;
  contentStore.load();
  contentStore.start();
}

export function useContentVersion() {
  return useSyncExternalStore(contentStore.subscribe, contentStore.getVersion, contentStore.getVersion);
}

/** Đọc một khóa; `fallback` (nội dung gốc trong mã) được dùng khi chưa có bản sửa hoặc bản sửa sai kiểu. */
export function useContentValue(key, fallback) {
  useContentVersion();
  return safeSection(fallback, contentStore.get(key, undefined));
}

/** Toàn bộ nội dung trang Giới thiệu: bản gốc trong mã, phần nào có bản sửa thì thay thế phần đó. */
export function useIntro() {
  const v = useContentVersion();
  return useMemo(() => mergeSections(INTRO, contentStore.getRows(), 'intro.'), [v]);
}

export function useContentBoot() {
  useEffect(() => {
    startContent();
  }, []);
}

import { createContentAdmin } from './contentAdmin';

let adminCache = null;
let adminLang = '';
/** Bộ thao tác quản trị dùng chung (chỉ tạo lại khi đổi ngôn ngữ để thông báo lỗi đúng ngôn ngữ). */
export function getContentAdmin(tr) {
  const lang = (tr && tr.lang) || 'vi';
  if (!adminCache || adminLang !== lang) {
    adminCache = createContentAdmin({ client: supabase, store: contentStore, tr });
    adminLang = lang;
  }
  return adminCache;
}
