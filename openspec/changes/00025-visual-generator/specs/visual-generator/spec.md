## ADDED Requirements

### Requirement: Visual data and JSON schema builder
The system SHALL provide provide a form-based field generator with choice of existing synthetic types, integer bounds, optional array repetition, and companion JSON Schema generation.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** Build a repeatable array with UUID, email and integer fields, inspect the generated schema, apply and test the endpoint.
