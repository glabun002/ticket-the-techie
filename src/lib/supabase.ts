import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/**
 * The shared Supabase client, or null when no project is configured.
 * Solo mode never touches it; multiplayer features must handle the null case.
 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
