import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { TIER, editModeFor, lockedMessage, tierRank } from './permissions';
import { noticeDialog } from './dialog';
import { useTr } from './tr';

const EditAccessContext = createContext({ tier: TIER.GUEST });

/** App bọc toàn site bằng thành phần này; mọi nơi còn lại chỉ gọi useEditAccess(). */
export function EditAccessProvider({ tier, accessInfo, children }) {
  const value = useMemo(() => ({ tier, accessInfo }), [tier, accessInfo]);
  return <EditAccessContext.Provider value={value}>{children}</EditAccessContext.Provider>;
}

/**
 *  mode(kind)        'direct' | 'propose' | 'locked' | 'hidden'
 *  show(kind)        true nếu cần hiện nút (mọi chế độ trừ hidden)
 *  guard(kind, fn)   chạy fn(mode) khi được phép; bị khóa thì hiện thông báo; ẩn thì không làm gì
 *  atLeast(tier)     so sánh cấp
 */
export function useEditAccess() {
  const { tier } = useContext(EditAccessContext);
  return useEditGuard(tier);
}

/** Dùng trực tiếp trong App (nơi chưa có Provider bên trên). */
export function useEditGuard(tier) {
  const tr = useTr();
  const mode = useCallback((kind) => editModeFor(tier, kind), [tier]);
  const show = useCallback((kind) => editModeFor(tier, kind) !== 'hidden', [tier]);
  const guard = useCallback(
    (kind, fn) => {
      const m = editModeFor(tier, kind);
      if (m === 'hidden') return undefined;
      if (m === 'locked') {
        noticeDialog({
          title: tr('Chưa thể sửa mục này', 'You can’t edit this yet', '暂时无法编辑'),
          message: lockedMessage(tier, kind, tr),
          tone: 'warning',
        });
        return undefined;
      }
      return fn ? fn(m) : undefined;
    },
    [tier, tr]
  );
  const atLeast = useCallback((t) => tierRank(tier) >= tierRank(t), [tier]);
  return { tier, mode, show, guard, atLeast };
}
