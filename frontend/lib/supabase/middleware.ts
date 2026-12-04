import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/redirect";

const PROTECTED_PREFIXES = ["/dashboard", "/settings"];

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Refreshes the Supabase SSR session cookie on every request and enforces
 * server-side protection for authenticated routes.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  if (!env.isSupabaseConfigured) {
    if (isProtectedRoute(request.nextUrl.pathname)) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/sign-in";
      signInUrl.searchParams.set(
        "next",
        sanitizeRedirectPath(
          `${request.nextUrl.pathname}${request.nextUrl.search}`
        )
      );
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

  if (!user && isProtectedRoute(request.nextUrl.pathname)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.searchParams.set(
      "next",
      sanitizeRedirectPath(
        `${request.nextUrl.pathname}${request.nextUrl.search}`
      )
    );
    return NextResponse.redirect(signInUrl);
  }

  return supabaseResponse;
}
