import { type NextRequest, type NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { authCookieOptions } from "./cookie-options";

/**
 * Creates a Supabase client bound directly to a Route Handler's request cookies
 * and outgoing NextResponse cookies so Set-Cookie headers are always preserved
 * on redirects.
 */
export function createSupabaseRouteHandlerClient(
  request: NextRequest,
  response: NextResponse
) {
  if (!env.isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in frontend/.env.local."
    );
  }

  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });
}

/**
 * Copies any Supabase auth cookies from a temporary response onto a final
 * redirect response without losing cookie attributes.
 */
export function applyResponseCookies(
  fromResponse: NextResponse,
  toResponse: NextResponse
): NextResponse {
  fromResponse.cookies.getAll().forEach((cookie) => {
    toResponse.cookies.set(cookie);
  });
  return toResponse;
}
