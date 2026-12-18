# Architecture

[Project overview](../README.md) · [Technical usage reference](usage-reference.md) · [Security policy](../SECURITY.md)

This describes the implemented **1.0.0-rc.3** architecture. MockForge is a local-first modular monolith with a separate Angular management UI. It is not intended as a production API gateway, identity provider, distributed multi-tenant service or public hosting platform.

## Deployment and boundaries

```mermaid
flowchart LR
  Browser["Browser · Angular user"] -->|"127.0.0.1:4200"| Nginx
  Client["Mock consumer / Node CLI"] -->|"127.0.0.1:3000"| Backend
  subgraph Compose["Docker Compose local workspace"]
    Nginx["Nginx :8080 · Angular static assets"] -->|"Management, runtime, Swagger, health"| Backend
    Backend["Node.js 24 / NestJS :3000"] --> Prisma["Prisma 6"]
    Prisma --> DB[("mockforge_data · /data/mockforge.db")]
    Backend --> Mem["Process memory · sessions · inspector · metrics"]
  end
  Backend -. "Explicit allowlisted outbound" .-> External["Approved synthetic upstream / webhook"]
```

- The host publishes ports 4200 and 3000 on 127.0.0.1 only. Nginx serves the Angular SPA and forwards approved routes; the backend validates localhost hostnames. Native development uses an Angular proxy instead of Nginx.
- NestJS is one process using Express and global JSON/body validation, input DTO validation and error filters.
- Database migrations are applied before backend startup. Readiness checks SQLite; liveness checks the process.
- Compose uses a named SQLite volume. The backend and frontend can restart independently; process-memory observations and sessions are lost when the backend restarts.

Implementation: [compose.yaml](../compose.yaml), [Dockerfile](../Dockerfile), [nginx.conf](../docker/nginx.conf), [main.ts](../apps/backend/src/main.ts), [configure-app.ts](../apps/backend/src/configure-app.ts).

## Modular backend

```mermaid
flowchart TB
  UI["Angular / Swagger / CLI"] --> A["Management API /api"]
  C["HTTP mock client"] --> R["Mock runtime /mock"]
  A --> Auth["Optional administrator guard"]
  Auth --> P["Projects & environments"]
  Auth --> M["Endpoint definitions / collections"]
  Auth --> T["Inspector, synthetic auth, portability"]
  Auth --> O["Proxy, webhooks, metrics, reset"]
  R --> Gate["Environment-scoped runtime API-key access"]
  Gate --> D["Runtime dispatch"]
  D --> Syn["Synthetic authentication"]
  D --> Resp["Mock response selection"]
  D --> CRUD["Collection CRUD"]
  D --> Fallback["Optional upstream fallback"]
  P --> Store["Prisma / SQLite"]
  M --> Store
  T --> Store
  O --> Store
  Syn --> Store
  Resp --> Store
  CRUD --> Store
  D -. "Opt-in observations" .-> Memory["Inspector and metric buffers"]
```

| Responsibility | Source |
| --- | --- |
| Composition and global validation | [AppModule](../apps/backend/src/app.module.ts), [configureApp](../apps/backend/src/configure-app.ts) |
| Projects and environments | [projects](../apps/backend/src/projects), [environments](../apps/backend/src/environments) |
| Definitions, route matching, generators and network outcomes | [mocks](../apps/backend/src/mocks), [phase-five](../apps/backend/src/phase-five) |
| Generic persistent collections | [collections](../apps/backend/src/collections) |
| Administrative session and separate mock API keys | [auth](../apps/backend/src/auth), [runtime-access](../apps/backend/src/runtime-access) |
| Inspector, synthetic authentication and project portability | [phase-four](../apps/backend/src/phase-four) |
| Named parameters, request templates, allowlisted outbound delivery | [phase-five](../apps/backend/src/phase-five) |
| Traffic aggregates and environment reset | [phase-six](../apps/backend/src/phase-six) |
| Synthetic example creation | [demo](../apps/backend/src/demo) |
| Database client and entity schema | [database](../apps/backend/src/database), [Prisma schema](../apps/backend/prisma/schema.prisma) |
| Web workspace and guide | [Angular app](../apps/frontend/src/app) |
| Node CLI | [mockforge.mjs](../scripts/mockforge.mjs) |

## Runtime routing

The runtime namespace is `/mock/{projectSlug}/{environmentSlug}/<path>`; administrative APIs use database IDs under `/api/projects/:projectId/environments/:environmentId`. A mock client never needs the administrator cookie.

