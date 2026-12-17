# Command-line automation

## Why
Improve practical mock workflows and NestJS/Node training.

## Scope
Node CLI for listing projects/environments, exporting and importing native/Postman/OpenAPI JSON, asserting mock HTTP statuses and resetting collections plus response sequence cursors within one environment. Include metrics reads and CI examples.

## Boundaries and exclusions
Use explicit slug scope, loopback HTTP(S) only, no redirects, bounded files/responses/timeouts, admin credentials via environment variables and process-only cookie. Runtime key/token never forwarded to management and admin cookie never forwarded to runtime. No publishing to npm or main. Reset requires --yes and is transactional; only records/cursors are reset.

## Capabilities
command-line

Localization Required: Yes (bilingual UI where applicable and user guide).
