# Design

Use Prisma schema and versioned SQLite migrations. Keep connection lifetime in an injectable provider; expose no database path in HTTP responses.

SQLite file and migration history; no catalog tables until collections are approved. Use a separate temporary database for tests.

Errors use HTTP 400, 404 and 409 for invalid, absent or conflicting resources. Roll back code separately from database migrations; back up before schema changes.
