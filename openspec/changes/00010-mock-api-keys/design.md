# Design

Environment-scoped optional API key checks apply to every static or collection runtime request. Generate a cryptographically random key, expose plaintext only once upon creation, store a SHA-256 digest and metadata, list and revoke keys. Explicit required flag defaults false. Admin sessions never substitute for mock keys. UI controls scope, one-time reveal and revoke; tester supports a transient request key.

Add Environment.requireApiKey and MockApiKey with environment FK, bounded per-environment key count and unique digest; deleting an empty environment also deletes its keys.

Preserve Phase 2 behavior when features are disabled.
