import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env.js';

let supabaseClient = null;

/**
 * Returns a server-side Supabase client instance.
 * Uses SUPABASE_SERVICE_ROLE_KEY if available (for backend-only operations),
 * falling back to SUPABASE_ANON_KEY.
 */
export function getSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!supabaseClient) {
    const key = env.supabaseServiceRoleKey || env.supabaseAnonKey;
    supabaseClient = createClient(env.supabaseUrl, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return supabaseClient;
}
