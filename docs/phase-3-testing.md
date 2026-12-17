# Phase 3 manual acceptance

Start from the Phase 2 checkout and back up the existing SQLite database with the backend stopped. Install frozen dependencies, generate Prisma Client and run the additive migration before starting both servers as described in README. Test with synthetic data only.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Start backend with empty admin password and open Angular | Existing projects, endpoints and collection records remain available |
| 2 | Set a synthetic 12+ character admin password in the ignored backend .env; restart | Login screen replaces administration; GET /api/projects without cookie returns 401 |
| 3 | Sign in with a wrong password, then correct one | Invalid credentials, then workspace opens |
| 4 | Reload and sign out | Session survives reload, logout returns to sign-in |
| 5 | Sign in; create project/environment and GET /api/products | Mock runtime responds independently of admin login |
| 6 | Open Runtime access and create a named key | Key appears once; subsequent list displays prefix only |
| 7 | Enable Require API key and use Test request without key | Actual HTTP 401; admin remains signed in |
| 8 | Enter copied key under Request headers and API key | HTTP 200 |
| 9 | Call a collection GET/POST without key, then with key | 401, then normal results. No unauthorized write |
| 10 | Use a key from another environment or pass one as query | 401 |
| 11 | Revoke key and retry | 401; disabled requirement restores public mock |
| 12 | Edit endpoint: add rule matching `query: {"mode":"missing"}`, status 404 and synthetic JSON | GET with mode=missing returns 404; default GET still 200 |
| 13 | Add second rule with header `x-scenario` or POST body scalar; use the tester | First match wins; unmatched request returns default |
| 14 | Enter malformed rule or sensitive header selector | 400 and form remains open |
| 15 | Set jitter 50, fixed delay 100, failure rate 100 and failure status 504 | Actual HTTP 504 and elapsed time at least 100 ms |
| 16 | Set failure rate 0; request again | Normal response; jitter adds 0–50 ms |
| 17 | Set Generated JSON mode and response `{"id":{"$generate":"uuid"},"email":{"$generate":"email"}}` | New UUID on repeated requests, synthetic example.invalid email |
| 18 | Try unknown generator, oversized nested repeat or invalid integer bounds | 400; previously saved template unchanged |
| 19 | Switch mode to static and test with identical JSON | Literal marker object returned |
| 20 | Switch UI language and phone width | Translated labels and scroll-contained layout |

Run the backend tests with `pnpm test` and browser tests with `pnpm test:frontend` after installing Playwright Chromium. Run the browser suite again with `MOCKFORGE_E2E_ADMIN_PASSWORD` set to a synthetic string of at least 12 characters. Test credentials and temporary SQLite databases are isolated from user data. Maintainer acceptance remains pending.
