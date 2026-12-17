# Design

One multi-stage Dockerfile, Docker build context ignore rules, Compose service definitions, Nginx configuration and example root .env. Backend starts as non-root, applies idempotent migrations, then executes compiled application; frontend waits for healthy backend. Health checks use the real listener. Direct host port 3000 supports Postman and external local clients. Docs are proxied for same-origin login. No schema change.
