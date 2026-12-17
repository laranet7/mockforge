# Architecture impact
Read local JSON only, nested folders, supported methods, literal/colon paths and examples. Never execute scripts, resolve environment/host variables, send requests or import auth. Warn on skipped requests, missing response uses null. Keep management and runtime separate; reuse NestJS, Angular and SQLite.
