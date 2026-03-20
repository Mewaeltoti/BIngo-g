// Note: This app was originally built with Supabase.
// We are using Supabase for this specific clone as requested by the user.
// However, if you want to switch to Firebase, you can use the set_up_firebase tool.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

/**
 * Supabase client with lazy initialization.
 * This prevents the app from crashing on startup if VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY are missing.
 * The error will only be thrown when a component attempts to use the client.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(target, prop, receiver) {
    if (!client) {
      if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
        const errorMsg = 'Supabase URL and Publishable Key are missing. Please add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your environment variables in the Secrets panel.';
        console.error(errorMsg);
        throw new Error(errorMsg);
      }
      client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          storage: typeof window !== 'undefined' ? localStorage : undefined,
          persistSession: true,
          autoRefreshToken: true,
        }
      });
    }
    return Reflect.get(client, prop, receiver);
  }
});
