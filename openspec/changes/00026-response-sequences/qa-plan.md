# QA plan
Call an endpoint with 202 then 200 steps; verify hold/cycle and reset, independent cursor per endpoint.
Run strict validation, backend regressions, frontend build and browser checks. Record evidence and limitations.

Observed: 44/44 backend tests, 9/9 browser tests with admin login, typecheck/build, guide parity and OpenSpec strict validation. See [verification](../../../docs/phase-5-verification.md). Docker acceptance pending.
