import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";

const PROTECTED_PREFIXES = ["/dashboard", "/settings"];
const AUTH_CALLBACK_PREFIXES = ["/auth/callback", "/auth/confirm", "/auth/signout"];
const GUEST_ONLY_ROUTES = ["/sign-in", "/sign-up"];

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isAuthCallbackRoute(pathname: string): boolean {
  return AUTH_CALLBACK_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isGuestOnlyRoute(pathname: string): boolean {
  return GUEST_ONLY_ROUTES.includes(pathname);
}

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
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute(pathname)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.searchParams.set("next", sanitizeRedirectPath(`${pathname}${search}`));
    const redirectResponse = NextResponse.redirect(signInUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  if (user && isGuestOnlyRoute(pathname)) {
    const nextParam = request.nextUrl.searchParams.get("next");
    const targetPath = sanitizeRedirectPath(nextParam, "/dashboard");
    const targetUrl = new URL(targetPath, request.url);
    const redirectResponse = NextResponse.redirect(targetUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return supabaseResponse;
}
