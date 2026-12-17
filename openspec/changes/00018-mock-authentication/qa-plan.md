# QA plan
Login as synthetic user; access protected route; missing/expired/revoked token yields 401; insufficient role yields 403. Refresh rotates token and logout revokes session.
Run strict validation, backend regressions, frontend build and browser smoke tests. Record evidence and manual limitations.

Observed: 37/37 backend tests, 8/8 browser tests, typecheck/build and docs parity passed. See [verification](../../../docs/phase-4-verification.md). Docker/manual acceptance pending.
