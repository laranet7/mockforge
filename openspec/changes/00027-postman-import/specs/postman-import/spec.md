## ADDED Requirements

### Requirement: Postman collection import
The system SHALL provide convert Postman v2.1 JSON requests with saved JSON examples into a new isolated project.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** Import a nested collection, verify example body and status, duplicate/unsupported operations reported and no overwrite.