```mermaid
flowchart TD
  Begin["HTTP mock request"] --> Resolve["Resolve namespace; attach opt-in observers"]
  Resolve --> Key{"API key valid or not required?"}
  Key -->|No| Deny["401"]
  Key -->|Yes| Auth["Simulated auth routes and policies"]
  Auth -->|Handled or denied| Result["HTTP response or error"]
  Auth -->|Continue| Exact{"Enabled exact or dynamic endpoint?"}
  Exact -->|Yes| Net["Network outcome: delay / failure"]
  Net -->|Failure| Result
  Net -->|Normal| Variant["First matching rule, else sequence step, else default"]
  Variant --> Payload["Static, generated or request-template JSON"]
  Payload --> Result
  Exact -->|No| Collection{"Matching collection?"}
  Collection -->|Yes| Records["Scoped record CRUD or method error"]
  Records --> Result
  Collection -->|No| Proxy{"Authorized selective upstream fallback?"}
  Proxy -->|Yes| Result
  Proxy -->|No| NotFound["404"]
  Deny --> Finish["Completed response updates opted-in buffers"]
  NotFound --> Finish
  Result --> Finish
```

Exact enabled definitions have priority over parameterized matches, then collection paths, then the opt-in fallback. Simulated authentication is evaluated before mock resolution. Network outcomes precede matching rules and sequences; a matching rule wins over a response sequence. Templates are bounded data with explicit markers, not JavaScript to execute. Unmatched routes return an HTTP error unless an operator-authorized fallback applies. See [runtime controller](../apps/backend/src/mocks/mock-runtime.controller.ts) and the [user guide](user-guide/en.md).

## Persistent model

```mermaid
erDiagram
  Project ||--o{ Environment : contains
  Environment ||--o{ MockEndpoint : defines
  Environment ||--o{ Collection : contains
  Collection ||--o{ MockRecord : holds
  Environment ||--o{ MockApiKey : authorizes
  Environment ||--o{ MockUser : simulates
  Environment ||--o{ MockWebhook : configures
```

The database does not create a physical table for every generated endpoint. A generic collection stores its initial JSON dataset and generic records. Project slugs are unique; environment slugs are unique within a project. Definitions, rules, response sequences and their cursors, records, settings and webhook definitions persist. API keys store digests and synthetic users store password hashes, not plaintext. The opt-in flags persist; observations are process-local.

| Data | Lifecycle |
| --- | --- |
| Project/environment configuration and mock definitions | SQLite; persisted through ordinary Docker restarts |
| Collection seed and mutable records | SQLite; reset restores seed, with environment reset also resetting sequence cursors in one transaction |
| Admin and simulated-auth sessions | In memory; expire, invalidated by backend restart |
| Request inspector | Opt-in; bounded memory, up to 200 per environment and 1,000 globally, 24-hour window; raw path and optional redacted bounded previews, never use real data |
| Traffic dashboard | Separate opt-in; metadata-only five-minute buckets, up to 24 hours, 20 recent environments, 25 route labels per bucket; no concrete runtime paths, credentials, headers, query values or bodies |
| Import/export | Versioned native bundles; supported JSON examples from Postman or OpenAPI; managed access secrets, outbound settings and traffic history are not portable |

Review the authoritative [Prisma schema](../apps/backend/prisma/schema.prisma), [inspector](../apps/backend/src/phase-four/inspector.ts), [metrics](../apps/backend/src/phase-six/metrics.ts), and [reset service](../apps/backend/src/phase-six/environment-reset.ts). Explicit reset is destructive to current records; double-check the selected environment.

## Design rationale and limitations

- **NestJS modular monolith:** clear controller/service/repository responsibilities and dependency injection without introducing distributed infrastructure for a local tool.
- **Angular:** typed reactive administration, reusable dialogs, Monaco JSON editor, route-stable bilingual guide and request tester.
- **SQLite/Prisma:** simple local state, additive migrations and transactional reset without requiring an external database.
- **Process-local telemetry:** bounded, opt-in diagnostics, not durable monitoring or analytics; inspector redaction is not a guarantee against sensitive content.
- **Security boundaries:** admin cookie and runtime API key are separate; mocked application authentication is not real user authentication. HTTP loopback and optional administrator login are not enterprise security.
- **Outbound isolation:** operator explicitly provisions allowed origins; request targets are bounded, redirects blocked, client authorization headers are not forwarded, and webhook delivery is manual. This is a synthetic local tool, not a general-purpose proxy.
- **Trade-offs:** one backend process, no distributed state coordination, no hosted tenant accounts, no production capacity claim or service-level objective. PostgreSQL, Redis, services and background queues are deliberately deferred until real requirements justify them.

## Quality and change process

Jest covers backend integration; Node's test runner covers CLI controls; Playwright exercises Angular with synthetic and isolated SQLite data. CI runs typecheck, build, docs parity, browser tests with login off/on, strict OpenSpec validation, Compose smoke and persistence when a PR targets main. See [verification](release-candidate.md), the [OpenSpec workflow](../openspec/WORKFLOW.md), and [contribution instructions](../CONTRIBUTING.md).
