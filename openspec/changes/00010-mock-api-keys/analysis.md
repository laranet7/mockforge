# Functional analysis

Environment-scoped optional API key checks apply to every static or collection runtime request. Generate a cryptographically random key, expose plaintext only once upon creation, store a SHA-256 digest and metadata, list and revoke keys. Explicit required flag defaults false. Admin sessions never substitute for mock keys. UI controls scope, one-time reveal and revoke; tester supports a transient request key.

Success: When authentication is required, a valid key in X-Mock-Api-Key authorizes runtime and revoked or missing keys get 401. Disabled mode accepts requests without a key.

Failure: Keys from another environment, admin cookies and URL query keys do not authorize runtime.
