# MockForge — usage and development reference

[Back to the project overview](../README.md) · [Guía de usuario en español](user-guide/es.md)

A self-hosted HTTP API mocking tool for developers and testers. Version 1.0.0-rc.3 adds a traffic dashboard and dependency-free Node.js CLI to the Angular/NestJS/SQLite mock server. It remains local-only; see the [release candidate verification](phase-6-verification.md) and [changelog](../CHANGELOG.md).

## Quick start with Docker

Install Docker Desktop or Docker Engine with Compose V2, using Linux containers. From the repository root:

```sh
docker compose up -d --build
docker compose ps
```

Open <http://127.0.0.1:4200>. Swagger is at <http://127.0.0.1:4200/docs>, and direct backend/runtime traffic uses port 3000. Both ports are published only on localhost. Migrations run automatically; SQLite is stored in a named volume and is independent from any native database. Normal `docker compose down` preserves data. See [local Docker setup and manual acceptance](docker-local.md) for optional login, updates and warnings.

## User guide (EN / ES)

Open **Documentation** in the application (http://127.0.0.1:4200/guide). The guide offers chapter search, copyable examples and an explicit **Create demo project** action that creates a new isolated synthetic project with four static endpoints and a persistent product collection. Its example commands use that project's actual URL until page reload. Existing projects are never modified by creating a demo.

- [English user guide](user-guide/en.md)
- [Guía de usuario en español](user-guide/es.md)
- [Technical API reference](http://127.0.0.1:4200/docs)

The in-app guide and Markdown guides have a single typed bilingual content source. After editing it, run `pnpm docs:generate`; `pnpm docs:check` checks translation completeness, JSON snippets and generated file parity. Contributor docs remain in English.

## Native quick start

Requirements: Node.js 24 and pnpm 11.25.0. No database server is needed.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
pnpm dev:backend
```

Open a second terminal at the repository root and start the Angular frontend.

```sh
pnpm dev:frontend
```

- Angular admin: <http://127.0.0.1:4200>
- Health: <http://127.0.0.1:3000/health>
- Interactive management API (Swagger): <http://127.0.0.1:4200/docs> (or backend port 3000)
- OpenAPI JSON: <http://127.0.0.1:3000/docs-json>

Optional configuration: copy `apps/backend/.env.example` to `apps/backend/.env`. Use `PORT` to override the default port, `DATABASE_URL` for the SQLite file, and `CORS_ORIGINS` for a comma-separated list of allowed browser origins. The default database is `apps/backend/prisma/mockforge.db` (relative SQLite paths resolve from the Prisma schema directory). Migrate before starting the application; `/health` only reports process liveness. Back up the SQLite file with the process stopped before moving it. The database and `.env` files are gitignored.

The service remains local-only. /ready checks SQLite readiness. Administration is open by default; see optional admin login below. The native listener binds to `127.0.0.1`; Compose explicitly binds inside the container and publishes only to host loopback. Use Angular, Swagger or HTTP clients to manage endpoints. Angular proxies API, mock and Swagger traffic to the default backend port 3000; if you change the backend port, update the proxy target and displayed/documented runtime base accordingly. Do not publish or tunnel this development service, even when login is enabled. For a separate frontend origin, set e.g. `CORS_ORIGINS=http://localhost:4200` and restart.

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

Endpoints support exact literal path matching and named whole-segment parameters such as /users/:id (case-sensitive, no trailing slash). GET, POST, PUT, PATCH and DELETE return configured responses, even if the same path exists in another environment. Matching rules can select by path parameter, query, header or request body, and template responses can read safe scalar request values. POST and DELETE endpoint calls do not mutate collection records; response sequences may advance their own endpoint cursor. For state-aware CRUD, create a collection as described below. Enabled exact method/path definitions take precedence over parameterized routes, then the collection engine. Use JSON `null` for 204, 205 or 304. HTTP response headers permit `x-*` metadata (with server-instruction exclusions), `cache-control`, `retry-after` and `etag`. Content type is managed by the server. Delay is 0–5000 ms, request limit 256 KiB, response limit 128 KiB, max JSON depth 32. Namespace slugs use lowercase letters, digits and single hyphens. To delete a nonempty project or environment, delete children explicitly first; accidental cascading deletion is blocked.

## Persistent collections

In the Angular workspace, select a project and environment, then open **Collections**. Create a collection with name `Products`, literal base path `/api/products` and initial records such as:

```json
[
  { "id": 1, "name": "Notebook", "price": 90, "category": "Tech" },
  { "id": 2, "name": "Monitor", "price": 40, "category": "Tech" }
]
```

The server stores one generic collection and record schema in SQLite. Records have a unique URL-safe string or safe integer ID; omit the ID to generate one. PUT replaces fields (preserving the ID), PATCH changes supplied fields, and DELETE removes the record. A collection's initial snapshot remains unchanged until you explicitly delete the collection. **Reset** restores that snapshot and removes any subsequently created records. Delete and reset are confirmed in the UI. Existing mock definitions and project IDs survive the new migration.

| Method | Runtime route (after namespace prefix) | Result |
| --- | --- | --- |
| GET | `/api/products` | 200 JSON array |
| GET | `/api/products/1` | 200 record or 404 |
| POST | `/api/products` | 201 record and Location header |
| PUT | `/api/products/1` | 200 replaced record |
| PATCH | `/api/products/1` | 200 shallow-updated record |
| DELETE | `/api/products/1` | 204, subsequent GET 404 |

Use `?page=1&pageSize=10&sort=price&order=desc&filter.category=Tech&q=notebook` for list pagination, top-level scalar sorting/filtering and case-insensitive scalar search. Default page size is 25; maximum is 100. List responses include `x-total-count`, `x-page` and `x-page-size`, also exposed through configured CORS. Management record lists return `{items,total,page,pageSize}`. Exact active static responses override collection routes. Collection paths cannot overlap within an environment; another project or environment may reuse the same path. Missing/disabled resources return 404. Methods unsupported by a matched collection route return 405. Records are bounded to 16 KiB each and 1000 per collection; the API request body limit remains 256 KiB. Collection records and static response JSON are stored as data and never evaluated.

The Angular request tester displays actual HTTP status, headers, body and elapsed time, including configured error responses. Requests are restricted to the selected environment. Test mutations can create or change persistent records. EN/ES interface language is stored separately in browser preferences.

## Optional authentication

To enable local administrator login, copy `apps/backend/.env.example` to `apps/backend/.env` and set `MOCKFORGE_ADMIN_USERNAME` (default `admin`) and `MOCKFORGE_ADMIN_PASSWORD` (12–256 characters). Restart the backend. Leave the password empty to disable login. Never commit the .env file or reuse real credentials. Sessions are opaque, memory-backed, expire after eight hours, and are invalidated by restart or logout. The HttpOnly SameSite=Strict session cookie is scoped to /api and is intended for localhost HTTP only. Eight failed attempts in one minute temporarily block login. Angular uses the same-origin proxy; no authorization token is stored in localStorage. Health and mock runtime are independent of the administrator session.

In an environment, choose **Runtime access**, create a named API key and copy its one-time value. Enable **Require API key** when ready. Clients send the value in the `X-Mock-Api-Key` header. It is stored only as a digest in SQLite, and runtime authorization covers static mocks and collection reads/writes. Keys are scoped to one environment; revocation is immediate and a required environment with no keys denies all runtime requests. Do not put keys in URLs, shared logs or source code. The UI tester accepts a transient API key, which is cleared on closing the tester.

## Matching rules, network simulation and generated responses

Edit a static endpoint and open the **Matching rules** tab. Rules are evaluated in array order, with all conditions in a rule required. Query and header conditions are case-sensitive string equality (header names are case-insensitive); body conditions are top-level JSON scalar equality. Only non-sensitive x-* header selectors are supported. Arrays/repeated query values do not equal scalar values. Example:

```json
[
  {
    "when": {"query":{"state":"missing"},"headers":{"x-scenario":"error"}},
    "statusCode": 404,
    "response": {"message":"Synthetic product not found"}
  }
]
```

The first qualifying rule supplies status and body; otherwise the default response applies. Endpoint response headers and simulation settings are inherited. Exact enabled static endpoint precedence over collections remains unchanged. Each endpoint supports up to ten rules; no regular expressions or executable predicates.

In the **Network simulation** tab, set jitter (uniform additional 0–N milliseconds), failure rate as an integer percentage, and failure status 503 or 504. Fixed delay plus jitter cannot exceed 5000 ms. At 100% failure the synthetic error always occurs; at 0% normal response processing continues. The feature is limited to static endpoints, including generated and matched variants; collection CRUD is unaffected.

For **Generated JSON**, set response mode to generated and use explicit JSON marker objects. Each request produces fresh synthetic values. For example:

```json
{
  "$generate": "repeat",
  "count": 3,
  "template": {
    "id": {"$generate":"uuid"},
    "name": {"$generate":"name"},
    "email": {"$generate":"email"},
    "price": {"$generate":"integer","min":10,"max":100},
    "active": {"$generate":"boolean"},
    "category": {"$generate":"choice","values":["Demo A","Demo B"]},
    "createdAt": {"$generate":"timestamp"}
  }
}
```

Names and emails are explicitly synthetic (example.invalid); integers are inclusive within ±1,000,000,000. Choice accepts 1–100 literal JSON values; repeat accepts 1–100 items. Templates and their worst-case expanded output are limited to 128 KiB. No JavaScript, expressions, interpolation, network lookups or filesystem reads. In static mode marker-shaped JSON remains literal. Rule variants may independently use `"responseMode":"generated"`.

## Phase 4 tools

In an environment, use **Request inspector** to enable opt-in capture, filter requests and inspect redacted previews. Capture is memory-only; do not use real data.

**Mock authentication** lets you create synthetic users, reserve /auth/login, /auth/refresh, /auth/me and /auth/logout, and protect path prefixes with role/permission policies. This is not administrator login or an identity provider. The [bilingual guides](user-guide/en.md) show the full login and refresh flow.

In **Projects → Import and export**, download a versioned JSON bundle, optionally with current records, or import into a new project slug. OpenAPI 3.0/3.1 JSON import supports literal methods/paths and response examples; no network access or reference resolution. Managed secrets and traffic are omitted. Maximum bundle size is 240 KiB.

## Phase 5 advanced mocks

- Use /users/:id as an endpoint path. Select **Request template** and set response {"id":{"$request":"params.id"}}. Exact routes win; equally shaped parameter routes in one environment/method are rejected.
- Select **Generated JSON → Visual generator and schema** to build fields, preview/copy their structural JSON Schema and apply the generator template.
- In **Response sequence**, configure ordered JSON steps with HTTP status and response; choose hold-last or cycle and reset from the endpoint row. Cursor is persisted per endpoint.
- **Import and export → Postman v2.1 JSON** imports stored response examples into a new project. No scripts, variables, credentials or remote calls.
- **Outbound API tools** allows narrowly scoped fallback and manual webhook sends to exact origins approved in MOCKFORGE_OUTBOUND_ORIGINS. Empty disables egress. A runtime API key is required for the proxy; choose methods and prefixes explicitly. Never use production or untrusted origins. The mock engine and collections take priority. Outbound credentials/cookies are not forwarded; redirects are blocked.

See the [bilingual guide](user-guide/en.md) for examples, [Spanish guide](user-guide/es.md) and [Docker acceptance](phase-5-verification.md).

## Phase 6: dashboard and CLI

Open an environment → **Traffic dashboard**. Enable metrics, send runtime requests and refresh. Review totals, status, latency, method and route counts over the selected time range. Metrics are independent of the inspector and aggregate in memory (up to 24 hours, 20 recent environments); no concrete paths or message contents are collected. Restart and clear erase metrics, not SQLite mock definitions.

Run the CLI on the host using Node.js 24 (the backend may run in Docker):

```sh
node scripts/mockforge.mjs --help
node scripts/mockforge.mjs projects list
node scripts/mockforge.mjs environments list demo-store
node scripts/mockforge.mjs test GET /api/products --project demo-store --environment dev --expect-status 200 --status-only
node scripts/mockforge.mjs metrics demo-store dev --range 6h
```

With Docker Compose, the CLI is also available without Node on your host: `docker compose exec -T backend node /app/scripts/mockforge.mjs projects list`. Import/export paths refer to the container when using that command.

Use your actual namespace slugs and the appropriate process-only admin or runtime credentials. Export/import supports existing portable formats; reset requires explicit confirmation and atomically restores collection seeds and sequence cursors. See the [CLI chapter](user-guide/en.md#command-line) and [Spanish guide](user-guide/es.md) for commands, limits and CI usage. The CLI does not expose MockForge to remote hosts.


## Development and verification

```sh
pnpm typecheck
pnpm build
pnpm test
pnpm start:backend
```

To execute the Angular browser tests with isolated SQLite:

```sh
pnpm --filter @mockforge/frontend exec playwright install chromium
pnpm test:frontend
```

To also run the browser suite with login enabled, set the synthetic test-only environment variable `MOCKFORGE_E2E_ADMIN_PASSWORD` (12+ characters) before running `pnpm test:frontend`; this is not your real .env password. The default suite covers open administration.

Backend and browser tests use isolated temporary SQLite files and never reset the local database. The browser suite starts dedicated test servers on ports 32100/32101. The development server recompiles on file changes. `pnpm build` compiles the service; `pnpm start:backend` starts compiled output.

- [Phase 3B user-guide verification and manual acceptance](phase-3b-verification.md)
- [Phase 3 manual test plan](phase-3-testing.md)
- [Phase 3 verification record](phase-3-verification.md)
- [Phase 2 manual test plan](phase-2-testing.md)
- [Phase 2 verification record](phase-2-verification.md)
- [Phase 1 verification record](phase-1-verification.md)
- [Phase 1 manual test plan](phase-1-testing.md)
- [Guía de aprendizaje en español](learning/README.md)
- [Roadmap](roadmap.md)
- [Contribution workflow](../openspec/WORKFLOW.md) and [change index](../openspec/changes/INDEX.md)

```sh
pnpm dlx @fission-ai/openspec@2.4.1 schema validate mockforge-v1
pnpm dlx @fission-ai/openspec@2.4.1 validate --all --strict
```

The current release candidate (1.0.0-rc.3) was promoted to main in PR #10; further feature development is paused. Use exclusively synthetic fixture data. CI runs on pull requests targeting `main`, following the repository workflow.
