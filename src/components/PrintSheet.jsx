import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SHEET_ROOT_ID, runSheetPrint } from '../lib/printSheet';

/**
 * Chỗ đặt tờ A4 để in. Trên màn hình bị ẩn; chỉ hiện khi in (xem index.css, lớp `printing-sheet`).
 * Dùng cùng `usePrintJob`: gọi `print(dữ liệu)` thì tờ được dựng, hộp thoại in mở, xong tự dọn.
 */
export default function PrintSheet({ children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div id={SHEET_ROOT_ID} aria-hidden="true">
      {children}
    </div>,
    document.body
  );
}

/** `[job, print]`: `job` khác null trong lúc đang in (dựng tờ khi đó); `print(dữ liệu)` bắt đầu in. */
export function usePrintJob() {
  const [job, setJob] = useState(null);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const print = useCallback(async (payload = true) => {
    if (busy.current) return;
    busy.current = true;
    setJob(payload);
    // chờ React dựng xong tờ rồi mới in
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await runSheetPrint();
    busy.current = false;
    if (alive.current) setJob(null);
  }, []);
  return [job, print];
}
