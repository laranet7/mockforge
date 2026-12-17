# QA plan

| Scenario | Expected result |
| --- | --- |
| Local startup | the Angular shell loads with a working management API proxy |
| Navigation and language | the requested view and translated labels render with accessible controls |

Run frozen install, migrations, typecheck, build, backend tests and browser tests. Observed: Browser navigation, local API proxy, language persistence and 390 px responsive layout passed; strict Angular templates and production build checked. See [Phase 2 verification](../../../docs/phase-2-verification.md). Maintainer manual acceptance remains pending.
