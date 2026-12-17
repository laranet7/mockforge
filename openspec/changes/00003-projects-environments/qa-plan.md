# QA plan

| Scenario | Expected result |
| --- | --- |
| Create namespaces | HTTP 201 returns their identifiers and slugs |
| Duplicate namespace | HTTP 409 is returned |
| Isolation | HTTP 404 is returned |
| Nonempty parent | HTTP 409 is returned without data loss |

Run frozen install, migrations, typecheck, build and test locally. Observed: 13/13 automated tests and live restart smoke test passed. See [Phase 1 verification](../../../docs/phase-1-verification.md). Maintainer acceptance pending.
