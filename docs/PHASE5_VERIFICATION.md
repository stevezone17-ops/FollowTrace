# Phase 5 verification ledger

Phase 5 is in progress. This ledger records executed checks rather than release claims.

## Repository preparation — December 11, 2026

- Main and origin/main verified at `dd2a267d7485e8824f2e9677f287a43528ec0f45`, containing the complete Phase 4 feature tip `365762a`.
- Created `feature/phase5-production-platform` from synchronized main.
- Preserved all three existing stashes and the untracked frontend/AGENTS.md and frontend/test-results/ paths.
- Reviewed architecture/authentication/export/history documents, database migrations, CI, dependency manifests, snapshot API/storage/analytics and dashboard integration points.
- Backend baseline: 27 pytest tests passed; Ruff passed. One Starlette TestClient dependency deprecation warning remains.
- Frontend baseline: six unit tests passed; lint, TypeScript and production build passed; seven browser tests passed and two credential/opt-in tests skipped. New browser artifacts target ignored `.dev/phase5-baseline-playwright`, preserving previous results.
- Local PostgreSQL 17 migrations and all three SQL regression scripts passed in the dedicated `followtrace-phase5-db` container after the user moved Docker storage to D:. Existing RLS/cleanup behavior and new workspace creation/edit/access, duplicate handling, owner isolation, recent-password rejection, confirmation and cascading deletion were executed with synthetic data. Transactions roll back test records.

## Milestone record

Planning milestone: PHASE5_PLAN.md defines additive workspace design, trust boundaries, report/privacy controls, deployment gates and incremental acceptance criteria. Push/CI results are recorded after publication.

- `0ffd74c`: architecture and verification plan; first successful Phase 5 push. CI run 48715811839 passed all three jobs.
- Workspace schema milestone: additive migration `202612110001_workspaces.sql`, explicit workspace retention, owner-scoped RPCs and database regressions. This migration is tested locally, not applied to the live Supabase project. Native PostgreSQL download was cancelled when the user selected Docker on D:; partial download remains ignored under `.dev/tools` and is not used.
- `99cd7da`: workspace schema and SQL isolation; second successful push. CI run 48716778189 passed all three jobs.
- Workspace API milestone: authenticated list/create/detail/edit/access/delete and delete-all endpoints, forbidden client owner fields, private cache headers, explicit deletion confirmation and recent-password enforcement. Backend suite now passes 34 tests; Ruff passes. HTTP tests mock database transport; SQL tests separately exercise real policies and functions. Live Phase 5 policies remain unverified until deployment.
- `adcd3c1`: workspace APIs; third successful push. CI run 48716969357 passed all three jobs.
- Account switching milestone: selected workspace scopes history by UUID; saves use a locked owner-scoped workspace RPC, preserving selection during handle edits. A Chromium regression verified create/edit/switch and recent-account restoration; the previous history browser regression also passed. A duplicate React sibling-key defect found by that test was fixed and the test rerun passed. Backend tests: 36 passed; Ruff, frontend lint, TypeScript and production build passed. SQL workspace tests passed with the second migration. Both Phase 5 migrations still await live application.
- `2d3238b`: account switching and scoped persistence; fourth successful push. CI run 48718326332 passed all three jobs.
- Private reports milestone: CSV/JSON downloads, scoped snapshot previews, validated relationship search/category/order/timestamps, comparison and history summary reports. Backend suite: 52 passed; Ruff passed. Executed tests cover formula injection (including control/whitespace/BOM prefixes), Unicode encoding, empty and 10,000-row CSVs, metadata/headers, preview/export matching, zero-baseline growth, pagination and anonymous/foreign access rejection. Resource benchmarking, shared rate limiting and browser download verification remain outstanding.
- `ffd63bd`: private report backend; fifth successful push. CI run 48718612287 passed all three jobs.
- Reports interface milestone: account-scoped snapshot/category/filter selection and CSV/JSON downloads; generated object URLs are revoked and no server report files retained. Chromium tests downloaded and inspected both formats, checked payload selections, filename intervals and failure handling. Workspace browser regression passed again. A separate Chromium test exercised the actual production API client for blob responses, caller cancellation and timeout classification. Caller AbortSignals now cancel the underlying fetch rather than being overwritten by the timeout controller.
- `7bd9734`: report downloads and cancellable requests; sixth successful push. CI run 48719221891 passed all three jobs.

