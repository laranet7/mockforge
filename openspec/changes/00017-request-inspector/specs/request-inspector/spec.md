## ADDED Requirements

### Requirement: Request inspector
The system SHALL provide opt-in request metadata and bounded redacted JSON previews; per-environment filter, pagination and clear.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses the feature in a synthetic local workspace
- **THEN** Enable capture and call a mock; list shows status, duration, route and variant. Clear removes history. Other environments cannot see it.
