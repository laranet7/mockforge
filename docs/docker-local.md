# Local Docker Compose

This setup is for testing MockForge locally on Docker Desktop (Linux containers, including Windows with WSL 2) or Docker Engine with Compose V2. No host Node.js, pnpm, SQLite server or Angular CLI installation is necessary.

## Start

From the repository root:

```sh
docker compose up -d --build
docker compose ps
```

Wait for both services to become healthy. If startup fails, inspect `docker compose logs -f backend` and `docker compose logs -f frontend`. The first build downloads base images and locked npm dependencies, so internet access is needed. Ports 3000 and 4200 must be free; stop any native MockForge processes using them.

| Service | Address |
| --- | --- |
| Angular UI | http://127.0.0.1:4200 |
| Swagger (same origin) | http://127.0.0.1:4200/docs |
| Direct API and mock runtime | http://127.0.0.1:3000 |
| Health | http://127.0.0.1:3000/health |

Both published ports are restricted to host loopback. The frontend serves compiled Angular and proxies management, mock traffic, Swagger and health to the backend service. The backend uses Node 24 and NestJS; migrations run before it starts serving. No external database is needed.

## Optional administrative login

By default no root .env is needed. To enable local admin login, copy the repository's root `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; bash: `cp .env.example .env`). Set username and a unique local password of 12–256 characters. Use single quotes around literal values containing dollar signs in the Compose .env file. Never commit credentials.

```sh
docker compose up -d --force-recreate backend frontend
```

Open the UI and sign in. Leave the password empty to disable login. Changing credentials recreates the backend and invalidates its in-memory sessions. Runtime API key controls remain independent. Compose environment variables are visible to local Docker administrators; this is not a production secret-management configuration.

## Stop, update and retain data

```sh
docker compose down
docker compose up -d --build
```

SQLite is stored in the Compose named volume `mockforge_data` at `/data/mockforge.db`. Docker prefixes the actual volume name with the Compose project name. Normal down, restart and rebuild retain the volume as long as the same Compose project name is used. A new volume starts empty; it does not read the SQLite database from a previous native installation. Keep the native file as a separate backup.

**Do not use** `docker compose down -v` unless you intentionally want to permanently remove the Docker SQLite database. To inspect the stack, use `docker compose ps`; to view logs, use `docker compose logs -f`.

## Command-line automation

The backend image contains the CLI. For example, list projects without a host Node.js installation:

```sh
docker compose exec -T backend node /app/scripts/mockforge.mjs projects list
docker compose exec -T backend node /app/scripts/mockforge.mjs --help
```

The container CLI uses its backend loopback address and inherits Compose administrator variables, but runtime keys/token must still be supplied separately when required. Import/export file paths are inside the container; use the host CLI with Node.js 24 for convenient access to local JSON files. See the bilingual user guide for examples and the explicit reset confirmation.

## Manual acceptance

1. Run `docker compose config --quiet` to validate interpolated configuration without printing credentials.
2. Start with `docker compose up -d --build` and wait for healthy services. Verify the UI, /health and /docs.
3. Create a synthetic project, environment, mock and collection using the UI. Test the mock, then change a record.
4. Stop and restart with `docker compose down` and `docker compose up -d`. Confirm the project, definitions and records remain.
5. Enable login and recreate services; confirm the UI requires login, then test protected mock keys independently.
6. Verify `docker compose ps` reports 127.0.0.1 port bindings. Do not publish ports to a LAN or tunnel this development service.

The repository also defines a main-PR-only Docker smoke job, using a separate CI project and synthetic data. That job checks the actual build, health, reverse proxy and persistence. Review the [verification record](docker-local-verification.md) for observed checks and limitations.

## Readiness and backup (Phase 4)

`/health` reports process liveness. `/ready` checks whether the SQLite schema is queryable; Compose now uses readiness for the backend probe. Both routes are proxied at port 4200. Check `http://127.0.0.1:3000/ready` after an upgrade.

Before migrating an existing volume, stop the stack cleanly and copy the complete data directory, including possible SQLite sidecar files. The following is a proposed container-based backup/restore procedure for local acceptance (not executed in the build environment). From PowerShell at the repository root:

```powershell
New-Item -ItemType Directory -Force .\backups
docker compose stop frontend backend
docker compose run --rm --no-deps --user root --volume "${PWD}/backups:/backup" --entrypoint sh backend -c 'tar -C /data -czf /backup/mockforge.tar.gz .'
docker compose up -d
```

Protect the backup locally; it contains synthetic user password hashes and managed API key hashes as well as project data. Never commit or share it. To rehearse recovery, stop the original stack, choose a **new, unused** Compose project name to allocate a fresh named volume, and extract only your own trusted backup. The original volume remains unchanged:

```powershell
docker compose stop frontend backend
docker compose -p mockforge-restore run --rm --no-deps --user root --volume "${PWD}/backups:/backup:ro" --entrypoint sh backend -c 'tar -C /data -xzf /backup/mockforge.tar.gz && chown -R node:node /data'
docker compose -p mockforge-restore up -d
docker compose -p mockforge-restore ps
```

Manually validate the restored data and readiness. To return to the original stack, stop the restore stack (`docker compose -p mockforge-restore down`, no `-v`) and run `docker compose up -d`. Keep backups outside the repository or gitignored. Production public exposure is not supported; leave both published ports on loopback.

## Optional Phase 5 outbound destinations

No destinations are enabled by default. For a synthetic API or webhook receiver you control, set an exact comma-separated HTTP(S) origin list in the root .env file, e.g. MOCKFORGE_OUTBOUND_ORIGINS=http://host.docker.internal:8085 for a host test service reachable from Docker Desktop. Do not allowlist production or untrusted origins. Then recreate the backend with docker compose up -d --force-recreate backend. Enable runtime API-key requirements before configuring any upstream fallback; webhooks are manually sent using the administrative interface. See the bilingual guide. Remove the allowlist and recreate the backend to disable all egress.

### Phase 6 manual acceptance

- In a migrated environment, enable Traffic dashboard metrics, send successful and failing requests, refresh and select different periods. Check another environment remains separate.
- Run the container CLI project list and the host or container CLI smoke test with the correct slugs. Export/import a separate synthetic project and verify a deliberately unexpected status exits nonzero.
- Modify a synthetic collection and advance a sequence; confirm reset of that environment, check initial records and first sequence response, and confirm another environment is unchanged. Never reset a real dataset.
- Restart the backend: definitions and opt-in flags should remain, while metrics return to zero. Check the existing SQLite volume remains intact.
