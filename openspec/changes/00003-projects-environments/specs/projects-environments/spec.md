## ADDED Requirements

### Requirement: Project and environment management
The system SHALL create, list, retrieve, update and delete empty projects and environments through scoped management routes.

#### Scenario: Create namespaces
- **WHEN** a valid project and environment are submitted
- **THEN** HTTP 201 returns their identifiers and slugs

#### Scenario: Duplicate namespace
- **WHEN** a duplicate project slug or environment slug within the same project is submitted
- **THEN** HTTP 409 is returned

#### Scenario: Isolation
- **WHEN** an environment identifier from a different project is requested
- **THEN** HTTP 404 is returned

#### Scenario: Nonempty parent
- **WHEN** a project with environments or environment with mock definitions is deleted
- **THEN** HTTP 409 is returned without data loss
