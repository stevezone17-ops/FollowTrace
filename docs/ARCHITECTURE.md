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

## Phase 5 platform extension

The dataset UUID remains the Instagram workspace identity. Additive display/access fields and authenticated management RPCs preserve Phase 4 snapshots. Composite ownership foreign keys, RLS and auth.uid()-derived writes prevent client-provided owners. Explicit workspaces survive last-snapshot deletion; legacy empty labels retain cleanup behavior. Bulk/workspace deletion requires typed confirmation and signed recent password authentication in both API and database.

The authenticated shell switches independent account views and discards view state on switching. Overview uses latest snapshot metadata, relationship previews are filtered/paged inside PostgreSQL, and growth windows retain the preceding snapshot outside the current page. Charts load lazily. Comparisons remain deterministic set differences; percentages with no baseline are unavailable rather than invented.

Report APIs validate workspace/snapshot membership, apply the same filter semantics, and return bounded in-memory CSV/JSON attachments with provenance and no-store headers. Shared PostgreSQL request counters coordinate API instances, while per-worker guards bound upload/report concurrency. No raw archive or report file is retained. Deployment templates preserve the native SSR/FastAPI separation and existing Supabase project; they do not establish a public deployment.

See PHASE5_PLAN.md, REPORTS.md, SECURITY.md, PERFORMANCE.md and DEPLOYMENT.md for contracts, measured evidence and release gates. The local two-user browser rig uses a separate PostgREST/database and synthetic JWT issuer; production authentication is never replaced by this fixture.
