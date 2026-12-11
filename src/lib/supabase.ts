import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * The shared Supabase client, or null when no project is configured.
 * Everything that uses it must handle null: the game then runs local-only.
 */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { realtime: { params: { eventsPerSecond: 20 } } }) : null;

let pending: Promise<string | null> | null = null;

/**
 * Resolve this browser's anonymous user id, signing in the first time.
 * Resolves to null (never rejects) when Supabase is unconfigured or unreachable.
 */
export function ensureUser(): Promise<string | null> {
  if (!supabase) return Promise.resolve(null);
  const client = supabase;
  pending ??= (async () => {
    try {
      const { data } = await client.auth.getSession();
      if (data.session) return data.session.user.id;
      const res = await client.auth.signInAnonymously();
      if (res.error) throw res.error;
      return res.data.user?.id ?? null;
    } catch (err) {
      console.warn('[supabase] anonymous sign-in failed; playing locally', err);
      pending = null; // let a later call retry
      return null;
    }
  })();
  return pending;
}
