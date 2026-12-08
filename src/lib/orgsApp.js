import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createTableStore } from './tableStore';
import { mergeJourney, mergeTrustedOrgs } from './orgsCore';

const client = isSupabaseConfigured ? supabase : null;

export const orgsStore = createTableStore({
  client,
  table: 'trusted_orgs',
  select: 'id,name,field,logo_url,href,description,recruiting,visible,permission_ok,sort',
  order: { column: 'sort' },
});
export const journeyStore = createTableStore({
  client,
  table: 'journey_entries',
  select: 'id,happened_on,approx,title,kind,amount,meals,gifts,note,campaign_id,visible,sort',
  order: { column: 'happened_on' },
});

const started = new Set();
function boot(store, name) {
  if (started.has(name)) return;
  started.add(name);
  store.load();
  store.start();
}

function useStore(store, name) {
  const v = useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  useEffect(() => {
    boot(store, name);
  }, [store, name]);
  return v;
}

export function useTrustedOrgs() {
  const v = useStore(orgsStore, 'orgs');
  return useMemo(() => mergeTrustedOrgs(orgsStore.getRows()), [v]);
}

export function useJourney() {
  const v = useStore(journeyStore, 'journey');
  return useMemo(() => mergeJourney(journeyStore.getRows()), [v]);
}
