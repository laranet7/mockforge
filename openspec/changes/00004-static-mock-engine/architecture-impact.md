# Architecture impact

Use management resources under /api/projects/:projectId/environments/:environmentId/endpoints and runtime /mock/:projectSlug/:environmentSlug/<literal path>. Match exact HTTP method and path; ignore query values for Phase 1. Validate JSON, status, headers and latency. No code evaluation, wildcards or stateful CRUD.

Keep Nest modules, controllers, services and repository providers separated. Use the existing process and storage.
