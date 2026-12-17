## ADDED Requirements

### Requirement: Deployment readiness
The system SHALL provide database readiness endpoint, Compose readiness probe, backup and recovery procedure, explicit local-only boundary.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses the feature in a synthetic local workspace
- **THEN** Readiness checks SQLite; deployment guide explains safe loopback usage and backup/restore.
