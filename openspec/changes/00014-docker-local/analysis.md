# Functional analysis

The caller runs docker compose up -d --build. Frontend and backend are reachable only on host loopback; startup runs migrations; stopping or rebuilding does not delete the named SQLite volume. The default new database is independent from a native checkout database. Missing or invalid credentials can fail backend startup; frontend waits for backend health. Ports 4200 and 3000 must be free.
