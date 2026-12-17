# Functional analysis

Opt-in local single-administrator access with environment-configured credentials. Login uses a server-side opaque session, HttpOnly SameSite=Strict cookie scoped to /api, expiration, logout and a bounded failed-attempt window. Protect all management controllers using a global guard; health and runtime remain independent. Angular gates management until authentication status is known.

Success: An enabled server without a valid session rejects management access with 401; valid credentials create a session and logout invalidates it. Disabled mode retains Phase 2 behavior.

Failure: Incorrect credentials return 401; excessive failed attempts return 429; an admin session does not authorize protected runtime.
