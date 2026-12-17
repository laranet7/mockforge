# Phase 5 verification

Scope: 00023–00029. The maintainer approved all seven specifications and explicitly authorized integration into develop after validation on 2026-12-17 (America/Santiago). Version 1.0.0-rc.2 is a development release candidate; no main promotion, tag or stable release.

## Observed tests

| Check | Outcome |
| --- | --- |
| Frozen lockfile installation; Prisma generation | Passed; no new runtime dependencies |
| Backend Jest suites | 44/44 (six suites), including legacy migration and mock behavior, route shape conflicts, exact/parameterized precedence, request template safety/output bounds, persistent sequence reset/cycle/concurrency, Postman example import, scoped proxy and webhook delivery, credentials/redirect/size/timeout checks with a synthetic localhost receiver |
| Strict backend/frontend typecheck | Passed |
| Angular/backend build | Passed |
| Chromium Playwright with admin login | 9/9 including existing documentation/navigation, visual generator/JSON Schema, parameterized response, sequence reset, Postman UI and disabled outbound UI |
| Bilingual guides and JSON snippet parity | Passed |
| OpenSpec schema and strict validation | 29/29 |
| Actual Docker build/start | Not executed; no Docker Engine in execution environment |

The security/code-quality/QA/LT review is an implementation review with observed local tests, not an independent reviewer attestation. The only outbound test destination was a controlled synthetic localhost server. No external API or webhook was contacted.

## Design and limitations

- Parameterized routes use whole-segment named parameters with URL-safe actual values. Unique normalized route shape prevents equivalent names from defining duplicate routes. Exact active method/path wins; then highest literal count with left-to-right specificity; then collection; then approved fallback. Admin/API-key and simulated-auth authorization precede routing.
- Template markers resolve explicit scalar params/query/body properties (no code evaluation, no full request objects, no headers). Named credential/prototype selectors are blocked; string and output sizes are capped. Existing generated/static marker semantics are unchanged.
- Sequence cursor is persisted per endpoint, shared by all callers/parameter values; compare-and-set prevents double increment, hold-last and cycle supported. Matching rules override sequence, simulated network errors do not advance, sequence edits/reset rewind. No arbitrary state-machine DSL; imported definitions start at step zero.
- Visual generator builds existing marker JSON and corresponding structural JSON Schema, including bounded integer and enum choices. No generic arbitrary JSON Schema importer.
- Postman v2.1 JSON imports saved JSON examples only, nested folders, literal and colon parameter paths. No script execution, authentication import, variable expansion, or upstream network call. OpenAPI import retains its previous literal-path subset.
- Outbound access requires exact origins provisioned by the local process operator. Empty allowlist disables egress. The proxy additionally requires a runtime key and explicit methods/path prefixes; local mocks/collections win, auth routes never fallback. Only JSON requests/responses within the limits, no incoming cookies/authorization/API keys forwarded, no redirect following or recursive fallback. Common credential fields are blocked but arbitrary sensitive values cannot be detected reliably. The operator must trust allowlisted origin/DNS and use synthetic data only; not a production proxy or general SSRF sandbox.
- Webhooks are explicit, manually confirmed management sends only. No automatic trigger, event signing, persistent deliveries or retries. Target config is isolated per environment and not exported. Existing project bundle import/export intentionally excludes egress config and sequence progress.

## Manual acceptance checklist (pending)

1. Back up existing local SQLite volume and pull/rebuild develop; verify migrations and existing project endpoints, collections, auth and keys.
2. Create GET /api/users/:id and request-template JSON; test /api/users/123?view=summary, an exact override and inspector variant.
3. Build 3 generated fields with the visual form; inspect/copy the schema, apply, save and call twice.
4. Add a 202 → 200 sequence, test hold/cycle/reset and persistence after container restart.
5. Import the Postman v2.1 guide sample; review warnings and confirm new project scope.
6. For outbound tests, start a synthetic receiver under your control. Explicitly set MOCKFORGE_OUTBOUND_ORIGINS, recreate the backend; create environment API key and enable the fallback only for GET /api. Confirm local override and rejected unapproved target. Manually send a configured webhook to the receiver; confirm payload and status, disable after test. Clear the allowlist if no longer required.
7. Verify guide EN/ES, stable navigation, mobile layout; record Docker acceptance, then decide on stable release and OpenSpec archival.

Production hardening, arbitrary schema import, automatic webhook delivery, dashboard and standalone CLI are outside this increment.
