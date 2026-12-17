# Design

Use Angular forms and HttpClient for existing management contracts; the editor validates JSON without executing it. Display loading/errors/empty states, search, edit/delete confirmation and a request preview containing status, response and latency.

No schema change; existing SQLite persistence, parent deletion restrictions and uniqueness remain.

Use 400 for invalid data, 404 for missing resources, 409 for conflicts, 405 for unsupported runtime methods. Preserve Phase 1 behavior. Back up the SQLite database before migration.
