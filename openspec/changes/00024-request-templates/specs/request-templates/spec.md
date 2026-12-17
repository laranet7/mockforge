## ADDED Requirements

### Requirement: Request-based responses
The system SHALL provide add a template response mode with explicit JSON markers for safe scalar values from params, query and body. Allow parameter match conditions.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** A request to /users/42?view=summary returns the selected id and view; invalid marker is rejected, missing field is null.
