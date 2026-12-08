import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { bumpStat } from './statsApp';
import { disablePush, enablePush, getPushState } from './pushCore';

const VAPID_KEY = String(import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim();
const client = isSupabaseConfigured ? supabase : null;

/** Trạng thái + hành động bật/tắt thông báo đẩy cho khung chuông. */
export function usePush() {
  const [state, setState] = useState('unconfigured');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    setState(await getPushState({ vapidKey: VAPID_KEY }));
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const enable = useCallback(async () => {
    setBusy(true);
    setMessage('');
    const r = await enablePush({ client, vapidKey: VAPID_KEY, onStat: (k) => bumpStat(k) });
    setBusy(false);
    if (!r.ok) setMessage(r.reason || 'error');
    await refresh();
    return r;
  }, [refresh]);

  const disable = useCallback(async () => {
    setBusy(true);
    const r = await disablePush({ client });
    setBusy(false);
    await refresh();
    return r;
  }, [refresh]);

  return { state, busy, message, enable, disable };
}
