# Phase 1 manual acceptance

## Setup

Follow the root README quick start. Open `/docs` on the localhost server. Use the Swagger **Try it out** form for each operation. Every run should use a fresh project slug, e.g. `demo-store-2`, to avoid collisions with prior tests. No production or customer data is needed.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | GET `/health` | 200, exactly `{"status":"ok"}` |
| 2 | POST `/api/projects` with `{"name":"Demo store","slug":"demo-store"}` | 201 with an ID |
| 3 | POST `/api/projects/{projectId}/environments` with `{"name":"Development","slug":"dev"}` | 201 with an environment ID |
| 4 | POST `/api/projects/{projectId}/environments/{environmentId}/endpoints` with the README example | 201 with endpoint ID |
| 5 | GET `/mock/demo-store/dev/api/products` in your browser | configured JSON, 200 and `x-mock-source: demo` |
| 6 | Repeat POST from step 4 | 409 duplicate |
| 7 | Create a second environment `qa` with the same GET path but a different response | `/mock/demo-store/qa/api/products` differs from dev |
| 8 | PATCH the development endpoint by ID with `{"statusCode":503,"response":{"message":"Service unavailable"}}` | runtime returns configured 503 |
| 9 | PATCH same endpoint with `{"enabled":false}` | runtime returns 404 |
| 10 | PATCH same endpoint with `{"enabled":true,"statusCode":200,"response":[{"id":2}]}` | runtime returns updated JSON |
| 11 | Stop and restart backend | data and responses unchanged |
| 12 | DELETE the project while environments remain | 409, no data lost |
| 13 | DELETE endpoint, then environment, then project (remove any other children first) | 204 each; runtime 404 |
| 14 | POST an invalid definition, e.g. method `TRACE` | 400, no row inserted |

The configured delay is observable via a client timing tab. `pnpm test` exercises these contracts against a temporary database. User acceptance remains pending until the maintainer tests the phase.
