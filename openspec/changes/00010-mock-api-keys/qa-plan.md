# QA plan

- Success: When authentication is required, a valid key in X-Mock-Api-Key authorizes runtime and revoked or missing keys get 401. Disabled mode accepts requests without a key.
- Failure: Keys from another environment, admin cookies and URL query keys do not authorize runtime.
- Regression: disabled features preserve Phase 2 behavior.

Run clean frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend covered scope, key digest, wrong key, query key, rejected mutation and revocation; browser tested requirement, key, revoke and runtime 401. See [Phase 3 verification](../../../docs/phase-3-verification.md). Maintainer manual acceptance pending.
