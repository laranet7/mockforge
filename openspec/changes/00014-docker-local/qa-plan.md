# QA plan

- Docker compose config validates and reveals host loopback publishing, named volume, healthy-start dependency and neutral default credentials.
- Build both images, health checks pass, Angular and Swagger load, API creates and lists a synthetic project.
- Restart backend and confirm data retained. Validate hostile Host and Origin rejected.
- Verify native install, typecheck/build, backend regression and practical manual instructions. If Docker is unavailable, record the limitation and leave container execution unverified.

## Observed

Strict build, 29 backend tests, 5 browser tests, compiled backend migration/restart with container bind and static config review passed. Docker Engine unavailable; actual Compose build, Nginx and named-volume persistence are unverified. See [verification record](../../../docs/docker-local-verification.md).
