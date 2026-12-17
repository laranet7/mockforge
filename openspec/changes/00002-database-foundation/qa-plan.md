# QA plan

| Scenario | Expected result |
| --- | --- |
| Fresh database | the versioned schema is applied without external database services |
| Repeated deployment | existing rows remain and no migration is reapplied |

Run frozen install, migrations, typecheck, build and test locally. Observed: 13/13 automated tests and live restart smoke test passed. See [Phase 1 verification](../../../docs/phase-1-verification.md). Maintainer acceptance pending.
