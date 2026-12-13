# Deployment preparation and live verification

Status: configuration prepared, not deployed or production-ready. No hosting resource, paid plan, domain, new Supabase project or public production URL has been created by this work. The Vercel/Render CLIs and service connectors are not configured in this environment. Deployment account access, migrations and public workflow verification remain external gates.

## Hosting decision

Use Vercel for the Next.js app with Root Directory `frontend`, and Render's native Python runtime for FastAPI with Root Directory `backend`. Keep the existing Supabase project. A production Docker image adds no necessary OS dependency here; Docker on D: is used for isolated database tests only. Runtime limits still need hosted load/memory testing.

The root `render.yaml` is a **free preview** template with automatic deploys off, one Uvicorn worker, a bounded graceful-shutdown timeout and `/health` liveness. It does not create a database or disk. Free Render services sleep after inactivity and are not intended for production; see [Render free-instance limits](https://render.com/docs/free). A paid production service requires separate explicit cost approval. Vercel Hobby is restricted to personal/non-commercial use; review [Vercel's plan rules](https://vercel.com/docs/plans/hobby) before commercial launch. No paid plan is selected here.

Render reads Python 3.12 from `.python-version`, allowing the latest corresponding patch rather than relying on its changing default. Both repo/service-root files carry the same version for monorepo setup. CI uses Python 3.12; the local Windows environment tested here is 3.12.3 and should not be treated as evidence of a fully patched production interpreter. Confirm the exact hosted patch at deployment. See [Render Python selection](https://render.com/docs/python-version) and [Blueprint fields](https://render.com/docs/blueprint-spec).

## 1. Apply and verify Supabase migrations

Keep the existing project and Phase 4 data. In its SQL Editor, apply unapplied files once, in this order:

1. `202612110001_workspaces.sql`
2. `202612110002_workspace_snapshots.sql`
3. `202612130001_rate_limits.sql`
4. `202612130002_analytics_queries.sql`

The first two Phase 4 migration files were previously deployed. Do not rerun creation migrations blindly or alter their contents after deployment. All Phase 5 files were exercised in a disposable PostgreSQL 17 database; that does not prove they are deployed. These migrations add workspace/query/rate-limit facilities without deleting real snapshots. Any future production migration requires review and a project-appropriate backup/rollback procedure; do not export personal data into this repository.

After deployment, use two authorized test accounts to verify workspace CRUD, foreign UUID rejection, report authorization, anonymous rejection, shared limits and RPC permissions. Test deletion only on separately named synthetic workspaces, never the real Instagram baseline. Local SQL tests and Phase 4 live evidence do not substitute for this step.

## 2. Configure the Render backend

After deployment authorization and manual account sign-in, connect this GitHub repository using the provider's normal authorization flow. Select the Phase 5 feature branch for a preview; do not merge into main. The blueprint keeps auto-deploy off. Review the service name, region, free plan and environment entries before resource creation. See [Render's FastAPI guide](https://render.com/docs/deploy-fastapi).

- Root: `backend`; build: `pip install -r requirements.txt`.
- Start: `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1 --timeout-graceful-shutdown 25 --no-access-log`.
- Environment: `APP_ENV=production`, `APP_VERSION=0.5.0`, `DEBUG=false`, `RATE_LIMITS_ENABLED=true`, `LOG_LEVEL=INFO`.
- `SUPABASE_URL`: existing project's HTTPS URL.
- `SUPABASE_PUBLISHABLE_KEY`: existing publishable/anon key, matching frontend project.
- `SUPABASE_SERVICE_ROLE_KEY`: backend-only secret for FollowTrace account deletion. Never copy into a NEXT_PUBLIC variable, Git, screenshot or chat.
- `SUPABASE_JWT_SECRET`: only if the project actually uses HS256; prefer the existing JWKS flow for asymmetric signing keys. Configure manually if needed; never publish it.
- `CORS_ORIGINS`: JSON array of exact HTTPS frontend origins, for example `["https://your-frontend.example"]`; no wildcard or development origin in the production instance.
- Preserve `EXPORT_BYTES_LIMIT` at 8 MiB unless deployment resource tests justify a change.

Production startup rejects insecure settings. `/health` checks process liveness. `/ready` checks configured Supabase Auth/PostgREST reachability using verified HTTPS and bounded cached probes; it returns 503 when unavailable and exposes no project/key/error details. Readiness does **not** establish schema deployment, RLS correctness, SMTP operation or user authentication. Uvicorn handles termination with a 25-second graceful shutdown inside Render's configured 30-second window. No request bodies or Instagram identifiers belong in logs.

## 3. Configure Vercel frontend

Import the existing repository with Root Directory `frontend`, framework Next.js, Node 22.x matching CI, and the checked-in `frontend/vercel.json`. The install command is `npm ci --legacy-peer-deps`; build is `npm run build`. Keep the normal Next.js output; do not use a static export because protected SSR/auth routes are required. See [Vercel monorepo configuration](https://vercel.com/docs/monorepos).

Set these build/runtime variables for the intended deployment environment:

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_APP_ENV | production |
| NEXT_PUBLIC_API_BASE_URL | actual HTTPS Render API origin |
| NEXT_PUBLIC_SUPABASE_URL | existing project's HTTPS URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | existing public publishable/anon key |

Public environment values are bundled; rebuild after changing them. Never put the service-role key, JWT secret, SMTP password or any personal export in Vercel public variables. SSR cookies use Secure in production and SameSite=Lax. They remain browser-readable as required by this Supabase SSR client; no HttpOnly claim is made. Local development remains HTTP-compatible with `NEXT_PUBLIC_APP_ENV=development` and `npm run dev:system-ca`.

After the frontend hostname is assigned, set Render's exact CORS allowlist to it and verify preflight and authenticated requests. Do not allow arbitrary preview origins. If a preview hostname needs access, authorize that exact controlled hostname and remove it when no longer used.

## 4. Configure Supabase Auth and email

Set Site URL to the final canonical frontend origin. Add that origin's `/auth/callback`, `/auth/confirm` and `/reset-password` redirect URLs while preserving the existing localhost development entries. Keep email confirmation enabled. Do not add unrestricted wildcard redirect hosts. PKCE links may need the original browser's verifier cookie; the existing token-hash confirmation route is retained.

Verify hosted SMTP and provider limits before public registration. Supabase's built-in email delivery is restricted and low-volume; production email needs a reviewed configuration. See [hosted auth-flow testing](https://supabase.com/docs/guides/auth/testing-auth-flows) and [production auth settings](https://supabase.com/docs/guides/deployment/going-into-prod). SMTP/provider charges require explicit approval. Enter credentials directly in the provider UI, never in chat or source files.

Confirm the project's actual backup plan/retention and deletion-restoration procedure. [Supabase backups](https://supabase.com/docs/guides/platform/backups) vary by plan; this application cannot promise immediate backup erasure. Legal/operator/contact/region/retention details require qualified review before commercial release.

## 5. Public release gate

Record actual public URLs and executed results only after deployment. Verify landing/registration, email confirmation, manual sign-in, dashboard/refresh/API Verified, ZIP/JSON processing, explicit snapshot consent, persistence, workspace switching, growth/comparison, CSV/JSON downloads, recovery, sign-out/guest protection and controlled privacy deletion. Inspect HTTPS/security/cookie headers and two-account deployed RLS. Confirm the real baseline's metadata/counts remain unchanged.

Use `scripts/dev.ps1` and `scripts/dev.ps1 -Stop` for local services; keep system CA verification enabled. No merge into main or production-readiness declaration is appropriate while the migration, hosting, mail, isolation or browser gates remain unverified.
