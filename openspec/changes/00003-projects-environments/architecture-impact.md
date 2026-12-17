# Architecture impact

Project slug is globally unique; environment slug is unique per project. Use opaque identifiers for management and slugs for runtime URLs. CRUD validates fields and rejects duplicate slugs.

Keep Nest modules, controllers, services and repository providers separated. Use the existing process and storage.
