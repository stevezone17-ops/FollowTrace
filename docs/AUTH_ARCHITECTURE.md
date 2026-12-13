# FollowTrace — Phase 2 Authentication Architecture

## 1. Overview

Phase 2 introduces production-grade user authentication and account management built on **Supabase Auth**, **Next.js App Router (`@supabase/ssr`)**, and **FastAPI JWT verification**.

### Core Security Principles
- **No Instagram credentials:** FollowTrace authentication is strictly for FollowTrace user accounts; Instagram passwords are never collected.
- **Cookie-based SSR sessions:** Session tokens are managed via `@supabase/ssr` cookies rather than `localStorage`.
- **Server-side route enforcement:** Protected routes (`/dashboard`, `/settings/profile`, `/settings/security`) verify user identity on the server via `supabase.auth.getUser()` before rendering.
- **Zero-trust backend verification:** FastAPI verifies every Bearer JWT cryptographically (signature, `iss`, `aud`, `exp`, algorithm, `sub`) using Supabase JWKS (`PyJWT` + `PyJWKClient`) before authorizing API access.
- **Server-only privileged keys:** `SUPABASE_SERVICE_ROLE_KEY` is never exposed to the browser and is used exclusively on the backend for trusted operations such as verified account deletion.
- **Open-redirect & enumeration protection:** Redirect targets are sanitized to safe relative paths, and password recovery responses do not disclose whether an email is registered.
- **Hydration note (`fdprocessedid`):** Clean-browser Playwright verification confirmed zero application-generated React hydration mismatches on `components/ui/input.tsx` and all auth forms; `fdprocessedid` attributes observed in user browsers originate from browser autofill or form-filler extensions injecting attributes before React hydration.

---

## 2. Authentication Flows

### 2.1 Registration (`/sign-up`)
1. User submits email, password, and password confirmation.
2. Client validates password strength and confirmation match.
3. Frontend calls `supabase.auth.signUp({ email, password, options: { emailRedirectTo: "<origin>/auth/callback?next=/dashboard" } })`.
4. Supabase sends a verification email. User must confirm their email before signing in.

### 2.2 Sign-In (`/sign-in`)
1. User submits email and password.
2. Frontend calls `supabase.auth.signInWithPassword({ email, password })`.
3. On success, user is redirected to a sanitized `next` path (defaulting to `/dashboard`).
4. Unverified email errors are surfaced clearly with guidance.

### 2.3 Auth Callback & Session Lifecycle (`/auth/callback`, `/auth/confirm`)
- **Route Handler Cookie Binding (`createSupabaseRouteHandlerClient`):** Auth route handlers bind `Set-Cookie` headers directly onto the outgoing `NextResponse.redirect()` so session cookies are always propagated on `307`/`303` redirects.
- **PKCE Code Exchange & Fallback (`/auth/callback`):** Exchanges `code` via `supabase.auth.exchangeCodeForSession(code)` (and also supports `token_hash` + `type` OTP verification if provided). Handles already-consumed codes by checking `getUser()` and surfaces clear guidance when PKCE `code_verifier` cookies are missing (e.g., cross-browser email confirmation).
- **OTP / Token Hash Verification (`/auth/confirm`):** Verifies `token_hash` and `type` (`signup`, `recovery`, `email_change`, `email`) via `supabase.auth.verifyOtp(...)`.
- **Next.js 16 Proxy (`frontend/proxy.ts`):** Refreshes expiring sessions via `supabase.auth.getUser()` without intercepting `/auth/*` callback handlers, redirects unauthenticated requests on `/dashboard` and `/settings/*` to `/sign-in?next=<encoded_path>`, and wraps protected Server Components in `<Suspense>` for `cacheComponents` compatibility.
- **Sign-Out:** Submits to `/auth/signout` (`supabase.auth.signOut()`) and clears session cookies on the redirect response.

