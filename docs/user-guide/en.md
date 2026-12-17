# MockForge user guide

[Español](es.md)

<!-- Generated from apps/frontend/src/app/guide-content.ts; edit the source and run pnpm docs:generate. -->

The application includes the same guide at http://127.0.0.1:4200/guide. In the app, use **Create demo project** to load the example resources in a fresh namespace. These offline snippets assume the manual project and environment documented below.

- [Getting started](#getting-started)
- [Projects & environments](#projects-environments)
- [Static endpoints](#static-endpoints)
- [Collections & CRUD](#collections)
- [Generated JSON](#generated-json)
- [Matching rules](#matching-rules)
- [Network simulation](#network-simulation)
- [Authentication & API keys](#runtime-access)
- [Request inspector](#request-inspector)
- [Mock authentication](#mock-authentication)
- [Project import & export](#portability)
- [Client integration](#integration)
- [Local setup & troubleshooting](#local-setup)

<a id="getting-started"></a>
## Getting started

Create your first mock API in minutes.

MockForge simulates HTTP APIs while a real backend is unavailable. A project groups a product or system; an environment isolates its mock URLs and data. The management UI runs on port 4200; mock requests go to port 3000. No real customer data is needed.

1. Open Projects → New project. Name it Demo store and set the slug to demo-store; save.
2. Select the project → New environment. Name it Development, use slug dev, then save and open it.
3. The workspace shows Static endpoints, Collections and Runtime access. Use the following chapters to create and test resources; or select Create demo project in the in-app documentation.

> **Keep in mind:** Manual examples assume demo-store/dev. In the app, after loading the example project, the guide commands use its actual unique URL. In the Markdown guide, or when using a different project or environment, replace the example base URL with the workspace’s Runtime base URL. The demo already contains the example resources; edit or test them rather than creating duplicates.

**Runtime base URL**

```text
http://127.0.0.1:3000/mock/demo-store/dev
```

<a id="projects-environments"></a>
## Projects & environments

Keep development, QA and test data separate.

Project and environment slugs form part of each mock URL. Slugs are identifiers, not database IDs: use lowercase letters, numbers and single hyphens. The same API path can exist in different environments with independent responses, records and access settings.

1. Navigate to Projects, select Demo store and create a second environment named QA with identifier qa.
2. Open QA and create GET /api/countries with HTTP 200, response [{"code":"UY","name":"Uruguay"}] and Enabled on. Save it.
3. After completing the Static endpoints chapter in Development (or loading the demo), test the same path in Development and QA. Each base URL selects its own response. Copy the Runtime base URL shown in each workspace.

**Development example (after creating the countries endpoint)**

```text
http://127.0.0.1:3000/mock/demo-store/dev/api/countries
```

**QA example (after creating the QA environment and endpoint)**

```text
http://127.0.0.1:3000/mock/demo-store/qa/api/countries
```

> **Keep in mind:** The built-in demo only creates dev. Create qa yourself for this exercise. Renaming a slug changes its runtime URL; change clients accordingly. Nonempty projects and environments cannot be deleted until their children are removed.

<a id="static-endpoints"></a>
## Static endpoints

Return a fixed JSON payload, status and headers.

A static mock answers a specific HTTP method and exact path. It does not change stored data, even for POST or DELETE. Use it for catalogs, fixed responses and error scenarios.

1. In an open environment, select Static endpoints → New endpoint.
2. Name: List countries; Method: GET; Path: /api/countries; HTTP status: 200; Delay: 0; Enabled: on.
3. In Response, select Static JSON, paste the array below into Response JSON, and leave response headers as {}. Save.
4. Click Test → Send request, or run the curl command. Expect HTTP 200 and the configured array.

**Response JSON**

```json
[
  {
    "code": "CL",
    "name": "Chile"
  },
  {
    "code": "AR",
    "name": "Argentina"
  }
]
```

**Read the country catalog**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Keep in mind:** Paths are case-sensitive and literal, without trailing slash or route parameters. For a 204, 205 or 304 response, set JSON to null. Exact enabled static endpoints take precedence over collection routes.

<a id="collections"></a>
## Collections & CRUD

Create, list, update and reset persistent records.

Collections are generic JSON data stored in SQLite. MockForge exposes five HTTP methods without creating a physical database table per collection. IDs must be URL-safe strings or safe integers; omit an ID to generate one.

1. Select Collections → New collection. Name it Products; Base path: /api/products; Enabled: on.
2. Paste Initial records below and save. Use Records to view or edit data, and Test to make an actual HTTP request.
3. Run GET, then choose one POST example for your shell to add a product; PATCH changes fields, PUT replaces fields while preserving id, and DELETE removes a record. GET after DELETE returns 404.

**Initial records**

```json
[
  {
    "id": 1,
    "name": "Demo notebook",
    "price": 90,
    "category": "Tech"
  },
  {
    "id": 2,
    "name": "Demo monitor",
    "price": 40,
    "category": "Tech"
  }
]
```

**List and filter (HTTP 200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/products?page=1&pageSize=10&sort=price&order=desc&filter.category=Tech"
```

**POST request body**

```json
{
  "id": 3,
  "name": "Demo keyboard",
  "price": 25,
  "category": "Tech"
}
```

**Create (201); Windows PowerShell**

```powershell
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products" -ContentType "application/json" -Body '{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}'
```

**Create (201); Bash / macOS / Linux**

```bash
curl -i -X POST -H "Content-Type: application/json" -d '{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products"
```

**Read one (200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Update price (200)**

```powershell
Invoke-RestMethod -Method Patch -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3" -ContentType "application/json" -Body '{"price":30}'
```

**Update price (200); Bash**

```bash
curl -i -X PATCH -H "Content-Type: application/json" -d '{"price":30}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Replace (200)**

```powershell
Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3" -ContentType "application/json" -Body '{"name":"Demo keyboard","price":30,"category":"Tech"}'
```

**Replace (200); Bash**

```bash
curl -i -X PUT -H "Content-Type: application/json" -d '{"name":"Demo keyboard","price":30,"category":"Tech"}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Delete (204)**

```bash
curl.exe -i -X DELETE "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

> **Keep in mind:** Reset restores only the original seed and removes subsequent records; it asks for confirmation. Normal Docker down and rebuild preserve the SQLite volume. Limits: 1,000 records per collection, 16 KiB each; list page size up to 100.

<a id="generated-json"></a>
## Generated JSON

Return fresh synthetic fixtures each time.

1. Create a GET static endpoint named Generate customers, path /api/customers, status 200, enabled.
2. Select Response → Generated JSON and paste the template. Save, then test twice. IDs and synthetic emails can change between requests.

**Generated JSON template**

```json
{
  "$generate": "repeat",
  "count": 3,
  "template": {
    "id": {
      "$generate": "uuid"
    },
    "name": {
      "$generate": "name"
    },
    "email": {
      "$generate": "email"
    }
  }
}
```

**Generate customers**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/customers"
```

**Other generator objects (usable as fields)**

```json
{
  "price": {
    "$generate": "integer",
    "min": 10,
    "max": 100
  },
  "active": {
    "$generate": "boolean"
  },
  "type": {
    "$generate": "choice",
    "values": [
      "A",
      "B"
    ]
  },
  "createdAt": {
    "$generate": "timestamp"
  }
}
```

> **Keep in mind:** The generator expands explicit JSON markers only; it does not execute JavaScript. Emails use example.invalid. Repeat and choice allow 1–100 elements; templates and expanded responses are limited to 128 KiB.

<a id="matching-rules"></a>
## Matching rules

Select a response based on the request.

1. Create GET /api/availability, name Check availability, status 200 and static response {"available":true}.
2. Open Matching rules, paste the JSON array below, then save. The first matching rule wins; if none matches, the default response is used.

**Rules JSON array**

```json
[
  {
    "when": {
      "query": {
        "state": "missing"
      }
    },
    "statusCode": 404,
    "response": {
      "message": "Not found"
    }
  }
]
```

**Default response (200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/availability"
```

**Matching response (404)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/availability?state=missing"
```

**Alternative rule for a POST endpoint**

```json
[
  {
    "when": {
      "headers": {
        "x-scenario": "error"
      },
      "body": {
        "active": false
      }
    },
    "statusCode": 422,
    "response": {
      "message": "Synthetic validation failure"
    }
  }
]
```

> **Keep in mind:** Up to ten rules. Every condition within a rule must match. Query and header values compare exact strings; header names are case-insensitive. Body conditions are top-level JSON scalars. Use only supported non-sensitive x-* headers; no regex or executable conditions.

<a id="network-simulation"></a>
## Network simulation

Test latency and service failures safely.

1. Create GET /api/slow, name Slow service, status 200, static response {"ok":true}, delay 300 ms.
2. In Network simulation set Jitter to 200 ms, Failure rate to 0%, and Failure status to 503. Save and test: normal responses take approximately 300–500 ms plus overhead.
3. Edit, set Failure rate to 100%, save and test. Expect HTTP 503 every time. Restore 0% after the exercise.

**Show HTTP status and total request time**

```bash
curl.exe -i -w "\n%{time_total}s\n" "http://127.0.0.1:3000/mock/demo-store/dev/api/slow"
```

> **Keep in mind:** Fixed delay plus jitter cannot exceed 5 seconds. Use 503 or 504 for synthetic faults. Simulation applies to static endpoints, including generated and matched responses, not collection CRUD.

<a id="runtime-access"></a>
## Authentication & API keys

Separate administrator login from runtime access.

The optional administrator login protects the management interface and /api operations. Runtime keys protect the /mock routes of one environment; these controls are independent. The application is for localhost only, not public deployment.

1. In Runtime access, click New API key, give it a name, create it and copy the value once. Keep it in a safe local place.
2. Enable Require API key. Requests without a valid key return 401. Use the request tester’s API key field or send X-Mock-Api-Key in your HTTP client.
3. Revoke the key or disable the requirement when you are done. A required environment without keys rejects all runtime requests.

**Use your own key (replace placeholder locally)**

```bash
curl.exe -i -H "X-Mock-Api-Key: YOUR_LOCAL_KEY" "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Keep in mind:** Never commit or paste actual keys into shared documentation, URLs or logs. The demo does not enable keys or create any credentials. For Docker admin login, see Local setup.

<a id="request-inspector"></a>
## Request inspector

Inspect recent mock traffic and response selection.

1. Open an environment and select Request inspector. Enable capture and save. For synthetic payloads only, optionally enable JSON previews.
2. Send a request to an existing mock; then return to the inspector and press Refresh. Filter by method, path or exact HTTP status; expand Details to see the recorded metadata.
3. Use Clear history to remove captured rows for this environment; disabling capture or body previews also clears history.

**Send a sample request**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Keep in mind:** Memory-only history: at most 200 requests per environment, 1000 globally, 24 hours. Restart clears it. Only selected headers and query names are recorded. Credential-like JSON fields are redacted, but arbitrary sensitive text cannot be reliably detected. Authentication bodies are never captured. Use synthetic data only.

<a id="mock-authentication"></a>
## Mock authentication

Exercise login, tokens, role checks and logout.

This feature simulates the authentication of your application. It is independent of the MockForge administrator login. If the environment requires an API key, clients must still send X-Mock-Api-Key on every mock route, including login and refresh.

1. Open Mock authentication in your environment. Enable the engine, choose a token lifetime, paste the policy below and save. /auth/* is reserved while enabled.
2. Create the synthetic user demo.reader with password synthetic-password, role reader and permission products.read. Use a product collection from the demo or create GET /api/products.
3. Run the PowerShell example, then try the protected route without a token (401), with a user missing the role or permission (403), or after logout (401). Blocking or deleting a user revokes their sessions.

**Protected paths**

```json
[
  {
    "path": "/api/products",
    "roles": [
      "reader"
    ],
    "permissions": [
      "products.read"
    ]
  }
]
```

**Login, call a protected API, refresh, logout**

```powershell
$base = "http://127.0.0.1:3000/mock/demo-store/dev"
$session = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" -Body (@{username="demo.reader";password="synthetic-password"} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($session.accessToken)"}
Invoke-RestMethod -Uri "$base/auth/me" -Headers $headers
Invoke-RestMethod -Uri "$base/api/products" -Headers $headers
$session = Invoke-RestMethod -Method Post -Uri "$base/auth/refresh" -ContentType "application/json" -Body (@{refreshToken=$session.refreshToken} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($session.accessToken)"}
Invoke-RestMethod -Method Post -Uri "$base/auth/logout" -Headers $headers
```

> **Keep in mind:** The engine uses signed synthetic JWT access tokens and rotating opaque refresh tokens. The longest policy path prefix wins; any listed role and all listed permissions are required. Empty lists require only authentication. Sessions expire after 24 hours, are limited to 1000 globally, and are invalidated on server restart. Password hashes persist; credentials and JWTs are not production identities.

<a id="portability"></a>
## Project import & export

Share a reusable project or create mocks from OpenAPI.

1. Go to Projects and select a project. Open Import and export and choose Download JSON. Include current collection records only if you need them; otherwise imported collections start from their initial snapshot.
2. Choose MockForge JSON, select the file, enter a new unused slug, optionally a new name, and click Import. Verify the new environment and its runtime URL.
3. For OpenAPI, select OpenAPI 3 JSON, enter a project name and slug, paste the example below and click Import. Open the new Development environment and test GET /api/products.

**OpenAPI sample**

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Synthetic products",
    "version": "1.0.0"
  },
  "paths": {
    "/api/products": {
      "get": {
        "responses": {
          "200": {
            "description": "OK",
            "content": {
              "application/json": {
                "example": [
                  {
                    "id": 1,
                    "name": "Demo notebook"
                  }
                ]
              }
            }
          }
        }
      }
    }
  }
}
```

> **Keep in mind:** JSON only, up to 240 KiB. Import never overwrites a project. Managed credentials, mock auth settings/users, keys and inspector history are excluded. Review custom payloads before sharing. OpenAPI 3.0/3.1 imports supported literal GET/POST/PUT/PATCH/DELETE paths and successful response examples; unsupported methods, parameterized paths and referenced operations are skipped. No external access or reference resolution. Without an example the generated default is null.

<a id="integration"></a>
## Client integration

Consume mock endpoints from Angular, Vue, Node, .NET or Java.

Use your application’s configurable API base URL. Replace it with the mock base while developing, then point it to the real backend when ready. Preserve paths, methods and payload contracts. For a browser running on a different origin, configure CORS_ORIGINS on the backend (and add it to the backend service environment in compose.yaml for Docker); native clients do not need browser CORS. Keep requests on localhost.

**Angular — HttpClient (inject in a service)**

```ts
import { inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
const http = inject(HttpClient);
const products$ = http.get("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
```

**Vue or Node.js — fetch**

```js
const response = await fetch("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
if (!response.ok) throw new Error(String(response.status));
const products = await response.json();
```

**.NET — HttpClient**

```csharp
using var client = new HttpClient();
var json = await client.GetStringAsync("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
```

**Java — HttpClient**

```java
var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:3000/mock/demo-store/dev/api/products")).GET().build();
var response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());
```

> **Keep in mind:** The snippets assume Java 11+ imports and Angular HttpClient providers are configured in the consuming project. For protected environments, add your API-key header locally rather than embedding it in source. MockForge’s API documentation describes management routes; runtime routes are generated by your definitions.

<a id="local-setup"></a>
## Local setup & troubleshooting

Run with Docker, keep data and diagnose common errors.

1. Install Docker Desktop with Linux containers or Docker Engine with Compose V2. Clone the repository, switch to develop for development builds, and run the commands from its root.
2. Open http://127.0.0.1:4200. Health is at http://127.0.0.1:3000/health. No separate database server or host Node.js installation is required.

**Start and check containers**

```sh
docker compose up -d --build
docker compose ps
```

Optional login: copy the root .env.example to .env and set MOCKFORGE_ADMIN_USERNAME and MOCKFORGE_ADMIN_PASSWORD. Leave the password empty to disable login; otherwise use 12–256 characters. Recreate containers after changing configuration. A shell environment variable can override .env.

**Recreate / inspect startup logs**

```sh
docker compose up -d --force-recreate
docker compose logs --tail=100 backend
```

404: verify project/environment slugs, exact path, method and Enabled. 401: check login for management or the environment key for runtime. 409: check a duplicate path, slug or record ID. 415: set application/json for a management write. Unavailable: check Docker health and free ports 3000/4200.

> **Keep in mind:** docker compose down stops containers but preserves the named SQLite volume. Never use down -v unless you intentionally want to delete the data. Do not expose the service to a LAN or internet. Curl examples use curl.exe for Windows PowerShell; on macOS/Linux replace curl.exe with curl. PowerShell mutation examples use Invoke-RestMethod.
