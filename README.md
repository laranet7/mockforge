<p align="center">
  <img src="docs/assets/brand.webp" alt="MockForge developer toolkit" width="240">
</p>

<h1 align="center">MockForge</h1>
<p align="center"><strong>Build realistic mock HTTP APIs before the real backend is ready.</strong></p>
<p align="center">
  <a href="README.es.md">Español</a> ·
  <a href="docs/user-guide/en.md">User guide</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <img alt="Release candidate 1.0.0-rc.3" src="https://img.shields.io/badge/version-1.0.0--rc.3-087f73">
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-339933">
  <img alt="NestJS" src="https://img.shields.io/badge/backend-NestJS-e0234e">
  <img alt="Angular" src="https://img.shields.io/badge/frontend-Angular-dd0031">
  <img alt="SQLite" src="https://img.shields.io/badge/database-SQLite-003b57">
  <img alt="Docker Compose" src="https://img.shields.io/badge/deploy-Docker%20Compose-2496ed">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-087f73"></a>
</p>

MockForge is a self-hosted, local-first developer toolkit for defining, testing and exploring HTTP mocks. Develop a frontend against synthetic responses, reproduce failure scenarios for QA, share portable mock definitions, and automate contract smoke tests without depending on an external backend.

![MockForge workspace with six configured synthetic endpoints and project/environment navigation](docs/assets/endpoints.webp)

