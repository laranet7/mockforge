# Architecture impact

Add optional jitter in milliseconds on top of static fixed delay, bounded total delay at 5,000 ms, and a configurable failure percentage (0–100) returning a synthetic 503 or 504 before the configured response. Apply to static endpoints including matched variants. Runtime records retain their normal behavior. UI configures numbers and designated failure status.

Separate management authorization from mocked runtime. Keep modular NestJS application and Angular standalone workspace; no new service.
