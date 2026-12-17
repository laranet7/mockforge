## ADDED Requirements

### Requirement: Database initialization
The backend SHALL support initializing and reopening a local SQLite database without an external database server.

#### Scenario: Fresh database
- **WHEN** a contributor runs the documented migration command on a new local file
- **THEN** the versioned schema is applied without external database services

#### Scenario: Repeated deployment
- **WHEN** the migration command runs again against the same file
- **THEN** existing rows remain and no migration is reapplied
