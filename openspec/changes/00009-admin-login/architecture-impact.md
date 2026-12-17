# Architecture impact

Opt-in local single-administrator access with environment-configured credentials. Login uses a server-side opaque session, HttpOnly SameSite=Strict cookie scoped to /api, expiration, logout and a bounded failed-attempt window. Protect all management controllers using a global guard; health and runtime remain independent. Angular gates management until authentication status is known.

Separate management authorization from mocked runtime. Keep modular NestJS application and Angular standalone workspace; no new service.
