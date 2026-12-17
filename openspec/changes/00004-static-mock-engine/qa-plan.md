# QA plan

| Scenario | Expected result |
| --- | --- |
| Configured endpoint | the configured status, JSON and permitted headers are returned |
| Missing or disabled endpoint | HTTP 404 is returned |
| Duplicate or invalid definition | HTTP 409 or 400 is returned as appropriate |
| Persistence and update | the updated definition is served without losing data |

Run frozen install, migrations, typecheck, build and test locally. Observed: 13/13 automated tests and live restart smoke test passed. See [Phase 1 verification](../../../docs/phase-1-verification.md). Maintainer acceptance pending.
