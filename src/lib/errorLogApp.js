import { supabase, isSupabaseConfigured } from './supabaseClient';
import { createErrorLogger, installErrorReporting } from './errorLog';

export const errorLogger = createErrorLogger({
  client: isSupabaseConfigured ? supabase : null,
  release: String(import.meta.env.VITE_RELEASE || '').trim(),
});

let installed = false;
export function startErrorReporting() {
  if (installed) return;
  installed = true;
  installErrorReporting(errorLogger);
}

export const reportClientError = (err, extra) => errorLogger.report(err, extra);
