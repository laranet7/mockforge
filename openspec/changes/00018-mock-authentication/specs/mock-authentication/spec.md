## ADDED Requirements

### Requirement: Mock authentication
The system SHALL provide synthetic user management, mock login, refresh, me, logout, JWT and role/permission-protected route prefixes.

#### Scenario: Approved behavior
- **WHEN** a maintainer uses the feature in a synthetic local workspace
- **THEN** Login as synthetic user; access protected route; missing/expired/revoked token yields 401; insufficient role yields 403. Refresh rotates token and logout revokes session.
