# Synthetic performance verification

Measured December 13, 2026 on the Windows development host with PostgreSQL 17 in Docker storage on D:. These are local synthetic measurements, not production latency/SLO claims. Run from backend: `.\.venv\Scripts\python.exe -m tests.benchmark_analytics`. It targets only the dedicated bootstrap container `followtrace-phase5-db`, wraps synthetic inserts in a rollback, and never contacts live Supabase.

| Normalized records | Python filter + CSV seconds | Additional traced peak MiB | CSV bytes | 25-row SQL page bytes | Full-record SQL JSON bytes |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 0.0251 | 0.60 | 60,461 | 4,028 | 97,000 |
| 10,000 | 0.2596 | 4.53 | 600,462 | 4,029 | 970,000 |
| 100,000 | 4.1257 | 44.18 | 6,000,463 | 4,030 | 9,700,000 |

Python timing includes tracemalloc overhead and excludes construction of the initial input list; traced memory excludes that input. The SQL sizes compare serialized JSON representations, not compressed HTTP traffic. Database setup + both size queries + rollback took 0.2121, 0.4439 and 2.3232 seconds respectively; these are not isolated query latency measurements. Counts/encoding were checked separately by regression tests.

## Implemented bounds

Relationship previews use an owner-scoped, RLS-enforced SQL aggregate/filter/page function. The API no longer retrieves an entire snapshot for each 25-row preview. Full CSV/JSON downloads still load at most 100,000 normalized records per snapshot and enforce their response bound. Large report requests have shared per-owner budgets; process memory and multiple concurrent requests still require deployment load testing.

Growth uses an indexed metadata window and bounded SQL comparisons, returning 30 snapshots per UI page (API maximum 100). The first point retains its true predecessor from outside the page. A 101-snapshot regression passed, as did zero-baseline and two-owner denial checks. The legacy Phase 4 unscoped chart retains its explicit 100-snapshot guard for compatibility; the new workspace Growth Analytics view uses pagination. Charts load lazily only when displayed.

The existing 8 MiB wire/expanded archive limit, archive-entry/ratio limits, 100,000-record ceiling and per-worker two-slot processing bound remain unchanged. The measured CSV memory is already material relative to small hosting instances, so there is no evidence supporting a higher upload ceiling. Hosting load/memory tests remain a release gate.
