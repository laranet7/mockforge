# Database impact
DBA Required: Yes. Persist settings and salted password digests; bounded in-memory sessions; separate from admin and API keys; reserve /auth routes when enabled. No OAuth provider or real identity. Review migrations and transaction boundaries; preserve prior data.
