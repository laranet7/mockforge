# Architecture impact

Use Prisma schema and versioned SQLite migrations. Keep connection lifetime in an injectable provider; expose no database path in HTTP responses.

Keep Nest modules, controllers, services and repository providers separated. Use the existing process and storage.
