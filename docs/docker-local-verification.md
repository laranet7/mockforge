# Local Docker verification record

Observed 2026-12-17 (America/Santiago), Linux, Node.js 24.24.0 and pnpm 11.25.0. Single-session review; Docker Engine and Compose are not installed in the development environment. No actual container image build, Nginx execution or named-volume test is claimed.

| Check | Result |
| --- | --- |
| Frozen workspace install and Prisma Client generation | Passed |
| Strict typecheck and production builds | Passed |
| Exact Docker COPY source-only staging and build | Passed outside Docker |
| Backend regression | 29/29 passed |
| Browser regression with local admin login | 5/5 passed, including same-origin Swagger and CSS proxy |
| Fresh SQLite migrations and compiled backend startup with container bind | Passed outside Docker |
| Restart and reapply migrations against the same temporary file | Passed; synthetic project remained |
| Untrusted Host, Origin and invalid bind setting | Rejected as expected |
| Compose and CI YAML, proxy JSON | Parsed; manually asserted loopback bindings, volume, health gates and main-only CI policy |
| OpenSpec strict validation | 14/14 passed |
| Docker Engine build and end-to-end smoke | Pending; main-PR CI job and manual acceptance are prepared |

## Review

- Security: default native bind remains 127.0.0.1; Docker uses explicit 0.0.0.0 internal bind and host-loopback publication. Nginx configuration rejects other host names and forwards original browser Host to preserve NestJS origin checking. Same-origin Swagger proxy regression passed using Angular dev proxy. Access logs disabled in Nginx; credentials, databases, generated files and private key patterns excluded from the build context. Docker backend switches to the node user and mounts a writable /data directory. Actual container permission and reverse-proxy behavior remain to be tested.
- Quality: Node 24 Debian slim and Nginx stable Alpine are local-test base images; versions follow their tags, not immutable image digests. No JavaScript dependency changes. The backend image retains build dependencies for straightforward Prisma CLI migration; production hardening and image minimization remain Phase 4. Base images include publicly distributed Node/Nginx and OS packages with their respective licenses and notices. No image publication.
- Database: the native file remains untouched. The compiled server applied four migrations before startup, reapplied without pending migrations and preserved the temporary record after restart. Named-volume copy-up and ownership are configuration decisions that must be confirmed with Docker Engine.
- Integration: PR #2 and PR #3 were merged into develop following explicit maintainer authorization. Local Docker testing is the narrowly approved next change and a main-PR-only CI smoke job is provided. The maintainer requested delivery to develop; container verification and manual acceptance remain pending. No main merge, archive or other Phase 4 development is performed.
