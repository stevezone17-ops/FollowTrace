const PROTECTED_PREFIXES = ["/dashboard", "/settings"];
const AUTH_CALLBACK_PREFIXES = ["/auth/callback", "/auth/confirm", "/auth/signout"];
const GUEST_ONLY_ROUTES = ["/sign-in", "/sign-up"];

/**
 * Prevents open-redirect vulnerabilities by allowing only safe relative paths.
 */
export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://") ||
    trimmed.includes("\n") ||
    trimmed.includes("\r")
  ) {
    return fallback;
  }
  return trimmed;
}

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
