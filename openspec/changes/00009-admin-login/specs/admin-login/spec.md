## ADDED Requirements

### Requirement: Optional administrative login
The system SHALL implement the approved scope: Opt-in local single-administrator access with environment-configured credentials. Login uses a server-side opaque session, HttpOnly SameSite=Strict cookie scoped to /api, expiration, logout and a bounded failed-attempt window. Protect all management controllers using a global guard; health and runtime remain independent. Angular gates management until authentication status is known.

#### Scenario: Supported behavior
- **WHEN** a maintainer configures the feature and a client invokes it
- **THEN** An enabled server without a valid session rejects management access with 401; valid credentials create a session and logout invalidates it. Disabled mode retains Phase 2 behavior.

#### Scenario: Invalid or unauthorized behavior
- **WHEN** the feature is used with invalid or unauthorized input
- **THEN** Incorrect credentials return 401; excessive failed attempts return 429; an admin session does not authorize protected runtime.
