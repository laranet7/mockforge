# Release candidate record

## Current release: 1.0.0-rc.3

The functional implementation of phases 1–6 (00001–00031) was promoted to `main` through [PR #10](https://github.com/laranet7/mockforge/pull/10). The merge commit is [b33542b](https://github.com/laranet7/mockforge/commit/b33542b0874688b1fa46caf414abd240bb6d1a76). Version 1.0.0-rc.3 remains a candidate, not a stable release.

| Evidence | Result |
| --- | --- |
| [OpenSpec CI](https://github.com/laranet7/mockforge/actions/runs/50185211565) | Passed |
| [Backend and frontend CI](https://github.com/laranet7/mockforge/actions/runs/50185211573) | Passed: dependencies, generated client, docs, typecheck, build, backend/CLI, frontend with/without login |
| Docker CI (same backend/frontend run) | Passed: Compose build, readiness, proxy verification, rejected invalid Host, SQLite persistence across backend restart |
| [Phase 6 local verification](phase-6-verification.md) | 50 backend + 3 CLI tests, 10 browser scenarios and 31 strict OpenSpec changes passed |

The earlier phase verification records capture their original execution context. The successful CI Docker smoke test does not assert that Docker was run manually on the maintainer's workstation. No independent penetration test or workload capacity claim is made.

## Final documentation phase (00032)

Public project presentation, README in English and Spanish, actual synthetic screenshots, architecture, policies, contribution documentation and the maintainer-authorized [MIT License](../LICENSE); no functional code, dependency, database, or CI changes. See the [change proposal](../openspec/changes/00032-public-presentation/proposal.md) and [documentation verification](phase-7-verification.md).

## Remaining acceptance decisions

- Manual local Docker acceptance: use [Docker instructions](docker-local.md), [English guide](user-guide/en.md) or [Spanish guide](user-guide/es.md).
- Decide whether to promote the candidate to stable 1.0.0 and create a release/tag.
- Approve archival of completed OpenSpec changes only after human acceptance.

There are no further functional increments committed by this roadmap. The candidate is suitable for local evaluation; any external deployment hardening requires a new approved scope.
