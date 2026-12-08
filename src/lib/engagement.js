/*
 * Kho dùng chung cho: thả tim, đếm bình luận, đếm lượt ủng hộ, người dùng hiện tại.
 * Không phụ thuộc App.jsx: App chỉ gọi setEngagementUser(currentUser) một lần mỗi khi đổi tài khoản.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { applyHeartDelta, commentRefresh, reactionChange } from './realtimeCore';

export const OPEN_AUTH_EVENT = 'ignisia:open-auth';

export function requestLogin(mode = 'login') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT, { detail: { mode } }));
}

/* ---------------------------------------------------------------- store */
const listeners = new Set();
let version = 0;
function emit() {
  version += 1;
  listeners.forEach((fn) => fn());
}
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const getVersion = () => version;
export function useEngagementVersion() {
  return useSyncExternalStore(subscribe, getVersion, getVersion);
}

const state = {
  user: null,
  hearts: new Map(), // 'campaign:abc' -> số tim
  mine: new Set(), // các khóa mình đã thả tim
  comments: new Map(), // 'campaign:abc' -> số bình luận
  askedHearts: new Set(),
  askedComments: new Set(),
  heartQueue: new Map(), // type -> Set(id)
  commentQueue: new Map(),
  heartTimer: null,
  commentTimer: null,
};

const keyOf = (type, id) => `${type}:${id}`;
const LOCAL_KEY = 'ignisia_v2_local_hearts';

function readLocalHearts() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function writeLocalHearts(obj) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

/* ---------------------------------------------------------------- người dùng */
export function setEngagementUser(user) {
  const next = user
    ? {
        id: user.id,
        email: user.email || '',
        fullName: user.fullName || '',
        avatarUrl: user.avatarUrl || '',
        isAdmin: Boolean(user.isAdmin),
      }
    : null;
  const prev = state.user;
  state.user = next;
  const changedUser = (prev?.id || null) !== (next?.id || null);
  if (changedUser) {
    state.mine = new Set();
    if (next && isSupabaseConfigured && supabase) loadMine(next.id);
  }
  emit();
}

export function getEngagementUser() {
  return state.user;
}

export function useEngagementUser() {
  useEngagementVersion();
  return state.user;
}

async function loadMine(uid) {
  try {
    const { data, error } = await supabase
      .from('reactions')
      .select('target_type, target_id')
      .eq('user_id', uid)
      .limit(3000);
    if (error || state.user?.id !== uid) return;
    const next = new Set();
    (data || []).forEach((r) => next.add(keyOf(r.target_type, r.target_id)));
    state.mine = next;
    emit();
  } catch {
    // ignore
  }
}

/* ---------------------------------------------------------------- thả tim */
function queueHeartCount(type, id) {
  const k = keyOf(type, id);
  if (state.hearts.has(k) || state.askedHearts.has(k)) return;
  state.askedHearts.add(k);

  if (!isSupabaseConfigured || !supabase) {
    const local = readLocalHearts();
    state.hearts.set(k, Number(local[k]?.count) || 0);
    return;
  }
  if (!state.heartQueue.has(type)) state.heartQueue.set(type, new Set());
  state.heartQueue.get(type).add(String(id));
  if (state.heartTimer) return;
  state.heartTimer = setTimeout(flushHearts, 40);
}

async function flushHearts() {
  state.heartTimer = null;
  const jobs = [...state.heartQueue.entries()];
  state.heartQueue = new Map();
  await Promise.all(
    jobs.map(async ([type, set]) => {
      const ids = [...set];
      for (let i = 0; i < ids.length; i += 150) {
        const chunk = ids.slice(i, i + 150);
        try {
          const { data, error } = await supabase.rpc('reaction_counts', { p_type: type, p_ids: chunk });
          if (error) throw error;
          chunk.forEach((id) => state.hearts.set(keyOf(type, id), 0));
          (data || []).forEach((r) => state.hearts.set(keyOf(type, r.target_id), Number(r.cnt) || 0));
        } catch {
          chunk.forEach((id) => state.askedHearts.delete(keyOf(type, id)));
        }
      }
    })
  );
  emit();
}

