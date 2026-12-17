# Architecture impact
Reuse operator allowlist and bounded egress client; no secret forwarding, background retries, arbitrary URL in runtime traffic or automatic delivery. Store only configured synthetic payload; no upstream response body persisted. Keep management and runtime separate; reuse NestJS, Angular and SQLite.
