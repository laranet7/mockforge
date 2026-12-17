# Phase 1 verification record

Observed on 2026-12-16 (America/Santiago) in Linux using Node.js 24.24.0 and pnpm 11.25.0. Single implementation/review session; no independent human reviewer or Windows execution is claimed.

| Check | Observed result |
| --- | --- |
| Source-only checkout, `pnpm install --frozen-lockfile` | Passed without `.env`, dependencies installed |
| `pnpm db:generate` | Passed, Prisma Client 6.19.3 generated |
| `pnpm db:migrate` | Both migrations applied to a fresh SQLite DB; repeat returned no pending migrations |
| `pnpm typecheck` and `pnpm build` | Passed |
| `pnpm test` | 13/13 passed (Jest and Supertest, temporary SQLite) |
| Actual compiled HTTP server | Health, project/environment/endpoint creation, mock dispatch, restart persistence passed |
| Port occupied | Second process failed with EADDRINUSE; first continued serving health |
| `pnpm dev:backend` with no .env | Fresh source compilation, live health and default SQLite list passed |
| OpenSpec schema and strict validation | Valid schema; 4/4 changes passed |
| `pnpm audit --prod` | 0 reported vulnerabilities |
| `pnpm audit` (with development tooling) | 4 moderate advisories in Jest's transitive glob/minimatch dependencies; 0 high or critical |
| `pnpm licenses list --json` | Reviewed reported licenses and inspected `map-stream` LICENCE (MIT text, metadata not declared) |

## Implementation and review observations

- SQLite migrations initialize the database without an external service; use a distinct test database and restrictive foreign keys. Runtime responses survive an actual process restart.
- The cross-platform migration wrapper explicitly sets Rust engine log level to `info` for its own child process. The inherited host logging expression caused opaque first-run SQLite schema-engine failures; fresh SQLite migrations passed with this correction.
- The local HTTP listener defaults to loopback; hostile Host/origin requests, unsafe headers, oversized and deeply nested JSON, invalid values and cross-namespace writes were tested. No request or mock response data is logged by application code. No remote exposure or authentication is supported in Phase 1.
- JSON payloads are preserved as data, including literal `constructor` and `__proto__` property names; the validation layer does not execute these values. The 13 tests include scalars, null and no-content status, route matching, namespace isolation, CRUD of mock definitions and error responses.
- Prisma config dependency overrides target patched `deepmerge-ts` and `effect` versions; generation, migrations and application tests passed after the changes. The four remaining moderate advisories affect development test file-globbing dependencies, not user-supplied mock paths. Test patterns are fixed and controlled by the repository. Track upstream updates instead of injecting incompatible major glob versions. No claim of general security certification.
- The code review checked strict compilation, route separation, explicit deletion, DTO whitelisting, response size and delay bounds, and safe error/JSON handling. Dependency licenses are predominantly MIT/ISC/Apache/BSD plus PSF, CC-BY, Blue Oak and 0BSD. Preserve dependency notices when packaging the release.
- CI workflow is configured only for pull requests to `main`; the phase PR targets `develop`, so local results are the evidence. No automated merge, archive or release performed. Maintainer acceptance is outstanding and will follow the manual test plan. Angular, optional login, stateful datasets and Docker distribution remain later-phase work.
