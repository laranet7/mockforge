# Design

Use management resources under /api/projects/:projectId/environments/:environmentId/endpoints and runtime /mock/:projectSlug/:environmentSlug/<literal path>. Match exact HTTP method and path; ignore query values for Phase 1. Validate JSON, status, headers and latency. No code evaluation, wildcards or stateful CRUD.

MockEndpoint belongs to one environment. Unique environment, method and path. JSON response and allowed response headers stored as JSON text.

Errors use HTTP 400, 404 and 409 for invalid, absent or conflicting resources. Roll back code separately from database migrations; back up before schema changes.
