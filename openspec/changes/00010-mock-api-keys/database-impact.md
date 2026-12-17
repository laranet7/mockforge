# Database impact

DBA Required: Yes. Add Environment.requireApiKey and MockApiKey with environment FK, bounded per-environment key count and unique digest; deleting an empty environment also deletes its keys. Back up SQLite before additive migration.
