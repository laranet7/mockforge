## ADDED Requirements

### Requirement: Network simulation
The system SHALL implement the approved scope: Add optional jitter in milliseconds on top of static fixed delay, bounded total delay at 5,000 ms, and a configurable failure percentage (0–100) returning a synthetic 503 or 504 before the configured response. Apply to static endpoints including matched variants. Runtime records retain their normal behavior. UI configures numbers and designated failure status.

#### Scenario: Supported behavior
- **WHEN** a maintainer configures the feature and a client invokes it
- **THEN** 100 percent failure produces the selected HTTP failure and 0 percent returns normal response. Jitter stays in bounds.

#### Scenario: Invalid or unauthorized behavior
- **WHEN** the feature is used with invalid or unauthorized input
- **THEN** Invalid ranges or delay plus jitter exceeding 5000 return 400 without changing existing endpoint.
