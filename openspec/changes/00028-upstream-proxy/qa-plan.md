# QA plan
A configured local upstream responds to unmatched paths; a static mock overrides it; invalid origin, redirect and disallowed method/path are rejected; upstream failures map to 502/504.
Run strict validation, backend regressions, frontend build and browser checks. Record evidence and limitations.

Observed: 44/44 backend tests, 9/9 browser tests with admin login, typecheck/build, guide parity and OpenSpec strict validation. See [verification](../../../docs/phase-5-verification.md). Docker acceptance pending.