### 2.4 Password Recovery (`/forgot-password` → `/reset-password`)
1. User enters email on `/forgot-password`.
2. Frontend calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: "<origin>/auth/callback?next=/reset-password" })`.
3. UI always displays a generic confirmation message to prevent account enumeration.
4. Clicking the email link establishes a recovery session and lands on `/reset-password`, where `supabase.auth.updateUser({ password })` updates the password. Expired/invalid links show clear recovery guidance.

---

## 3. Protected Dashboard & Settings

- `/dashboard`: Server-protected workspace displaying user identity, account controls, Phase 2 readiness status, and clearly labeled **Demo Analytics** (reusing Phase 1 components while distinguishing demo data from future live Instagram exports).
- `/settings/profile`: Manages `display_name` in `public.profiles` (enforced by Supabase RLS `auth.uid() = id`) and displays read-only account metadata (`email`, `user_id`, `created_at`).
- `/settings/security`: Password change (with current-password reauthentication), active session sign-out, and account deletion request (with password reauthentication + server-side deletion).

---

## 4. Backend JWT Verification & API Endpoints

### Verification Pipeline (`backend/app/services/auth.py`)
1. Extract `Authorization: Bearer <token>` header.
2. Fetch/cache signing keys from `{SUPABASE_URL}/auth/v1/.well-known/jwks.json` via `PyJWKClient` (supporting `ES256` / `RS256`, with optional `HS256` fallback when `SUPABASE_JWT_SECRET` is explicitly configured).
3. Verify:
   - Cryptographic signature
   - `exp` (expiration) and `nbf`
   - `iss` == `{SUPABASE_URL}/auth/v1`
   - `aud` == `authenticated`
   - `sub` present and valid UUID
4. Reject malformed, expired, forged, or missing tokens with HTTP `401 Unauthorized`.

### Phase 2 Endpoints
- `GET /api/v1/auth/me` — Returns verified JWT identity claims (`user_id`, `email`, `role`, `aal`).
- `GET /api/v1/users/me` — Returns authenticated user account summary (derived strictly from verified JWT `sub`, never client-supplied user IDs).
- `POST /api/v1/users/me/delete` — Verifies JWT + performs trusted server-side user deletion via Supabase Admin API (`SUPABASE_SERVICE_ROLE_KEY`).

---

## 5. Database Schema (Supabase Postgres + RLS)

See `docs/supabase_schema.sql` for the `public.profiles` table, auto-creation trigger on `auth.users`, and Row-Level Security policies (`auth.uid() = id`).

## Phase 2 verification

On the Windows development host, browser sign-in established a session, but
Node rejected the Supabase certificate chain during server-side verification.
The documented system-CA startup command allows Node to verify that chain.
The server client awaits Next.js `io()` before Supabase checks session expiry,
which keeps its clock read inside request-time rendering.

Browser checks cover dashboard reload, profile navigation, FastAPI verification,
sign-out, guest redirects, invalid login, expired callbacks, and recovery requests.
Mailbox delivery, successful confirmation and recovery, and isolation between
two live accounts require separately controlled test accounts. Policy inspection
alone does not establish which policies are deployed.

Account deletion requires a verified JWT with a password authentication method
in its signed `amr` claim within the preceding five minutes. The backend derives
the deletion target from the verified subject. Regression tests mock the admin
operation. Live deletion requires explicit approval for a disposable account.

## Phase 5 follow-up

All four SSR clients share Secure production and SameSite=Lax cookie options. Cookies remain browser-readable for Supabase SSR and are not represented as HttpOnly. The existing request-time io() boundary, callback response-cookie binding, Windows system-CA startup and backend certificate checks are preserved.

Cookie-authenticated sign-out checks the browser's Origin against the destination Host/scheme and rejects cross-site requests before modifying the session. An actual local production-build browser regression verified guest redirects, headers, rejected foreign/missing Origin and a same-origin 303 sign-out redirect. This anonymous test does not prove public production sign-in or cookie attributes.

Workspace and all-analytics deletion repeat current-password sign-in, then require signed password AMR within five minutes in FastAPI and PostgreSQL. API budgets coordinate multiple workers through the database; direct provider traffic still needs provider quota review. The synthetic database browser workflow exercised real JWT verification, PostgREST and two-owner isolation without changing production auth. Phase 4 live confirmation/recovery evidence is in HISTORICAL_ANALYTICS.md; new deployed Phase 5 RLS, public auth/email flows and real-baseline rechecking remain pending.