export async function toggleHeart(type, rawId) {
  const id = String(rawId);
  const k = keyOf(type, id);

  if (!isSupabaseConfigured || !supabase) {
    const local = readLocalHearts();
    const cur = local[k] || { count: 0, mine: false };
    const mine = !cur.mine;
    local[k] = { count: Math.max(0, (Number(cur.count) || 0) + (mine ? 1 : -1)), mine };
    writeLocalHearts(local);
    state.hearts.set(k, local[k].count);
    if (mine) state.mine.add(k);
    else state.mine.delete(k);
    emit();
    return mine;
  }

  const user = state.user;
  if (!user) {
    requestLogin('login');
    return false;
  }
  const was = state.mine.has(k);
  const prevCount = state.hearts.get(k) ?? 0;
  if (was) state.mine.delete(k);
  else state.mine.add(k);
  state.hearts.set(k, Math.max(0, prevCount + (was ? -1 : 1)));
  emit();

  const row = { target_type: type, target_id: id, user_id: user.id };
  const { error } = was
    ? await supabase.from('reactions').delete().match(row)
    : await supabase.from('reactions').insert(row);
  if (error && !(!was && error.code === '23505')) {
    if (was) state.mine.add(k);
    else state.mine.delete(k);
    state.hearts.set(k, prevCount);
    emit();
    return was;
  }
  return !was;
}

export function useHeart(type, id) {
  useEngagementVersion();
  useEffect(() => {
    if (id !== undefined && id !== null && id !== '') queueHeartCount(type, String(id));
  }, [type, id]);
  const k = keyOf(type, id);
  let mine = state.mine.has(k);
  if (!isSupabaseConfigured) mine = Boolean(readLocalHearts()[k]?.mine);
  return {
    count: state.hearts.get(k) ?? 0,
    loaded: state.hearts.has(k),
    mine,
    toggle: () => toggleHeart(type, id),
  };
}

