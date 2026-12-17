# Design

Project slug is globally unique; environment slug is unique per project. Use opaque identifiers for management and slugs for runtime URLs. CRUD validates fields and rejects duplicate slugs.

Project and Environment tables with foreign keys and explicit deletion protection for nonempty parents.

Errors use HTTP 400, 404 and 409 for invalid, absent or conflicting resources. Roll back code separately from database migrations; back up before schema changes.
