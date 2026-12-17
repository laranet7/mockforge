# QA plan

- Success: An enabled server without a valid session rejects management access with 401; valid credentials create a session and logout invalidates it. Disabled mode retains Phase 2 behavior.
- Failure: Incorrect credentials return 401; excessive failed attempts return 429; an admin session does not authorize protected runtime.
- Regression: disabled features preserve Phase 2 behavior.

Run clean frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend tests for disabled/enabled status, unauthorized access, login/logout, hostile Origin and throttling; enabled browser login/reload/logout passed. See [Phase 3 verification](../../../docs/phase-3-verification.md). Maintainer manual acceptance pending.
