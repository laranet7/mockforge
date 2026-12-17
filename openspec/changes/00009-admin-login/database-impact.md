# Database impact

DBA Required: No. In-memory sessions expire after eight hours and restart invalidates sessions. No user table or third-party identity provider; configured password stays outside the repository. Back up SQLite before additive migration.
