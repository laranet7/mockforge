## ADDED Requirements

### Requirement: Dynamic paths
The system SHALL provide support literal segments and named :parameter segments in endpoint definitions. Expose named values to rule matching and response templates.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** Create GET /users/:id and GET /users/me; GET /users/42 selects the template and /users/me selects the literal. Duplicate shape /users/:userId returns 409.
