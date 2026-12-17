# Design

The local Angular dev server proxies /api, /mock and /health to the NestJS loopback listener. Keep management routes in Angular; no new public service or authentication. Use English/Spanish UI language with preference stored locally.

No schema change.

Use 400 for invalid data, 404 for missing resources, 409 for conflicts, 405 for unsupported runtime methods. Preserve Phase 1 behavior. Back up the SQLite database before migration.
