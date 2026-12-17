# QA plan

| Scenario | Expected result |
| --- | --- |
| CRUD | the HTTP codes are 201, 200, 200/200 and 204 and persisted records reflect each action |
| Queries | the JSON array and total/page headers reflect matching records |
| Route precedence | the configured static response is returned; otherwise collection runtime handles the route |
| Invalid and disabled | the response is 400, 404, 405 or 409 as appropriate with no unrelated changes |

Run frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend tests passed for CRUD, restart, query metadata, invalid writes and static precedence; browser tested real stateful runtime and reset. See [Phase 2 verification](../../../docs/phase-2-verification.md). Maintainer manual acceptance remains pending.
