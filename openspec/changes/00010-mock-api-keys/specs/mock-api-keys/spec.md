## ADDED Requirements

### Requirement: Mock API keys
The system SHALL implement the approved scope: Environment-scoped optional API key checks apply to every static or collection runtime request. Generate a cryptographically random key, expose plaintext only once upon creation, store a SHA-256 digest and metadata, list and revoke keys. Explicit required flag defaults false. Admin sessions never substitute for mock keys. UI controls scope, one-time reveal and revoke; tester supports a transient request key.

#### Scenario: Supported behavior
- **WHEN** a maintainer configures the feature and a client invokes it
- **THEN** When authentication is required, a valid key in X-Mock-Api-Key authorizes runtime and revoked or missing keys get 401. Disabled mode accepts requests without a key.

#### Scenario: Invalid or unauthorized behavior
- **WHEN** the feature is used with invalid or unauthorized input
- **THEN** Keys from another environment, admin cookies and URL query keys do not authorize runtime.
