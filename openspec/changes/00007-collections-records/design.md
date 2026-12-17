# Design

Collection is bound to one environment, has literal basePath and name; record IDs are URL-safe strings or safe integers and immutable. Each row holds JSON object data. Seed snapshot immutable after creation. Explicit deletion of a collection removes only its owned records. Confirm delete/reset in Angular and run them atomically.

Add Collection and MockRecord tables, seed JSON text, unique environment/basePath and collection/recordKey; foreign keys restrict environment deletion and cascade only owned records when explicitly deleting a collection. Limit 1000 records, 16 KiB/record.

Use 400 for invalid data, 404 for missing resources, 409 for conflicts, 405 for unsupported runtime methods. Preserve Phase 1 behavior. Back up the SQLite database before migration.
