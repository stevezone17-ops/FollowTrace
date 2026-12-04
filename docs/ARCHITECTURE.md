# FollowTrace Architecture

## System Overview

FollowTrace separates its presentation layer (`frontend/`) from its API and data-processing layer (`backend/`):

1. **Frontend (Next.js App Router + Supabase SSR):**
   - Renders the editorial SaaS landing page, interactive demonstration dashboard (`features/demo/`), auth flows (`/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/auth/*`), and protected workspace (`/dashboard`, `/settings/profile`, `/settings/security`).
   - Communicates with the FastAPI backend via `lib/api-client.ts` and `lib/authenticated-api.ts` (with `AbortController` timeouts, automatic `401` token refresh, and graceful offline fallback).
2. **Backend (FastAPI):**
   - Modular router structure (`app/api/router.py` -> `app/api/v1/`).
   - Cryptographic JWT verification (`app/services/auth.py`) implementing `AuthServiceInterface` via Supabase JWKS (`ES256`/`RS256`) or configured `HS256`.
   - Trusted server-side account deletion (`app/services/account_deletion.py`) using `SUPABASE_SERVICE_ROLE_KEY`.

See [AUTH_ARCHITECTURE.md](AUTH_ARCHITECTURE.md) and [supabase_schema.sql](supabase_schema.sql) for detailed Phase 2 authentication flows and RLS policies.
