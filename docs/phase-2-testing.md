# Phase 2 manual acceptance

Follow the README quick start. Keep the backend and Angular development commands running in two terminals. Open http://127.0.0.1:4200. Use exclusively synthetic data. SQLite migrations add collections and records without resetting earlier mocks. Back up your existing database before migrating.

## Angular administration

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Open the app, create a project "Demo catalog" (slug demo-catalog), then a dev environment | Both names appear; the environment opens |
| 2 | Create a GET static endpoint /api/status with response `{"ok":true}` | Endpoint list shows GET, 200, enabled |
| 3 | Test it in the UI | HTTP 200, JSON and elapsed time appear |
| 4 | Edit status to 503 and test again | Actual HTTP 503 displayed with configured JSON |
| 5 | Enter malformed JSON in Monaco | Save remains in the form and reports the error |
| 6 | Disable the definition, test, enable again | 404 while disabled, original response when enabled |
| 7 | Create separate QA environment, reuse same path with different JSON | Responses stay isolated |
| 8 | Switch EN to ES and reload | Spanish labels persist; endpoint paths and JSON unchanged |
| 9 | Try deleting an environment that contains mocks | Conflict shown; no data removed |

## Stateful collection

Create a collection in the dev environment, name Products, base path /api/products, initial records `[{"id":1,"name":"Notebook","price":100},{"id":2,"name":"Monitor","price":50}]`. Runtime base is `http://127.0.0.1:3000/mock/demo-catalog/dev`.

| Step | Action | Expected result |
| --- | --- | --- |
| 10 | Open Records and inspect the two seed records | Two current and initial records |
| 11 | Test GET /api/products | Two JSON objects, status 200 and pagination headers |
| 12 | Test POST /api/products with `{"name":"Keyboard","price":25}` | 201, generated ID, Location header, 3 current records |
| 13 | Test PATCH /api/products/1 with `{"price":75}` | Existing name and ID retained, price changed |
| 14 | Test PUT /api/products/1 with `{"name":"Updated"}` | Record replaced, ID preserved, price removed |
| 15 | Test GET /api/products?page=1&pageSize=1&sort=price&order=desc | Array with one record, total header 3 |
| 16 | Search for "Monitor" in the records list | Only matching record appears |
| 17 | Edit or delete one record using management controls | Updated records persist |
| 18 | Stop/restart backend, refresh Angular | Current records and static mocks persist |
| 19 | Click Reset and confirm | Exactly the two original records restored |
| 20 | Create static GET /api/products/1 with custom JSON | Static definition overrides that exact GET only |
| 21 | Disable the static override | Collection GET responds again |
| 22 | Delete collection and confirm | Collection and its records removed, other resources preserved |
| 23 | Resize browser to phone width | Navigation and forms adapt; wide tables scroll within panels |

Optional: run the automated browser test suite after installing Playwright Chromium using the README commands. Check actual HTTP results for your own use cases. The maintainer's acceptance is still pending.
