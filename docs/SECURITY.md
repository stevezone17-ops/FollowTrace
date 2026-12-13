# Security architecture and release checks

FollowTrace verifies Supabase JWT signatures, issuer, audience, expiry and UUID subject on the API; server-rendered protected pages independently call Supabase getUser. The publishable key is not an authorization credential: every database call also carries the current user's token. RLS and owner-scoped RPCs derive ownership from auth.uid(). Direct immutable snapshot mutations and direct rate-counter access are denied. The service-role key stays backend-only for existing account deletion.

## Production request budgets

Apply migration 202612130001_rate_limits.sql and set RATE_LIMITS_ENABLED=true. Production startup requires this setting, DEBUG=false, HTTPS Supabase configuration and an explicit HTTPS CORS allowlist. Development defaults preserve offline/local test behavior; production cannot disable the limiter through settings validation.

Atomic PostgreSQL counters enforce per-owner fixed one-minute budgets across API workers/instances: six export/save requests, five report requests, thirty history requests, sixty workspace requests and five destructive requests. Rejections return 429 and Retry-After. Database/limiter failure fails closed. Fixed windows can allow a burst spanning a minute boundary; this is not an edge-level volumetric DDoS defense. Authentication/email flows are handled by Supabase and require review of the deployed provider limits. Upload processing retains its separate two-slot per-worker concurrency guard and 8 MiB ceiling.

Only five bounded operational counter rows per user are retained and reused; counters contain UUID, bucket, minute and attempts, never Instagram handles or records. Account deletion cascades through these rows. Clients cannot read or reset the counters. SQL regressions exercise bucket/owner isolation, rollover, anonymous denial and denied resets. A separate disposable-database test starts twelve concurrent connections and verifies exactly five report requests succeed.

## Browser/API boundaries

Private responses and errors use no-store. APIs require bearer headers, rather than ambient browser cookies, for state changes; a foreign website cannot attach the bearer token through an ordinary HTML form. CORS restricts permitted origins and exposes only download/Retry-After headers. Cookie-authenticated Next.js sign-out rejects missing/foreign Origin and cross-site Fetch Metadata before touching the session. Reauthentication and typed confirmation gate workspace/all-data deletion, with a second signed-AMR check in PostgreSQL. FollowTrace account deletion retains its five-minute password requirement.

Response headers prevent MIME sniffing and framing, suppress referrers and unnecessary device permissions, and enable HSTS in production. The frontend CSP restricts base, objects, framing and form destinations. It deliberately does not claim strict nonce-based script protection: Next.js streaming/cache compatibility must be verified separately before such a policy is introduced. React output escaping and validated Instagram links remain the primary UI injection controls. CSV text cells receive formula-injection protection.

Unexpected API logs retain exception type only, not exception text that may contain private query parameters. HTTP/access logging remains suppressed for sensitive URLs. No tokens, passwords, export records or generated reports should appear in logs, fixtures or public screenshots. Use only synthetic data for destructive verification. Existing Windows/Node system-CA and Python SSLContext verification remain enabled; TLS verification is never disabled.

## Outstanding deployment verification

Local tests do not prove deployed policies, CORS, mail delivery or infrastructure settings. Before release: apply all versioned migrations; execute live two-account workspace/report/RLS tests; verify sign-in, refresh, confirmation/recovery and recent-password deletion with controlled accounts; audit dependencies; inspect production response headers and provider request limits; verify public HTTPS workflows. Never use the real Instagram baseline for destructive tests. No independent compliance certification is claimed.
