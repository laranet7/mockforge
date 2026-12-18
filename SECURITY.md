# Security policy

## Supported scope

MockForge 1.0.0-rc.3 is a local developer tool and a release candidate. The latest candidate on main is the current maintenance baseline; older development snapshots are not maintained separately. There is no production support or guaranteed response time. No independent security audit is claimed.

- Use the loopback-bound Compose configuration and a trusted local workstation. Do not expose the service to public networks or use it as a real identity provider or gateway.
- Use only fabricated data. Never include real credentials, customer records, private URLs or production traffic in definitions, screenshots, imports, exports or bug reports. Inspector previews are bounded and redacted but may still contain sensitive content; raw request paths may be retained in memory. The traffic dashboard is separately opt-in and stores aggregate metadata.
- Administration is open by default on localhost. For optional local login, use a unique 12–256 character password supplied outside source control. Administrator sessions, per-environment mock API keys and simulated application authentication are three different mechanisms. Do not reuse real application passwords or tokens.
- Outbound calls are disabled by default. If needed, permit only explicitly approved synthetic test origins, and do not forward real service credentials. Keep local environment files, database backups and exported fixtures private.
- Back up SQLite before migrations or destructive reset operations. See [local Docker instructions](docs/docker-local.md) and [architecture](docs/architecture.md).

## Reporting a vulnerability

Start at the [repository Security page](https://github.com/laranet7/mockforge/security). If GitHub private vulnerability reporting is available, use it. Otherwise, open a minimal issue asking the maintainer for a private reporting channel, without publishing vulnerability details, credentials, proof-of-concept payloads or affected private data.

In private, supply the affected version, a description, impact and minimal reproducible steps using isolated synthetic fixtures. Please coordinate disclosure with the maintainer and allow time to investigate. Do not test against systems you are not authorized to use.

Reports and fixes are handled on a best-effort basis.
