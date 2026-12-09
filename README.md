# FollowTrace

**Privacy-first Instagram follower analytics platform.**  
Understand your Instagram connections, discover follower changes, and gain meaningful insights into your social circle — without sharing your Instagram password.

> Phase 4 adds explicit snapshot storage and historical comparisons on its feature branch. Apply the documented database migration before enabling saved history.

See [historical analytics setup](docs/HISTORICAL_ANALYTICS.md) for database configuration, storage consent, local database tests, and remaining live verification.

See the [Instagram export guide](docs/INSTAGRAM_EXPORTS.md) for upload instructions, accepted schemas, privacy boundaries, and metric definitions.

---

## 1. Overview

FollowTrace is built around **user-controlled Instagram data exports** rather than password collection or unauthorized scraping. Phase 1 established the monorepo, landing page, interactive demo dashboard, and FastAPI foundation. Phase 2 adds Supabase SSR authentication, protected routes, profile & security management, password recovery, and cryptographic FastAPI JWT verification.

---

## 2. Architecture

```text
FollowTrace/
├── frontend/                  # Next.js 16 (App Router, TypeScript, Tailwind CSS v4, Supabase SSR)
│   ├── app/                   # Public, auth (/sign-in, /sign-up, /forgot-password, /reset-password, /auth/*),
│   │                          # and protected routes (/dashboard, /settings/profile, /settings/security)
│   ├── components/            # Shared UI primitives, brand logo, theme toggle, navbars, sign-out button
│   ├── features/              # Landing sections, auth forms, settings panels, demo dashboard
│   ├── hooks/                 # Custom React hooks (useBackendStatus)
│   ├── lib/                   # Env validation, API clients, Supabase SSR clients, redirect/auth helpers
│   ├── tests/                 # Node native TypeScript unit tests
│   └── types/                 # Shared TypeScript interfaces
├── backend/                   # FastAPI (Python 3.12, Pydantic v2, PyJWT + JWKS)
│   ├── app/
│   │   ├── api/               # Versioned API routers (/health, /api/v1/status, /api/v1/auth/me, /api/v1/users/me)
│   │   ├── core/              # Settings, structured JSON logging, exception handlers
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   └── services/          # SupabaseAuthService (JWKS/HS256) & SupabaseAccountDeletionService
│   └── tests/                 # Pytest API & JWT verification test suite
├── docs/                      # Architecture, Auth Architecture, & Supabase RLS SQL schema
├── scripts/                   # Local PowerShell development scripts
└── .github/workflows/         # GitHub Actions CI (frontend + backend)
```

---

## 3. Supabase Project Configuration

1. Create a Supabase project and run [docs/supabase_schema.sql](docs/supabase_schema.sql) in the **Supabase SQL Editor** to create `public.profiles` with Row-Level Security (`auth.uid() = id`) and the auto-provisioning trigger.
2. In **Authentication → Providers → Email**:
   - Enable Email provider.
   - Keep **Confirm email** enabled (required for FollowTrace registration).
3. In **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (or your production domain)
   - **Redirect URLs:**
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/confirm`
     - `http://localhost:3000/reset-password`

---

## 4. Environment Variables

### Frontend (`frontend/.env.local`)
Use the frontend values from the root `.env.example`:
- `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`
- `NEXT_PUBLIC_APP_ENV=development`
- `NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>`

### Backend (`backend/.env`)
Copy `backend/.env.example`:
- `APP_NAME`, `APP_ENV`, `APP_VERSION`, `CORS_ORIGINS`, `LOG_LEVEL`
- `SUPABASE_URL=https://<your-project-ref>.supabase.co`
- `SUPABASE_JWT_SECRET=` *(optional; required only if validating HS256 tokens instead of JWKS ES256/RS256)*
- `SUPABASE_SERVICE_ROLE_KEY=` *(server-only; required for `POST /api/v1/users/me/delete`, never expose to frontend)*

---

## 5. Local Setup (Windows PowerShell)

### Frontend

```powershell
cd d:\FollowTrace\frontend
Get-Content ..\.env.example | Where-Object { $_ -like 'NEXT_PUBLIC_*' } | Set-Content .env.local
npm install --legacy-peer-deps
npm run dev
```

If password sign-in succeeds and the browser returns from `/dashboard` to
`/sign-in`, check the Next.js server log for `AuthRetryableFetchError`. A Node
HTTPS probe to the configured Supabase host can reveal
`UNABLE_TO_VERIFY_LEAF_SIGNATURE` when the certificate chain requires a CA
already trusted by Windows. Stop the frontend and run `npm run dev:system-ca`
from `frontend` with Node.js 22.15 or newer on the 22.x LTS line, or a newer
supported LTS line. Node then uses the system trust store in addition to its
bundled CAs and continues to verify HTTPS connections.

### Backend

The dashboard verifies the Supabase session on each request and displays
`API Verified` after FastAPI accepts the bearer token on `/api/v1/users/me`.
Phase 2 verification coverage and remaining live checks are recorded in
[the authentication architecture](docs/AUTH_ARCHITECTURE.md#phase-2-verification).

```powershell
cd d:\FollowTrace\backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

### Combined Startup Script

```powershell
.\scripts\dev.ps1
```

---

## 6. API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service liveness probe |
| `GET` | `/api/v1/status` | Public | API version, environment, and phase flags |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Verified JWT identity claims |
| `GET` | `/api/v1/users/me` | Bearer JWT | Authenticated user account summary |
| `POST` | `/api/v1/exports/process` | Bearer JWT | Validate a relationship export and return its single-export analytics |
| `POST` | `/api/v1/users/me/delete` | Bearer JWT | Server-side account deletion via Admin API |

---

## 7. Security Controls

- **Cookie-based SSR Sessions:** Managed via `@supabase/ssr`; tokens are never stored in `localStorage`.
- **Server-Side Route Guards:** Middleware + Server Component `requireAuthenticatedUser()` enforce authentication before rendering `/dashboard` and `/settings/*`.
- **Cryptographic JWT Verification:** FastAPI validates signature (JWKS `ES256`/`RS256` or configured `HS256`), `iss`, `aud`, `exp`, and UUID `sub`.
- **Open-Redirect & Enumeration Prevention:** `sanitizeRedirectPath()` restricts redirects to safe relative paths; `/forgot-password` returns uniform responses.
- **Reauthentication:** Password change and account deletion require reauthentication with current password.

---

## 8. Testing Procedure

Automated unit tests mock external Supabase JWKS/Admin HTTP calls; live end-to-end verification requires real Supabase project credentials in `.env.local` and `backend/.env`.

### Frontend Tests & Checks
```powershell
cd d:\FollowTrace\frontend
npm test
npx tsc --noEmit
npm run lint
npm run build
```

### Backend Tests & Checks
```powershell
cd d:\FollowTrace\backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\pytest.exe -v
```
