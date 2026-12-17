## ADDED Requirements

### Requirement: Simulated webhook delivery
The system SHALL provide configure named webhook destinations per environment and manually send a synthetic POST event with JSON payload and report delivery status/latency.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** Create webhook, manually send to approved test receiver; verify JSON and status. Disallowed origin denied, cross-environment send/delete not allowed.
