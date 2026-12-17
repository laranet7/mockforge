# QA plan
Validate schema and all changes strictly. Build/typecheck backend and frontend; run existing backend and browser suites plus new demo integration and guide tests. Verify both languages, search and no results, direct links, copying, sample creation, seeded static/rule/generated/CRUD routes, reset, repeat isolation and auth/origin rejection. Verify mobile width. Record actual results; maintainer manual acceptance remains separate.

## Observed
See [verification record](../../../docs/phase-3b-verification.md). Backend 32/32, browser 6/6 with login and 5 plus one expected skip without login, final guide check, build, typecheck, parity and strict OpenSpec validated. Docker rebuild and maintainer acceptance pending.
