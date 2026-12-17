# Architecture impact
Persist settings and salted password digests; bounded in-memory sessions; separate from admin and API keys; reserve /auth routes when enabled. No OAuth provider or real identity. Keep management and runtime separate; reuse NestJS and SQLite.
