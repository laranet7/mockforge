# Optional administrative login

## Why
Deliver the next approved roadmap capability.

## Scope
Opt-in local single-administrator access with environment-configured credentials. Login uses a server-side opaque session, HttpOnly SameSite=Strict cookie scoped to /api, expiration, logout and a bounded failed-attempt window. Protect all management controllers using a global guard; health and runtime remain independent. Angular gates management until authentication status is known.

## Capabilities
Add `admin-login`.

## Exclusions
Public deployment, multi-user accounts, request inspector, production packaging and Phase 4.

Localization Required: Yes. English/Spanish UI, HTTP contracts unchanged.
