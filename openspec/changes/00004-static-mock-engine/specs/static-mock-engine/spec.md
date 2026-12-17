## ADDED Requirements

### Requirement: Static response dispatch
The system SHALL serve enabled mock definitions by exact method, project, environment and path with configured JSON, status, safe headers and bounded delay.

#### Scenario: Configured endpoint
- **WHEN** a client invokes a matching active definition
- **THEN** the configured status, JSON and permitted headers are returned

#### Scenario: Missing or disabled endpoint
- **WHEN** no active definition matches the exact method and namespace
- **THEN** HTTP 404 is returned

#### Scenario: Duplicate or invalid definition
- **WHEN** a conflicting route or unsupported status, path, delay or header is submitted
- **THEN** HTTP 409 or 400 is returned as appropriate

#### Scenario: Persistence and update
- **WHEN** a definition is updated and the process restarted against the same file
- **THEN** the updated definition is served without losing data
