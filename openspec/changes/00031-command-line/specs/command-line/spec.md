## ADDED Requirements

### Requirement: Command-line automation
The system SHALL provide a local Node CLI for project and environment lists, project portability, runtime status assertions, metrics and confirmed atomic environment reset.

#### Scenario: 1 — listing and exporting with admin login
- **WHEN** listing and exporting with admin login
- **THEN** authenticate in memory and output JSON

#### Scenario: 2 — testing a mock
- **WHEN** testing a mock
- **THEN** exit nonzero on unexpected status

#### Scenario: 3 — reset runs without --yes
- **WHEN** reset runs without --yes
- **THEN** change nothing

#### Scenario: 4 — confirmed
- **WHEN** confirmed
- **THEN** restore seeds and reset cursors only in the selected environment, atomically

#### Scenario: 5 — a remote URL or redirect is supplied
- **WHEN** a remote URL or redirect is supplied
- **THEN** refuse to follow it
