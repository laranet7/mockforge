# Local testing images. Production image minimization and hardening remain Phase 4.
FROM node:24-bookworm-slim AS workspace
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global pnpm@11.25.0 --no-audit --no-fund
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
COPY scripts/mockforge.mjs scripts/mockforge.mjs
RUN pnpm install --frozen-lockfile
# Copy only the source and configuration needed to build (never local databases).
COPY apps/backend/prisma/schema.prisma apps/backend/prisma/schema.prisma
COPY apps/backend/prisma/migrations/ apps/backend/prisma/migrations/
COPY apps/backend/src/ apps/backend/src/
COPY apps/backend/scripts/ apps/backend/scripts/
COPY apps/backend/tsconfig.json apps/backend/tsconfig.build.json apps/backend/
COPY apps/frontend/src/ apps/frontend/src/
COPY apps/frontend/angular.json apps/frontend/tsconfig.json apps/frontend/tsconfig.app.json apps/frontend/tsconfig.worker.json apps/frontend/

FROM workspace AS backend
RUN pnpm db:generate && pnpm --filter @mockforge/backend build \
    && mkdir -p /data && chown node:node /data
WORKDIR /app/apps/backend
ENV NODE_ENV=production
ENV DATABASE_URL=file:/data/mockforge.db
ENV PORT=3000
ENV MOCKFORGE_BIND_HOST=0.0.0.0
EXPOSE 3000
USER node
CMD ["sh", "-c", "node scripts/migrate.cjs && exec node dist/main.js"]

FROM workspace AS frontend-build
RUN pnpm --filter @mockforge/frontend build

FROM nginx:stable-alpine AS frontend
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/apps/frontend/dist/frontend/browser/ /usr/share/nginx/html/
EXPOSE 8080
