# Design

Opt-in local single-administrator access with environment-configured credentials. Login uses a server-side opaque session, HttpOnly SameSite=Strict cookie scoped to /api, expiration, logout and a bounded failed-attempt window. Protect all management controllers using a global guard; health and runtime remain independent. Angular gates management until authentication status is known.

In-memory sessions expire after eight hours and restart invalidates sessions. No user table or third-party identity provider; configured password stays outside the repository.

Preserve Phase 2 behavior when features are disabled.
