## ADDED Requirements

### Requirement: Project import and export
The system SHALL provide versioned JSON project export and atomic import into a new project slug; optionally include current collection records.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses the feature in a synthetic local workspace
- **THEN** Export and import under a different slug; definitions, collections and snapshots round-trip; invalid or conflicting import creates no project.
