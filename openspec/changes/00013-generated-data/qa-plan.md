# QA plan

- Success: Generated mode produces JSON with valid UUID/integer/boolean/etc. Static mode returns marker objects unchanged.
- Failure: Unknown/invalid generators and excessive expansion fail at save time. No scripts, template interpolation, external data, filesystem or network access.
- Regression: disabled features preserve Phase 2 behavior.

Run clean frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Backend tested all generator types, fresh UUID, invalid marker, nested expansion and static literal; browser generated example.invalid email. See [Phase 3 verification](../../../docs/phase-3-verification.md). Maintainer manual acceptance pending.
