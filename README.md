# FollowTrace

[![FollowTrace CI](https://github.com/stevezone17-ops/FollowTrace/actions/workflows/ci.yml/badge.svg?branch=feature%2Fphase5-production-platform)](https://github.com/stevezone17-ops/FollowTrace/actions/workflows/ci.yml)

Private analytics for Instagram exports: organize account workspaces, review observed relationships, compare saved snapshots and download CSV/JSON reports. FollowTrace never requests Instagram passwords, scrapes profiles or claims real-time unfollow monitoring.

**Status:** Phases 1–4 are merged. Phase 5 implementation and verification continue on `feature/phase5-production-platform`. Live migrations, hosting/email configuration and public release verification remain pending. No production deployment or regulatory certification is claimed.

![Dashboard with explicitly synthetic data](docs/images/phase5-synthetic-dashboard.png)

The screenshot uses synthetic records and the production stylesheet, with no personal Instagram data.

## Features

- Supabase SSR registration, confirmation, sign-in, recovery, protected routes, profile/security management and recent-password account deletion.
- Independent Instagram workspaces with switching, display names, handle editing and owner-scoped history.
- Authenticated ZIP/JSON validation, numbered follower files, deduplication and deterministic relationship calculations.
- Explicit snapshot saving, persistence, comparisons, retention/reciprocity metrics and growth pages with predecessor context.
- Search, categories, timestamp bounds, ascending/descending sorting and paginated saved relationships.
- Private CSV/JSON lists, changes, snapshot summaries and growth reports with metadata and formula protection.
- Snapshot/workspace/all-analytics deletion, cascading cleanup and draft privacy/retention notices.

Missing accounts describe differences between supplied exports. Deactivation, deletion, username changes and incomplete exports can resemble an unfollow; exact event times are unknown.

## Architecture

```mermaid
flowchart LR
  UI[Next.js 16 / React 19 / TypeScript] --> Auth[Supabase Auth and SSR cookies]
  UI -->|Bearer JWT| API[FastAPI / Pydantic]
  API -->|Verified user JWT| DB[PostgREST / PostgreSQL RLS]
  DB --> History[Workspaces and immutable snapshots]
  API --> Reports[Private CSV / JSON download]
```

```mermaid
erDiagram
  AUTH_USERS ||--o{ INSTAGRAM_DATASETS : owns
  INSTAGRAM_DATASETS ||--o{ INSTAGRAM_SNAPSHOTS : contains
  INSTAGRAM_SNAPSHOTS ||--o{ INSTAGRAM_RELATIONSHIPS : records
  AUTH_USERS ||--o{ API_RATE_WINDOWS : limits
  AUTH_USERS ||--o| PROFILES : identifies
```

The monorepo contains `frontend/`, `backend/`, versioned `supabase/migrations/`, `scripts/`, `docs/` and GitHub Actions. Raw archives stay temporary; saved normalized data remains under owner RLS. No report files or public download URLs are retained.

## Local setup

Use Node 22.x (22.15+ for system CA support), Python 3.12 and PowerShell. Use a supported patched interpreter. Preserve existing private environment files; copy templates only when absent.

```powershell
cd D:\FollowTrace
if (-not (Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
cd frontend
npm ci --legacy-peer-deps
cd ../backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..
.\scripts\dev.ps1
```

Configure the existing Supabase project URL and publishable key. Keep service-role and optional HS256 secrets backend-only. Apply unapplied migrations in order after review; see [deployment steps](docs/DEPLOYMENT.md). Do not recreate Supabase or blindly rerun applied migrations.

Open [the local app](http://localhost:3000). API Verified means FastAPI accepted the session's bearer JWT. `scripts/dev.ps1 -Stop` stops script-owned processes. `npm run dev:system-ca` preserves Windows trusted certificate verification; never disable TLS validation to fix authentication.

## Verification

From `backend`, run `.\.venv\Scripts\python.exe -m pytest -q` and `.\.venv\Scripts\ruff.exe check app tests`. From `frontend`, run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` and `npm run test:e2e -- --output=../.dev/playwright-current`.

Styled browser tests require a preceding build. Actual production-server checks use `FOLLOWTRACE_APP_E2E=1` with `tests/e2e/production.spec.ts` on isolated port 3105. Credential and database tests are opt-in and reported separately. Existing Playwright artifacts are preserved; new results go under ignored `.dev/`.

CI validates frontend, backend, PostgreSQL migrations/RLS and secret history. The database browser rig exercises real FastAPI JWT verification and PostgREST/RLS using synthetic subjects in an isolated database. It never weakens production auth or uses real Instagram exports. See [executed evidence](docs/PHASE5_VERIFICATION.md) for results and skips.

## Documentation

| Topic | Guide |
| --- | --- |
| Phase 5 architecture and gates | [Implementation plan](docs/PHASE5_PLAN.md) |
| System and authentication | [Architecture](docs/ARCHITECTURE.md), [Authentication](docs/AUTH_ARCHITECTURE.md) |
| Formats, limits and algorithms | [Exports](docs/INSTAGRAM_EXPORTS.md), [History](docs/HISTORICAL_ANALYTICS.md) |
| Report API contract | [Reports](docs/REPORTS.md), FastAPI `/docs` and `/openapi.json` |
| Security and limitations | [Security](docs/SECURITY.md) |
| Measured synthetic benchmarks | [Performance](docs/PERFORMANCE.md) |
| Hosting, callbacks, SMTP and environment | [Deployment](docs/DEPLOYMENT.md) |
| Tests, commits and blockers | [Verification ledger](docs/PHASE5_VERIFICATION.md) |
| Remaining release work | [Roadmap](docs/ROADMAP.md) |
| Resume/project description | [Portfolio](docs/PORTFOLIO.md) |

The app's Privacy Policy, Terms and combined Data Processing Notice/Retention Policy/Deletion Guide are drafts requiring review before commercial release.

Upload/resource ceilings remain bounded. Full reports still need hosted load/memory verification; Python requirements are not a hashed cross-platform lock. Readiness establishes dependency reachability, not deployed RLS or email delivery. Phase 5 must not be called complete or production-ready until its live gates pass.
