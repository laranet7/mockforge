# Projects and environments

## Why
Manage project and environment namespaces through a management API.

## Scope
Project slug is globally unique; environment slug is unique per project. Use opaque identifiers for management and slugs for runtime URLs. CRUD validates fields and rejects duplicate slugs.

## Capabilities
Add `projects-environments`.

## Exclusions
No Angular, generated records, authentication, request history or production deployment.

Localization Required: No.
