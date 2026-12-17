# Development roadmap

| Phase | Version | Specs | Scope |
| --- | --- | --- | --- |
| 1 | 0.1 | 00001–00004 | Node.js, NestJS, strict TypeScript, SQLite/Prisma, projects/environments, static mocks |
| 2 | 0.2 | 00005–00008 | Angular foundation, administration, generic collections and records, stateful CRUD |
| 3 | 0.3 | 00009–00013 | Optional admin login, mock API keys, matching rules, network simulation, generated data |
| 4 | 1.0 | 00014–00019 | Request inspector, import/export, OpenAPI, Docker, production readiness, release |

Phase 1 was merged into develop. Phase 2 is implemented for maintainer review (PR #2). Phase 3 is implemented on the Phase 2 foundation and awaits acceptance; Phase 4 remains planned. Merge in dependency order. Run locally without external database servers; keep the management API independent of the fake API runtime. Model future collections as generic records, without a physical table per fake endpoint. Optional team login and mock authentication are different concerns. Defer PostgreSQL, Redis and background jobs until justified.
