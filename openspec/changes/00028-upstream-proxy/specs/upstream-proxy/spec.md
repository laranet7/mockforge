## ADDED Requirements

### Requirement: Selective upstream fallback
The system SHALL provide enable per-environment fallback to explicitly allowlisted origin and method/path prefixes when no active mock or collection matches.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses this feature in a synthetic local workspace
- **THEN** A configured local upstream responds to unmatched paths; a static mock overrides it; invalid origin, redirect and disallowed method/path are rejected; upstream failures map to 502/504.
