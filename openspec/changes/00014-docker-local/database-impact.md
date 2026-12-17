# Database impact

DBA Required: Yes. Use file:/data/mockforge.db in a named volume. Create an owned mount point for a non-root backend. Migrate on every startup. Never remove volume on routine down or rebuild. Document independent data, backup and destructive down -v explicitly; no automatic migration from host .db.
