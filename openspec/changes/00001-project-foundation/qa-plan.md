# QA plan

| Scenario | Planned check | Expected result |
| --- | --- | --- |
| Clean checkout | pnpm install --frozen-lockfile then pnpm dev:backend without service credentials | Local listener starts |
| Liveness | Supertest GET /health with database stopped | 200, JSON, only status=ok |
| Unknown route | Supertest GET /missing | 404, no stack trace |
| Configuration error | Start a second instance on the same port | Visible bind failure, first instance unaffected |

Observed: all planned checks passed, including actual bind collision. See [Phase 1 verification](../../../docs/phase-1-verification.md). Maintainer manual acceptance pending.
