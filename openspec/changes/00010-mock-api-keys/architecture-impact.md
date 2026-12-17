# Architecture impact

Environment-scoped optional API key checks apply to every static or collection runtime request. Generate a cryptographically random key, expose plaintext only once upon creation, store a SHA-256 digest and metadata, list and revoke keys. Explicit required flag defaults false. Admin sessions never substitute for mock keys. UI controls scope, one-time reveal and revoke; tester supports a transient request key.

Separate management authorization from mocked runtime. Keep modular NestJS application and Angular standalone workspace; no new service.
