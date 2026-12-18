# Phase 6 verification · 1.0.0-rc.3

Scope: 00030–00031. Maintainer approved the recommended development and stated integration plan on 2026-12-17 (America/Santiago). Manual Docker acceptance, stable publication, main promotion and OpenSpec archival remain pending.

**Subsequent update:** PR #10 has since merged into main with successful CI (including Docker). This document preserves the original local execution evidence below; see the [release candidate record](release-candidate.md) for the current status.

## Implementation and review

- Dashboard: opt-in flag with additive SQLite migration; completed runtime requests counted per environment, with no raw paths, query values, headers or body. Bounded 5-minute buckets, 20 recently active environments and 25 named route keys per bucket; old buckets pruned, clear/disable/eviction protects against in-flight writes. Dashboard shows period, success/failure, average elapsed runtime duration, traffic chart, status/method distribution, configured route ranking and accessible data table.
- CLI: Node built-ins only; host or container execution; bounded JSON input/response and 30-second requests. Loopback origin only, manual redirects, management session cookie only on management routes and runtime key/bearer only on mock traffic. Explicit status assertion and status-only output for CI. Import creates a new project; export does not overwrite. Reset requires confirmation, scopes by project/environment, runs in a single SQLite transaction and caps work.
- SEC/CQ/LT self-review: opt-in, no credential capture in dashboard; authorization guard and management/runtime boundaries retained. No new package dependencies, external services, public deployment or CI runners. Review was performed by the implementing assistant, not independent reviewers. No real data or secrets committed.

## Local verification

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` and Prisma client generation | Passed |
| `pnpm typecheck` and `pnpm build` | Passed |
| `pnpm test` | 50 NestJS/backend tests + 3 CLI tests passed |
| `pnpm test:frontend` with synthetic admin login | 10 Playwright browser scenarios passed; desktop dashboard visually inspected |
| `pnpm docs:generate` / `pnpm docs:check` | English/Spanish guide, JSON examples and generated Markdown parity passed |
| `openspec schema validate mockforge-v1`; `openspec validate --all --strict` | 31 changes passed |
| `pnpm audit --prod --audit-level high` | Configured registry reported no known vulnerabilities; not an independent penetration test |
| SQLite migration from phase 5 | Existing project/environment/endpoint retained; metrics disabled by default |
| Docker Compose build and manual acceptance | Pending; Docker engine not installed in this execution environment |

Backend scenarios include guard checks, other-environment isolation, status/duration counts, parameterized route aggregation without raw input, range/route bounds, in-flight clear, retention/eviction, scoped confirmed reset, rollback on invalid seed, migration and actual authenticated Node CLI export/native/Postman/OpenAPI import, status assertion, status-only output and reset. CLI tests explicitly check loopback restriction, path traversal rejection, redirect handling, no overwrite, confirmation and separation of runtime credentials from management. Browser coverage exercises EN/ES, chart time ranges, enable/disable and clear, with prior flows regressed.

See [local Docker](docker-local.md) and [English](user-guide/en.md) / [Spanish](user-guide/es.md) user guides for reproducible acceptance and commands. Do not merge to main, create a stable tag, or archive until maintainer acceptance and the main PR's CI.
