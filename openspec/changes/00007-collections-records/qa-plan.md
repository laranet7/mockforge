# QA plan

| Scenario | Expected result |
| --- | --- |
| Create and edit | current data changes and the original snapshot remains intact |
| Isolation and conflicts | the operation returns 404 or 409 and leaves unrelated data untouched |
| Reset | only its original records are restored atomically |
| Deletion | only the explicitly deleted collection and its records disappear; deleting a nonempty environment returns 409 |

Run frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend migration upgrade, seed/current counts, duplicates, isolation, reset and safe JSON tests passed; browser created, edited, searched and reset collection records. See [Phase 2 verification](../../../docs/phase-2-verification.md). Maintainer manual acceptance remains pending.
