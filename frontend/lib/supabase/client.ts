import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { authCookieOptions } from "./cookie-options";

/**
 * Creates a Supabase client for Client Components.
 * Uses cookie-based SSR storage (never localStorage).
 */
export function createSupabaseBrowserClient() {
  if (!env.isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in frontend/.env.local."
    );
  }

  return createBrowserClient(env.supabaseUrl, env.supabasePublishableKey, { cookieOptions: authCookieOptions });
}
