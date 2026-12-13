# FollowTrace portfolio description

FollowTrace is a privacy-first full-stack analytics application for user-provided Instagram exports. It combines Next.js/React, FastAPI REST services and Supabase PostgreSQL/Auth. Users organize independent account workspaces, validate ZIP/JSON exports, save consent-based historical snapshots, compare observed relationships and download private CSV/JSON reports.

The work demonstrates JWT verification, Supabase SSR request boundaries, PostgreSQL RLS and transactional RPCs, deterministic set analytics, bounded pagination, responsive controls, CSV injection protection, shared request budgets, synthetic integration testing and GitHub Actions. Local benchmarks and execution evidence are documented rather than presented as production usage statistics.

Resume example:

> Built FollowTrace, a full-stack Instagram export analytics platform using Next.js, TypeScript, FastAPI and Supabase. Implemented multi-account workspaces, historical comparisons, private report downloads and owner-isolated PostgreSQL storage; verified functionality with API, browser and database tests and automated CI.

Vercel/Render configuration is prepared, but public deployment and commercial release verification remain pending. Do not describe it as a live production SaaS, claim commercial traction, or invent user/performance statistics. The README screenshot uses a synthetic component fixture and the compiled production stylesheet, not real account records.
