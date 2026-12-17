# QA plan
Create GET /users/:id and GET /users/me; GET /users/42 selects the template and /users/me selects the literal. Duplicate shape /users/:userId returns 409.
Run strict validation, backend regressions, frontend build and browser checks. Record evidence and limitations.

Observed: 44/44 backend tests, 9/9 browser tests with admin login, typecheck/build, guide parity and OpenSpec strict validation. See [verification](../../../docs/phase-5-verification.md). Docker acceptance pending.
