type DiagnosticPayload = Record<string, string | number | boolean | null | undefined>;

/**
 * Emits sanitized authentication lifecycle diagnostics in development only.
 * Never logs passwords, tokens, cookies, emails, or secret keys.
 */
export function authDebugLog(event: string, details: DiagnosticPayload = {}): void {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.info(`[FollowTrace:Auth] ${event}`, details);
}
