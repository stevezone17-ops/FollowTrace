# FollowTrace

**Privacy-first Instagram follower analytics platform.**  
Understand your Instagram connections, discover follower changes, and gain meaningful insights into your social circle — without sharing your Instagram password.

> **Current Stage:** Phase 1 — Project Initialization, Architecture, Editorial Landing Page, Interactive Demo Dashboard & FastAPI Foundation.

---

## 1. Overview

FollowTrace is built around **user-controlled Instagram data exports** rather than password collection or unauthorized scraping. Because Instagram's official APIs do not provide real-time unfollower feeds, FollowTrace compares point-in-time exports requested by the user through Instagram Accounts Center.

---

## 2. Architecture

```text
FollowTrace/
├── frontend/                  # Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
│   ├── app/                   # Routes (/, /sign-in, /get-started, /privacy, /terms)
│   ├── components/            # Shared UI primitives, brand logo, theme toggle, layout
│   ├── features/              # Landing sections & interactive demo dashboard
│   ├── hooks/                 # Custom React hooks (useBackendStatus)
│   ├── lib/                   # Environment config, API client, utilities
│   ├── public/                # Static assets
│   └── types/                 # Shared TypeScript interfaces
├── backend/                   # FastAPI (Python 3.12, Pydantic v2, SQLAlchemy-ready)
│   ├── app/
│   │   ├── api/               # Versioned API routers (/health, /api/v1/status)
│   │   ├── core/              # Settings, structured JSON logging, exception handlers
│   │   ├── models/            # Future SQLAlchemy ORM models (Phase 2+)
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # Abstract service interfaces for Phase 2+
│   │   └── utils/             # Shared backend utilities
│   └── tests/                 # Pytest API test suite
├── docs/                      # Architecture & design documentation
├── scripts/                   # Local PowerShell development scripts
├── .github/workflows/         # GitHub Actions CI (frontend + backend)
├── .env.example               # Root environment variable template
└── README.md
```

---

## 3. Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Framer Motion, Lucide React, Recharts, `next-themes`, self-hosted `geist` fonts.
- **Backend:** Python 3.12, FastAPI, Pydantic / `pydantic-settings`, Uvicorn, SQLAlchemy & Alembic (prepared for Phase 2+), Pytest, Ruff.

---

## 4. Installation Requirements

- **Node.js:** `v20+` (verified on `v22.23.2`) and `npm`
- **Python:** `3.11+` (verified on `3.12.3`)
- **Git:** `2.40+`

---

## 5. Local Setup (Windows PowerShell)

### Frontend Setup

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install --legacy-peer-deps
npm run dev
```

Frontend runs at `http://localhost:3000`.

### Backend Setup

```powershell
cd backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend runs at `http://localhost:8000` (OpenAPI docs at `http://localhost:8000/docs`).

### Combined Startup Script

```powershell
.\scripts\dev.ps1
```

---

## 6. Environment Variables

See `.env.example`, `frontend/.env.example`, and `backend/.env.example`:

- `NEXT_PUBLIC_API_BASE_URL` — Backend API base URL (default: `http://localhost:8000`)
- `NEXT_PUBLIC_APP_ENV` — `development` | `production` | `test`
- `APP_NAME`, `APP_ENV`, `APP_VERSION`, `CORS_ORIGINS`, `LOG_LEVEL` — FastAPI settings

---

## 7. API Documentation (Phase 1)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service liveness probe (`{"status": "ok"}`) |
| `GET` | `/api/v1/status` | API version, environment, and phase capability flags |
| `GET` | `/docs` | Interactive Swagger UI |
| `GET` | `/openapi.json` | OpenAPI 3.1 schema |

---

## 8. Testing & Quality Checks

### Frontend

```powershell
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

### Backend

```powershell
cd backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\pytest.exe -v
```

---

## 9. Privacy Architecture & Instagram API Limitations

- **Zero Password Policy:** FollowTrace never requests Instagram passwords, session cookies, or direct logins.
- **No Scraping or Automation:** No headless browsers, private API scraping, or automated follow/unfollow actions.
- **Why Two Exports Are Required for Unfollowers:** Instagram's official APIs do not expose real-time unfollower events. A single export identifies *accounts not following back* (following vs. followers); comparing two exports from different dates identifies *possible unfollowers* (accounts present earlier and absent later).

---

## 10. Future Roadmap

- **Phase 2:** Supabase Authentication & user account management
- **Phase 3:** Instagram ZIP/JSON export parsing & validation
- **Phase 4:** PostgreSQL snapshot storage & historical diff engine
- **Phase 5:** Multi-account workspaces, CSV/JSON report exports, Vercel & Render deployment

---

## 11. Git Workflow

- Primary integration branch: `main`
- Active Phase 1 branch: `feature/phase1-foundation`
- All changes are validated via `.github/workflows/ci.yml` on push and pull request.
