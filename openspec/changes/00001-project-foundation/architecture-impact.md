# Architecture impact

Use a NestJS module and controller under apps/backend. Keep the liveness contract separate from future management routes and public mock paths. Defer apps/frontend, shared packages and Prisma until a consumer exists. An independent health microservice would test the wrong process.
