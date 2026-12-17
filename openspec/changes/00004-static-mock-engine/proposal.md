# Static mock engine

## Why
Create configurable HTTP responses and serve synthetic JSON without writing a new controller per route.

## Scope
Use management resources under /api/projects/:projectId/environments/:environmentId/endpoints and runtime /mock/:projectSlug/:environmentSlug/<literal path>. Match exact HTTP method and path; ignore query values for Phase 1. Validate JSON, status, headers and latency. No code evaluation, wildcards or stateful CRUD.

## Capabilities
Add `static-mock-engine`.

## Exclusions
No Angular, generated records, authentication, request history or production deployment.

Localization Required: No.