## Resumed verification — December 13, 2026

Dashboard milestone: responsive sidebar/mobile navigation, dedicated observed-data overview, follower/following category/search/sort/timestamp filters and pagination, scoped history/changes/growth views, reports and privacy controls. The fictional demo remains available in a collapsed section. Production build passed. Chromium tested the actual compiled stylesheet at 320, 768, 1024 and 1440 pixels with both theme tokens, mobile navigation, desktop sidebar collapse, relationship search/pagination and dialog cancellation; it passed with no page runtime errors or page-level horizontal overflow. The synthetic screenshot in docs/images contains no real account records.

The privacy browser test passed cancellation, missing/wrong confirmation, failed reauthentication, password clearing, and separately scoped workspace/all-data requests. This test uses an isolated synthetic auth adapter; it does not verify live password reauthentication or perform real deletion. Workspace, report and Phase 4 history browser regressions also passed on resumption. Backend suite: 53 passed; Ruff passed. Live Phase 5 migrations/RLS and real-baseline verification remain pending; no live database changes were made.

- `80934bc`: dashboard and privacy controls; seventh successful push. CI run 49082268399 passed all three jobs.
- Security milestone: shared PostgreSQL request budgets, fail-closed API enforcement, strict production settings, private response/error headers, restricted log content and compatible frontend security headers. Backend tests: 56 passed; Ruff passed. SQL tests passed rollover, bucket/owner isolation, anonymous denial and reset prevention. Twelve concurrent database connections produced exactly five allowed and seven rejected report requests. This is local disposable-database evidence; the live rate-limit migration remains unapplied.
- `f2b658f`: production security boundaries; eighth successful push. CI run 49082752496 passed all three jobs. Frontend unit suite has seven passing tests, including cross-origin sign-out rejection.
- Performance milestone: RLS-enforced relationship filtering/pagination in SQL, bounded workspace growth pages with predecessor context, and lazy chart loading. SQL tests passed known-set results, timestamp filtering, 101-snapshot growth, zero baselines and foreign/anonymous denial. Backend tests: 57 passed; Ruff passed. Styled Chromium dashboard and Phase 4 history regressions passed; the updated browser test also verified page-two growth values. Production build passed. Synthetic 1k/10k/100k report/transfer measurements are recorded with limitations in PERFORMANCE.md. Upload limits were not increased.
- `8afb576`: bounded analytics queries and chart loading; ninth successful push. CI run 49083289791 passed all three jobs.
- `aa27d0d`: patched pytest requirement; tenth successful push. CI run 49083970884 passed all three jobs. Installed pytest 9.2.0 passed 59 current local tests; a fresh installed-package audit found zero known vulnerabilities in 39 packages. npm audit found zero advisories.
- Production-server verification exposed a sign-out Origin mismatch with Next.js's internal hostname. The destination-Host fix passed an actual Next.js production-build browser test: guest redirects, security headers, foreign/missing Origin rejection and same-origin 303 sign-out redirect. This regression is now included in CI; it uses an anonymous isolated browser and does not establish live signed-in production authentication.
- `287d4eb`: destination-Host sign-out fix; eleventh successful push. CI run 49084175804 passed all three jobs.
- Report completion: combined primary relationship changes, bounded per-worker report concurrency, mixed BOM/whitespace formula guards and authoritative server download filenames. Backend suite: 61 passed; Ruff passed. Chromium report and actual request-transport regressions passed, including summary interval filenames and unsafe filename rejection. The two-user database-backed browser run passed both the Phase 4 persistence workflow and the new workspace/report/growth/isolation workflow with actual JWT verification and PostgREST/RLS. Test records were synthetic and the created workspace was deleted afterward; no live Supabase records were touched.

## Release gates still outstanding

Workspace implementation and migration tests; scoped analytics and reports; dashboard redesign; privacy workflows; distributed rate limiting; measured benchmarks; dependency audits; responsive/accessibility tests; deployed two-account RLS; production hosting/callback/email configuration and public browser verification. No production readiness or deployment is claimed.
