# QA plan

| Scenario | Expected result |
| --- | --- |
| Create and test | the mock is listed and the test panel shows the configured HTTP response |
| Validation and errors | the form or API displays the error without losing edits |
| Edit and toggle | runtime returns the updated response or missing-route error |

Run frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Browser created/edited mocks with Monaco, rejected malformed JSON, tested actual 200/503/404 and toggled definitions; Phase 1 regression tests passed. See [Phase 2 verification](../../../docs/phase-2-verification.md). Maintainer manual acceptance remains pending.
