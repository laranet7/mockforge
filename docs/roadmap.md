# Development roadmap

| Phase | Version | Specs | Scope |
| --- | --- | --- | --- |
| 1 | 0.1 | 00001–00004 | Node.js, NestJS, strict TypeScript, SQLite/Prisma, projects/environments, static mocks |
| 2 | 0.2 | 00005–00008 | Angular foundation, administration, generic collections and records, stateful CRUD |
| 3 | 0.3 | 00009–00013 | Optional admin login, mock API keys, matching rules, network simulation, generated data |
| 3A | 0.3 | 00014 | Local Docker Compose testing (advanced at maintainer request) |
| 3B | 0.3 | 00015 | Bilingual in-app guide and synthetic demo project |
| 3B fix | 0.3 | 00016 | Stable documentation navigation |
| 4 | 1.0.0-rc.1 | 00017–00022 | Request inspector, simulated authentication, import/export, OpenAPI, local readiness, release candidate |
| 5 | 1.0.0-rc.2 | 00023–00029 | Dynamic paths, request templates, visual generation, sequences, Postman, selective proxy and simulated webhooks |
| 6 | 1.0.0-rc.3 | 00030–00031 | Opt-in traffic dashboard, local CLI and atomic environment reset |
| 7 | 1.0.0-rc.3 (docs only) | 00032 | Public presentation, bilingual READMEs, architecture, policies, reproducible screenshots and release evidence |
| Release | 1.0.0 (not published) | Human acceptance | Manual Docker acceptance, stable publication and archival |

Phases 1–3 were merged into develop with maintainer authorization. Phase 3A provides local container packaging ahead of the remaining Phase 4 features. Manual acceptance and archival remain separate. Merge in dependency order. Run locally without external database servers; keep the management API independent of the fake API runtime. Model future collections as generic records, without a physical table per fake endpoint. Optional team login and mock authentication are different concerns. Defer PostgreSQL, Redis and background jobs until justified.

Phase 4 local checks passed. Docker acceptance, external deployment hardening, stable publication and archival remain pending.

Phase 5 local checks passed; Docker and human acceptance pending.

Phase 6 local checks passed, and the maintainer-authorized PR #10 promoted 1.0.0-rc.3 to main with successful CI including Docker smoke and persistence. See [release evidence](release-candidate.md). Manual local Docker acceptance, stable publication and archival remain separate. Phase 7 is documentation-only; no new functional increments are planned.