**Current status:** 1.0.0-rc.3 is available on `main`; [PR #10](https://github.com/laranet7/mockforge/pull/10) passed GitHub Actions, including Docker smoke and persistence checks. Stable publication and manual acceptance on the maintainer's machine are separate. This is a local development tool, not a production API gateway.

## What it can do

| Capability | Use it for |
| --- | --- |
| Projects and environments | Isolate dev, QA and test mock definitions and records |
| Static and dynamic endpoints | Configure JSON, HTTP methods/statuses, headers, named path parameters, request templates and matching rules |
| Persistent collections | Test CRUD, pagination, filtering, sorting and deterministic seed resets using SQLite |
| Synthetic data and scenarios | Generate JSON visually, inspect JSON Schema shapes, simulate delay/failure and configure response sequences |
| Authentication simulation | Exercise synthetic login, refresh, roles and permission policies; separate optional administrator login and mock API keys |
| Portability and interoperability | Import/export native JSON, import supported OpenAPI and Postman collection examples |
| Outbound tools | Opt-in upstream fallback and explicit simulated webhook delivery to operator-allowlisted origins |
| Traffic and automation | Inspect requests, aggregate traffic metrics, test HTTP statuses and reset environments with a Node.js CLI |
| Learning and documentation | Bilingual in-app guide, copyable examples and isolated demo project |

### See the application

| Request tester | Traffic dashboard |
| --- | --- |
| ![Actual HTTP request tester returning a synthetic JSON country list](docs/assets/request.webp) | ![Traffic dashboard showing successful and failed synthetic requests](docs/assets/dashboard.webp) |
| Run a mock and inspect status, duration, headers and response. | Monitor real requests to the selected synthetic environment. |

| Collections | Bilingual documentation |
| --- | --- |
| ![Persistent product collection with synthetic records](docs/assets/collections.webp) | ![Spanish guide showing dynamic routes and response templates](docs/assets/guide.webp) |
| Manage generic JSON records and restore the initial dataset. | Learn each feature in English or Spanish with copyable examples. |

All screenshots are from the running application with a temporary synthetic fixture database; see [capture instructions](docs/presentation.md).

## Quick start — Docker

Prerequisite: Docker with Compose V2 and Linux containers.

```sh
git clone https://github.com/laranet7/mockforge.git
cd mockforge
git checkout main
docker compose up -d --build
docker compose ps
```

| Address | Purpose |
| --- | --- |
| <http://127.0.0.1:4200> | Web workspace |
| <http://127.0.0.1:4200/guide> | English/Spanish user documentation and demo |
| <http://127.0.0.1:4200/docs> | Swagger management API |
| <http://127.0.0.1:3000/health> | Backend liveness |

Migrations run at startup; SQLite lives in a named volume. Ordinary `docker compose down` preserves data. Never use `down -v` unless you intend to delete that volume. For optional admin credentials, backups, readiness and native setup, see [Docker and troubleshooting](docs/docker-local.md) and the [technical usage reference](docs/usage-reference.md).

### Your first mock in minutes

1. Open **Documentation → Create demo project**, or create a project with slug `demo-store` and environment `dev` in **Projects**.
2. For the manual path, open **Static endpoints → New endpoint**, configure method `GET`, path `/api/countries`, status `200` and the following JSON. The demo already includes this endpoint.

```json
[
  {"code": "CL", "name": "Chile"},
  {"code": "AR", "name": "Argentina"}
]
```

3. Copy the environment's **Runtime base URL**, append `/api/countries` and invoke it:

```sh
curl http://127.0.0.1:3000/mock/demo-store/dev/api/countries
```

Use the actual project/environment slug when the demo generates its own unique slug. The response is the configured JSON. Try changing the response or a status code and repeat without restarting.

### Automation

Use the bundled CLI inside Docker (no local Node.js required):

```sh
docker compose exec -T backend node /app/scripts/mockforge.mjs projects list
docker compose exec -T backend node /app/scripts/mockforge.mjs test GET /api/countries --project demo-store --environment dev --expect-status 200 --status-only
```

Replace the slugs with your actual project/environment; protected mocks require their separate runtime credentials. The CLI also handles import/export, metrics and explicitly confirmed reset. See [CLI documentation](docs/user-guide/en.md#command-line).

## Architecture

```mermaid
flowchart LR
  Dev["Developer / QA"] --> UI["Angular workspace"]
  UI -->|"Management /api"| BE["NestJS modular monolith"]
  Client["Client or CLI"] -->|"Mock runtime /mock"| BE
  BE --> Prisma["Prisma"]
  Prisma --> DB[("SQLite volume")]
  BE --> Mem["Bounded in-memory sessions, inspector and metrics"]
  BE -. "Opt-in allowlisted egress" .-> External["Approved upstream or webhook"]
```

Docker Compose runs Angular behind Nginx and a separate NestJS backend. Management definitions and mock runtime are separated. The database stores configurations and synthetic datasets, not a physical table for each fake endpoint. See [the architecture guide](docs/architecture.md) for deployment, module boundaries, routing precedence, data lifecycle and security assumptions.

**Stack:** Node.js 24 · TypeScript · NestJS 11 · Angular 21 · Prisma 6 · SQLite · Monaco Editor · pnpm · Docker Compose · Playwright · Jest · GitHub Actions.

## Documentation

| Audience | Reference |
| --- | --- |
| Users | [English manual](docs/user-guide/en.md) · [Manual en español](docs/user-guide/es.md) |
| Operators | [Docker local and acceptance](docs/docker-local.md) |
| Developers | [Architecture](docs/architecture.md) · [Usage and development reference](docs/usage-reference.md) · [Contributing](CONTRIBUTING.md) |
| Security | [Security policy](SECURITY.md) |
| Learners | [Guía de aprendizaje en español](docs/learning/README.md) |
| Reviewers | [Project presentation](docs/presentation.md) · [Roadmap](docs/roadmap.md) · [Changelog](CHANGELOG.md) · [Verification](docs/release-candidate.md) |
| Requirements | [OpenSpec workflow](openspec/WORKFLOW.md) · [Change index](openspec/changes/INDEX.md) |

## Development and quality

Feature work follows a public, version-controlled OpenSpec workflow: explicit scope, design, architecture/security review, implementation, tests, and human acceptance before archival. The requirements, decisions and evidence are stored alongside code in `openspec/`.

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm docs:check
pnpm typecheck
pnpm build
pnpm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for native development, browser tests and the release process.

## Security and scope

Use only synthetic fixtures. Both Compose ports are bound to loopback, administrative login is optional, and production hosting, multi-tenant isolation, real authentication and public internet exposure are out of scope. Avoid real credentials or customer data in any mock, capture, import or issue. See [SECURITY.md](SECURITY.md).

## License

MockForge source code and documentation are released under the [MIT License](LICENSE). Third-party dependencies and assets retain their respective licenses.

Built as a practical NestJS/Node.js/Angular learning project by José Lara ([laranet7](https://github.com/laranet7)).
