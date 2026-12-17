# MockForge

A self-hosted HTTP API mocking tool for developers and testers. Phase 1 (0.1.0) provides a local NestJS backend, SQLite persistence, project/environment namespaces and configurable static responses. An Angular administration UI, stateful collections, optional login and generated data are planned for later phases.

## Quick start

Requirements: Node.js 24 and pnpm 11.25.0. No database server is needed.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
pnpm dev:backend
```

- Health: <http://127.0.0.1:3000/health>
- Interactive management API (Swagger): <http://127.0.0.1:3000/docs>
- OpenAPI JSON: <http://127.0.0.1:3000/docs-json>

Optional configuration: copy `apps/backend/.env.example` to `apps/backend/.env`. Use `PORT` to override the default port, `DATABASE_URL` for the SQLite file, and `CORS_ORIGINS` for a comma-separated list of allowed browser origins. The default database is `apps/backend/prisma/mockforge.db` (relative SQLite paths resolve from the Prisma schema directory). Migrate before starting the application; `/health` only reports process liveness. Back up the SQLite file with the process stopped before moving it. The database and `.env` files are gitignored.

Phase 1 is local-only, without login. The listener binds to `127.0.0.1`. Use Swagger or HTTP clients to manage endpoints. Do not publish or tunnel this unauthenticated service. For a separate frontend origin, set e.g. `CORS_ORIGINS=http://localhost:4200` and restart.

## First mock

In Swagger, POST a new project to `/api/projects` with `{"name":"Demo store","slug":"demo-store"}`. Copy its returned `id`. POST an environment to `/api/projects/{projectId}/environments` with `{"name":"Development","slug":"dev"}`. Copy the environment `id`. POST the following definition to `/api/projects/{projectId}/environments/{environmentId}/endpoints`.

```json
{
  "name": "List products",
  "method": "GET",
  "path": "/api/products",
  "statusCode": 200,
  "delayMs": 100,
  "headers": { "x-mock-source": "demo" },
  "response": [{ "id": 1, "name": "Demo notebook", "price": 1000 }]
}
```

Call `http://127.0.0.1:3000/mock/demo-store/dev/api/products` in your browser or HTTP client. The response contains the configured array. `projectId` and `environmentId` are management identifiers, while runtime URLs use slugs. Definitions are persisted and can be patched, disabled or deleted without restarting. Each method/path is unique within its environment.

Phase 1 provides exact literal path matching (case-sensitive, no parameter patterns or trailing slash). GET, POST, PUT, PATCH and DELETE return configured responses, even if the same path exists in another environment. Query values and request bodies do not select a different response. POST and DELETE mock calls do not mutate any records. State-aware CRUD is a Phase 2 capability. Use JSON `null` for 204, 205 or 304. HTTP response headers permit `x-*` metadata (with server-instruction exclusions), `cache-control`, `retry-after` and `etag`. Content type is managed by the server. Delay is 0–5000 ms, request limit 256 KiB, response limit 128 KiB, max JSON depth 32. Namespace slugs use lowercase letters, digits and single hyphens. To delete a nonempty project or environment, delete children explicitly first; accidental cascading deletion is blocked.

## Development and verification

```sh
pnpm typecheck
pnpm build
pnpm test
pnpm start:backend
```

Tests use an isolated temporary SQLite file and never reset the local database. The development server recompiles on file changes. `pnpm build` compiles the service; `pnpm start:backend` starts compiled output.

- [Phase 1 verification record](docs/phase-1-verification.md)
- [Phase 1 manual test plan](docs/phase-1-testing.md)
- [Guía de aprendizaje en español](docs/learning/README.md)
- [Roadmap](docs/roadmap.md)
- [Contribution workflow](openspec/WORKFLOW.md) and [change index](openspec/changes/INDEX.md)

```sh
pnpm dlx @fission-ai/openspec@2.4.1 schema validate mockforge-v1
pnpm dlx @fission-ai/openspec@2.4.1 validate --all --strict
```

The project is in development. Use exclusively synthetic fixture data. CI runs on pull requests targeting `main`, following the repository workflow.
