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

## Manual acceptance

1. Run `docker compose config --quiet` to validate interpolated configuration without printing credentials.
2. Start with `docker compose up -d --build` and wait for healthy services. Verify the UI, /health and /docs.
3. Create a synthetic project, environment, mock and collection using the UI. Test the mock, then change a record.
4. Stop and restart with `docker compose down` and `docker compose up -d`. Confirm the project, definitions and records remain.
5. Enable login and recreate services; confirm the UI requires login, then test protected mock keys independently.
6. Verify `docker compose ps` reports 127.0.0.1 port bindings. Do not publish ports to a LAN or tunnel this development service.

The repository also defines a main-PR-only Docker smoke job, using a separate CI project and synthetic data. That job checks the actual build, health, reverse proxy and persistence. Review the [verification record](docker-local-verification.md) for observed checks and limitations.
