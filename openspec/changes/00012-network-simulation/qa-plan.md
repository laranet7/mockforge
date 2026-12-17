# QA plan

- Success: 100 percent failure produces the selected HTTP failure and 0 percent returns normal response. Jitter stays in bounds.
- Failure: Invalid ranges or delay plus jitter exceeding 5000 return 400 without changing existing endpoint.
- Regression: disabled features preserve Phase 2 behavior.

Run clean frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend tested 100% and 0% errors and bounded jitter; browser observed 504 from configured fault. See [Phase 3 verification](../../../docs/phase-3-verification.md). Maintainer manual acceptance pending.
