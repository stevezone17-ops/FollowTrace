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

## Phase 3 export processing

The dashboard sends one authenticated request per analysis. The upload client reports transfer progress and uses the same bearer-token refresh logic as other private API calls. FastAPI authenticates before reading the bounded request stream. The export endpoint dispatches ZIP inspection, JSON parsing and normalization, and relationship calculation to a worker thread. Files and results stay in memory.

The API owns the counts and classifications. The React workspace handles selection, search, filters, sorting and pagination. Existing account data stays in Supabase. Phase 3 introduces no database tables. See [the export processing contract](INSTAGRAM_EXPORTS.md) for supported inputs and limits.
