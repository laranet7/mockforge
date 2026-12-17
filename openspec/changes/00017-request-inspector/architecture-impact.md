# Architecture impact
Keep 200 entries per environment and 1000 globally in process memory, up to 24 hours. Omit auth-route payloads; whitelist headers; redact query values and sensitive JSON fields. Keep management and runtime separate; reuse NestJS and SQLite.
