# Phase 5 production platform plan

Status: implementation in progress; not a production release. Base: Phase 4 merge `dd2a267`. Development branch: `feature/phase5-production-platform`. No merge is authorized. Public deployment requires a separate deployment decision and verified hosting configuration; no paid resources are authorized.

## Existing architecture and evidence

Next.js 16 and React 19 use Supabase SSR cookies and request-time server guards. FastAPI verifies signed JWTs and forwards the user's token plus a publishable key to PostgREST. PostgreSQL RLS independently scopes data to `auth.uid()`. Privileged account deletion is isolated on the backend and requires recent password authentication. System CA trust remains enabled on Windows without weakening TLS verification.

Phase 4 is merged into main. Its live evidence is in HISTORICAL_ANALYTICS.md: synthetic persistence, comparisons, duplicate prevention, two-account isolation, anonymous rejection and cleanup; the real baseline was preserved. Manual password recovery was followed by observed authenticated dashboard access. This evidence is historical, not proof that future Phase 5 policies are deployed.

The existing dataset → snapshot → relationship model already supports multiple handles per owner. Snapshot saves are atomic, snapshots immutable, and deletions cascade. Current limitations include handle-based save selection, cleanup removing the last empty identity, whole-snapshot comparisons in Python, expensive growth record scans, and a 100-snapshot chart ceiling. The dashboard mixes upload, history and an explicitly fictional demonstration. Dependencies use an npm lockfile and ranged Python requirements; CI runs frontend, backend and PostgreSQL checks.

## Architecture decisions

1. Extend `instagram_datasets` in place with display name, creation/access timestamps and an explicit-workspace marker. Keep existing UUIDs and foreign keys. Existing snapshots remain accessible with no record rewrite. Explicit workspaces survive last-snapshot deletion; implicit legacy labels retain cleanup behavior. Handle edits preserve workspace identity; immutable snapshots retain their recorded metadata where needed. Workspace collisions must fail without merging datasets.
2. All workspace mutations use validated authenticated RPCs with a fixed empty search path, ownership derived from `auth.uid()`, explicit grants and transactional cascades. API ownership comes from verified JWT claims. No client owner parameter is accepted. Destructive workspace/all-data operations require recent password authentication and explicit scoped confirmation. Preserve the existing account-deletion requirements.
3. Use dataset UUIDs for account selection and all new scoped API operations. Preserve old endpoints during migration. Snapshot comparisons must verify the same dataset before loading records. Query filtering and pagination happen server-side; no shared cache may contain private data.
4. Introduce a responsive authenticated shell with workspace switcher and focused views: overview, accounts, upload, relationships, changes, history, growth, reports and privacy/settings. Reuse components and theme tokens. Separate the fictional demo from authenticated analytics. Store recent workspace preference only as an owner-scoped non-secret preference; clear stale selections and dependent results on switching. Preserve request boundaries and avoid render-time clocks.
5. Reuse deterministic set analytics. Add validated category, direction, date/timestamp, search and sort controls with stable pagination. Possible unfollowers means absence between exports, with no exact event-time claim. Replace unbounded growth work with bounded pages/aggregation and documented predecessor semantics. Benchmark synthetic 1k/10k/100k records before changing limits; retain 8 MiB upload protections until resource evidence supports a change.
6. Generate CSV/JSON reports through authenticated API requests, scoped to a verified workspace and snapshots. Apply identical validated filters to preview and downloads. Include interval, generation time, parser version, warnings and record counts. Escape CSV formula prefixes (including whitespace/control prefixes), use UTF-8 and safe Content-Disposition filenames, and set no-store/nosniff. Bound resource use, avoid public report URLs and persistent report files.
7. Keep raw archives temporary. Privacy controls list, export and delete only owned data. Document actual retention and backup limitations without promising unverified erasure/compliance. Legal documents require review before commercial release.
8. Production security includes strict configuration, headers, request validation, private error responses and shared rate limiting suitable for multiple API workers. An in-memory limiter alone is insufficient for deployment. Prefer atomic database-backed counters or an explicitly configured shared service; do not introduce paid infrastructure. Never log handles, usernames, report contents or tokens.
9. Prepare Vercel frontend and Render backend configuration, health/readiness checks, environment documentation, origin allowlists and Supabase callback instructions. Evaluate current vendor constraints before choosing runtime/plan settings. Preserve `scripts/dev.ps1`, its stop behavior and `dev:system-ca`. No new Supabase project and no claim of deployment until public workflows are tested.

```mermaid
flowchart LR
  Browser[Authenticated Next.js workspace] -->|Bearer JWT| API[FastAPI validation and authorization]
  API -->|User JWT and publishable key| DB[Supabase PostgREST and RLS]
  DB --> Workspaces[instagram_datasets]
  Workspaces --> Snapshots[instagram_snapshots]
  Snapshots --> Relationships[instagram_relationships]
  API --> Download[Private CSV or JSON response]
```

## Milestones and acceptance gates

| Milestone | Deliverables | Verification before push |
| --- | --- | --- |
| A | Repository review, architecture, preserved local artifacts, baseline | Existing tests/build; identify skips accurately |
| B | Additive workspace migration and authenticated management API | SQL migration, two-subject RLS, collisions, cascades, anonymous/foreign denial, API tests |
| C | Account switching and responsive application shell | Desktop/tablet/mobile browser flows, guest guards, loading/error/empty states, theme/keyboard checks |
| D | Scoped analytics, filtering, scalable growth | Known sets, zero baselines, cross-account rejection, pagination, measured resource benchmarks |
| E | Private CSV/JSON reports and Reports UI | Formula injection, Unicode, filters/counts, empty/large downloads, authorization, browser downloads |
| F | Privacy/deletion controls and notices | Recent-auth rejection, confirmation, synthetic-only deletion/cascade, preserved real baseline |
| G | Security/performance review and deployment configuration | Audits, header/CORS/rate-limit tests, production build, current platform documentation |
| H | Integrated release verification and documentation | All regressions, local SQL and database browser tests, deployed two-account RLS, manual mailbox flows, CI and branch sync |

Each meaningful milestone is reviewed, committed and pushed independently. Monitor CI to completion and fix failures before the next milestone. Never fabricate commits to reach a quota. Create a draft PR only after implementation and verification are complete; do not merge without approval.

## Test and data safety strategy

Retain existing 27 backend, six frontend unit and seven regular browser tests. Two browser tests require credentials/opt-in configuration; report skips. Run PostgreSQL bootstrap and all migrations against a disposable local database. Use separate synthetic accounts/exports for database-backed browser and destructive tests. Live tests require manual credential/mailbox entry, and never touch the real Instagram baseline. Preserve existing stashes, frontend/AGENTS.md and existing Playwright results; new runs use a distinct ignored output directory. Keep secret values and real records out of logs, fixtures, screenshots and Git.

Record actual command outcomes, commit hashes, push count, CI URLs, resource measurements and external blockers in PHASE5_VERIFICATION.md. A failed or skipped check remains explicitly unverified. Release readiness requires deployed RLS, production environment/callback/email configuration and public browser verification; local tests alone do not establish production readiness.
