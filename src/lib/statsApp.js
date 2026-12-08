import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createStats } from './stats';

export const stats = createStats({
  client: isSupabaseConfigured ? supabase : null,
  storage: typeof sessionStorage !== 'undefined' ? sessionStorage : null,
});

export const bumpStat = (kind, key) => stats.bump(kind, key);
export const countVisit = () => stats.visit();
