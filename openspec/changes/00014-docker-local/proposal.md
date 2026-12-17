# Local Docker Compose

## Why
Enable one-command local testing on a computer running Docker Desktop or Docker Engine with Compose V2.

## Scope
Build NestJS and Angular with the locked workspace dependencies. Serve compiled Angular with Nginx, proxy API/runtime/Swagger and health to the internal backend, apply Prisma migrations before starting the backend and retain SQLite on a named volume. Bind published ports to 127.0.0.1. Provide optional administrator settings through Compose environment variables and a quick start.

## Capabilities
Add `docker-local`.

## Exclusions
Public deployment, TLS, production image hardening, registry publishing, user database import, other Phase 4 features.

Localization Required: No. No new visible UI text; existing bilingual UI remains.