/** Lấy số tim của nhiều mục một lúc (cho carousel nổi bật). Trả về hàm tra cứu theo id. */
export function useHeartCounts(type, ids) {
  useEngagementVersion();
  const joined = (ids || []).join('|');
  useEffect(() => {
    (ids || []).forEach((id) => queueHeartCount(type, String(id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, joined]);
  return (id) => state.hearts.get(keyOf(type, id)) ?? 0;
}

/* ---------------------------------------------------------------- đếm bình luận */
function queueCommentCount(type, id) {
  const k = keyOf(type, id);
  if (state.comments.has(k) || state.askedComments.has(k)) return;
  state.askedComments.add(k);
  if (!isSupabaseConfigured || !supabase) {
    state.comments.set(k, 0);
    return;
  }
  if (!state.commentQueue.has(type)) state.commentQueue.set(type, new Set());
  state.commentQueue.get(type).add(String(id));
  if (state.commentTimer) return;
  state.commentTimer = setTimeout(flushComments, 40);
}

async function flushComments() {
  state.commentTimer = null;
  const jobs = [...state.commentQueue.entries()];
  state.commentQueue = new Map();
  await Promise.all(
    jobs.map(async ([type, set]) => {
      const ids = [...set];
      for (let i = 0; i < ids.length; i += 150) {
        const chunk = ids.slice(i, i + 150);
        try {
          const { data, error } = await supabase.rpc('comment_counts', { p_type: type, p_ids: chunk });
          if (error) throw error;
          chunk.forEach((id) => state.comments.set(keyOf(type, id), 0));
          (data || []).forEach((r) => state.comments.set(keyOf(type, r.target_id), Number(r.cnt) || 0));
        } catch {
          chunk.forEach((id) => state.askedComments.delete(keyOf(type, id)));
        }
      }
    })
  );
  emit();
}

export function setCommentCount(type, id, count) {
  state.comments.set(keyOf(type, String(id)), Math.max(0, Number(count) || 0));
  state.askedComments.add(keyOf(type, String(id)));
  emit();
}

export function useCommentCount(type, id) {
  useEngagementVersion();
  useEffect(() => {
    if (id !== undefined && id !== null && id !== '') queueCommentCount(type, String(id));
  }, [type, id]);
  return state.comments.get(keyOf(type, id)) ?? 0;
}

/* ---------------------------------------------------------------- cập nhật tức thời */
let rtStarted = false;
let rtRefreshTimer = null;
const rtPendingKeys = new Set();
let rtRefreshAll = false;

async function refreshCommentKeys(keys) {
  const byType = new Map();
  keys.forEach((k) => {
    const i = k.indexOf(':');
    const type = k.slice(0, i);
    const id = k.slice(i + 1);
    if (!byType.has(type)) byType.set(type, []);
    byType.get(type).push(id);
  });
  await Promise.all(
    [...byType.entries()].map(async ([type, ids]) => {
      for (let i = 0; i < ids.length; i += 150) {
        const chunk = ids.slice(i, i + 150);
        try {
          const { data, error } = await supabase.rpc('comment_counts', { p_type: type, p_ids: chunk });
          if (error) throw error;
          chunk.forEach((id) => state.comments.set(keyOf(type, id), 0));
          (data || []).forEach((r) => state.comments.set(keyOf(type, r.target_id), Number(r.cnt) || 0));
        } catch {
          // lần làm mới sau sẽ thử lại
        }
      }
    })
  );
  emit();
}

function scheduleCommentRefresh() {
  if (rtRefreshTimer) return;
  rtRefreshTimer = setTimeout(() => {
    rtRefreshTimer = null;
    const keys = rtRefreshAll ? [...state.comments.keys()] : [...rtPendingKeys].filter((k) => state.comments.has(k));
    rtPendingKeys.clear();
    rtRefreshAll = false;
    if (keys.length) refreshCommentKeys(keys);
  }, 500);
}

/** Bật cập nhật tức thời cho lượt tim và số bình luận (gọi một lần ở App). Lỗi kết nối thì bỏ qua, số liệu vẫn đúng khi tải lại. */
export function startEngagementRealtime() {
  if (rtStarted || !isSupabaseConfigured || !supabase) return;
  rtStarted = true;
  try {
    supabase
      .channel('engagement-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, (payload) => {
        const ch = reactionChange(payload, state.user?.id || '');
        if (!ch) return;
        if (ch.own) {
          // Của chính mình: đã cập nhật ngay khi bấm; chỉ đồng bộ trạng thái "mình đã tim" khi bấm từ thiết bị khác.
          const was = state.mine.has(ch.key);
          if (ch.mine && !was) {
            state.mine.add(ch.key);
            applyHeartDelta(state.hearts, ch);
            emit();
          } else if (!ch.mine && was) {
            state.mine.delete(ch.key);
            applyHeartDelta(state.hearts, ch);
            emit();
          }
          return;
        }
        if (applyHeartDelta(state.hearts, ch)) emit();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, (payload) => {
        const r = commentRefresh(payload);
        if (!r) return;
        if (r === 'all') rtRefreshAll = true;
        else rtPendingKeys.add(r.key);
        scheduleCommentRefresh();
      })
      .subscribe();
  } catch {
    rtStarted = false;
  }
}

/* ---------------------------------------------------------------- lượt ủng hộ tự động */
export function foldText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const txCache = new WeakMap();
function txFolded(tx) {
  let hit = txCache.get(tx);
  if (!hit) {
    hit = {
      hay: ` ${foldText(`${tx.campaign || ''} ${tx.note || ''}`)} `,
      sender: foldText(tx.sender),
    };
    hit.glued = hit.hay.replace(/ /g, '');
    txCache.set(tx, hit);
  }
  return hit;
}

export function txMatchesCampaign(tx, camp) {
  const { hay } = txFolded(tx);
  const code = foldText(camp?.code);
  if (code.length >= 3 && hay.includes(` ${code} `)) return true;
  const title = foldText(camp?.title);
  return title.length >= 6 && hay.includes(title);
}

/** Số giao dịch THU khớp với từng chiến dịch (khớp theo mã hoặc tên trong cột chiến dịch / nội dung chuyển khoản). */
export function countSupportByCampaign(transactions, campaigns) {
  const out = {};
  const incoming = (transactions || []).filter((tx) => tx && tx.type === 'IN');
  (campaigns || []).forEach((camp) => {
    let n = 0;
    incoming.forEach((tx) => {
      if (txMatchesCampaign(tx, camp)) n += 1;
    });
    out[camp.id] = n;
  });
  return out;
}

/** Gắn số lượt ủng hộ tự đếm vào một chiến dịch. Có giao dịch khớp thì dùng số đó, chưa có thì giữ số đang lưu. */
export function applySupportCount(camp, transactions) {
  if (!camp || !Array.isArray(transactions) || transactions.length === 0) return camp;
  let n = 0;
  for (let i = 0; i < transactions.length; i += 1) {
    const tx = transactions[i];
    if (tx && tx.type === 'IN' && txMatchesCampaign(tx, camp)) n += 1;
  }
  return n > 0 ? { ...camp, supporters: n } : camp;
}

/** Giao dịch của một người: khớp mã ủng hộ cá nhân trong nội dung, hoặc tên hiển thị khi chuyển khoản. */
export function txBelongsToDonor(tx, { donorCode, donorAlias }) {
  if (!tx || tx.type !== 'IN') return false;
  const f = txFolded(tx);
  const code = foldText(donorCode).replace(/ /g, '');
  if (code.length >= 6 && f.glued.includes(code)) return true;
  const alias = foldText(donorAlias);
  return alias.length >= 3 && f.sender === alias;
}
