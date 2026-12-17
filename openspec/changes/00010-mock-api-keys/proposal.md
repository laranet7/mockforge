# Mock API keys

## Why
Deliver the next approved roadmap capability.

## Scope
Environment-scoped optional API key checks apply to every static or collection runtime request. Generate a cryptographically random key, expose plaintext only once upon creation, store a SHA-256 digest and metadata, list and revoke keys. Explicit required flag defaults false. Admin sessions never substitute for mock keys. UI controls scope, one-time reveal and revoke; tester supports a transient request key.

## Capabilities
Add `mock-api-keys`.

## Exclusions
Public deployment, multi-user accounts, request inspector, production packaging and Phase 4.

Localization Required: Yes. English/Spanish UI, HTTP contracts unchanged.
