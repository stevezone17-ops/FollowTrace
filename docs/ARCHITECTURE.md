# FollowTrace Architecture

## System Overview

FollowTrace separates its presentation layer (`frontend/`) from its API and future data-processing layer (`backend/`):

1. **Frontend (Next.js App Router):**
   - Renders the editorial SaaS landing page, interactive demonstration dashboard (`features/demo/`), and policy/auth preview routes.
   - Communicates with the FastAPI backend via `lib/api-client.ts` with `AbortController` timeouts and graceful offline fallback (`hooks/use-backend-status.ts`).
2. **Backend (FastAPI):**
   - Modular router structure (`app/api/router.py` -> `app/api/v1/status.py`).
   - Structured JSON logging (`app/core/logging.py`) and centralized exception handling (`app/core/exceptions.py`).
   - Abstract service contracts (`app/services/interfaces.py`) defining clean boundaries for Phase 2+ authentication, profile management, export parsing, snapshot storage, diffing, analytics, and user-controlled deletion.

## Privacy-by-Design Principles

- **Read-only export ingestion:** Only user-uploaded JSON/ZIP exports from Instagram Accounts Center are processed.
- **No credential storage:** Instagram passwords and session tokens are never requested.
- **Scoped deletion:** `DataDeletionInterface` establishes the contract for full user-initiated snapshot removal.
