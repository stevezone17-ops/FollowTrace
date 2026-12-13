# FollowTrace roadmap

Phases 1–4 are merged into main. Phase 5 is under development on feature/phase5-production-platform and must not be merged until separately approved.

## Phase 5 implementation

- Independent Instagram workspaces with display names, handle editing, recent selection, ownership and destructive-operation controls.
- Responsive authenticated shell, observed overview, follower/following filters, saved history, changes, bounded growth and private reports.
- Snapshot/workspace/all-analytics controls and draft processing/retention/deletion notices.
- SQL pagination, lazy charts, measured synthetic benchmarks and unchanged secure upload ceilings.
- Shared API budgets, production settings, TLS preservation, response headers, CSRF controls and dependency/secret checks.
- Vercel/Render preview configuration, readiness, deployment instructions and expanded regression CI.

## Required before Phase 5 completion

1. Apply the outstanding Phase 5 migrations to the existing Supabase project and verify deployed RPCs/RLS with two authorized users.
2. Recheck the real baseline without modifying it. Exercise new live features only with synthetic workspaces and records.
3. Verify live password reauthentication/deletion, confirmation and recovery with controlled accounts and manual credential/mailbox entry.
4. Complete hosting access and deployment authorization, choose appropriate plans/regions, configure exact origins/callbacks and SMTP, then verify public workflows and HTTPS/cookie headers.
5. Execute hosted resource/load tests and appropriate accessibility/legal review. Resolve critical findings; a free preview is not a production release.
6. Confirm final CI/synchronization and create a PR only after the implementation and required verification gates are complete. Do not merge without approval.

Read PHASE5_VERIFICATION.md for executed evidence, skips and commit/push history. None of these outstanding gates is claimed as passed.
