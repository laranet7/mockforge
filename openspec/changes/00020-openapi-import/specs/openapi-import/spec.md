## ADDED Requirements

### Requirement: OpenAPI import
The system SHALL provide import a local OpenAPI 3.0/3.1 JSON document into a new mock project.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses the feature in a synthetic local workspace
- **THEN** Import sample paths; supported mocks respond with examples and skipped operations are reported.
