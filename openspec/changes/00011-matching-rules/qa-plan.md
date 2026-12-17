# QA plan

- Success: Matching headers, query and body select the first qualifying rule and unmatched requests receive the existing default.
- Failure: Malformed rules, empty conditions, secret/cookie header matching, duplicate case-folded header names, and non-scalar conditions return 400.
- Regression: disabled features preserve Phase 2 behavior.

Run clean frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend tested strict first match, fallback, malformed predicates and secret-header rejection; actual browser rule returned HTTP 422. See [Phase 3 verification](../../../docs/phase-3-verification.md). Maintainer manual acceptance pending.
