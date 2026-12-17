# Phase 4 release candidate verification

Scope: 00017–00022; maintainer explicitly authorized integration into develop on 2026-12-17. The release candidate is 1.0.0-rc.1, not a published stable release.

## Observed local checks

| Check | Outcome |
| --- | --- |
| Frozen dependency installation / Prisma generation | Passed; no new runtime dependencies |
| Backend Jest integration suite | 37/37 (5 suites), including migration upgrade, inspector capture and redaction, auth expiration and refresh rotation, logout/revocation, namespace isolation, portability and OpenAPI |
| Frontend Angular typecheck and build | Passed |
| Playwright Chromium, admin login enabled | 8/8, including bilingual guide, navigation regression, phase 4 inspector/auth/OpenAPI workflow |
| EN/ES guide generation and parity | Passed |
| OpenSpec strict validation | 22/22 changes |
| Docker Engine / Compose build and actual run | Not executed: Docker unavailable in execution environment |

Security and code quality review performed locally, not by independent reviewers. Inspector is opt-in, capped in memory, expires old rows, excludes auth bodies and uses a header allowlist and credential-field redaction; synthetic data is still mandatory. Simulated auth is not real identity or production security. Passwords are salted scrypt digests and signed tokens are scoped to an environment. Access sessions are memory-only, globally bounded and revoked on refresh/logout/user update; API-key requirements remain independent. JSON portability validates and atomically imports new namespaces, omits managed access and traffic, has 240 KiB byte and count limits. OpenAPI is a limited local JSON example importer, not a full specification engine. No external references are fetched.

## Maintainer acceptance (pending)

1. Back up existing SQLite volume using the local guide. Pull develop and rebuild Compose. Verify both ports publish only on localhost, database is ready, and existing projects are intact.
2. Create a synthetic static endpoint; enable inspector in that environment and send requests. Verify status, duration, response variant, filters, credential redaction and clear.
3. Configure simulated auth as described in the bilingual guide. Verify missing token (401), authorized (200), insufficient role/permission (403), expired token, refresh rotation and logout. Verify the admin sign-in is unchanged.
4. Export a project with current records; import it under an unused slug; verify both current records and reset snapshot. Repeat with OpenAPI example and review warning output.
5. Test EN/ES and browser at different viewport sizes. Stop/restart containers; verify project definitions and synthetic users persist; inspector history and sessions do not.
6. Review the source, CI on a future PR to main, and license/deployment considerations before accepting, tagging, archiving or publishing 1.0.0.

Production readiness is intentionally limited to local self-hosted use. Public access, multi-user production identity, production TLS, image minimization and external security review are not delivered or approved. No main merge or release tag was requested.
