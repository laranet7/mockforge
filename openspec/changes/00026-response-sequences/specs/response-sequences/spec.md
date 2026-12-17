## ADDED Requirements

### Requirement: Stateful response sequences
The system SHALL provide add ordered per-endpoint response steps, hold-last or cycle behavior and explicit reset.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** Call an endpoint with 202 then 200 steps; verify hold/cycle and reset, independent cursor per endpoint.
