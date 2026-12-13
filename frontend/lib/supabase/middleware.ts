import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { authDebugLog } from "@/lib/auth-diagnostics";
import { env } from "@/lib/env";
import { authCookieOptions } from "./cookie-options";
import {
  isAuthCallbackRoute,
  isGuestOnlyRoute,
  isProtectedRoute,
  sanitizeRedirectPath,
} from "@/lib/redirect";

/**
 * Refreshes the Supabase SSR session cookie on every request and enforces
 * server-side protection for authenticated routes.
 */
export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let supabaseResponse = NextResponse.next({ request });

  // Never intercept auth callback/confirm/signout route handlers
  if (isAuthCallbackRoute(pathname)) {
    return supabaseResponse;
  }

  if (!env.isSupabaseConfigured) {
    if (isProtectedRoute(pathname)) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/sign-in";
      signInUrl.searchParams.set("next", sanitizeRedirectPath(`${pathname}${search}`));
      return NextResponse.redirect(signInUrl);
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(
    env.supabaseUrl,
    env.supabasePublishableKey,
    {
      cookieOptions: authCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute(pathname)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.searchParams.set("next", sanitizeRedirectPath(`${pathname}${search}`));
    authDebugLog("proxy_redirect_unauthenticated", {
      from: pathname,
      to: "/sign-in",
      authError: error?.name,
      authCode: error?.code,
      authStatus: error?.status,
    });
    const redirectResponse = NextResponse.redirect(signInUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  if (user && isGuestOnlyRoute(pathname)) {
    const nextParam = request.nextUrl.searchParams.get("next");
    const candidatePath = sanitizeRedirectPath(nextParam, "/dashboard");
    const targetPath = isGuestOnlyRoute(candidatePath) ? "/dashboard" : candidatePath;
    authDebugLog("proxy_redirect_authenticated", {
      from: pathname,
      to: targetPath,
    });
    const targetUrl = new URL(targetPath, request.url);
    const redirectResponse = NextResponse.redirect(targetUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return supabaseResponse;
}
