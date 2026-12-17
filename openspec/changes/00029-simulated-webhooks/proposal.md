# Simulated webhook delivery

## Why
Expand reusable HTTP mocking and training.

## Scope
Configure named webhook destinations per environment and manually send a synthetic POST event with JSON payload and report delivery status/latency.

## Boundaries and exclusions
Reuse operator allowlist and bounded egress client; no secret forwarding, background retries, arbitrary URL in runtime traffic or automatic delivery. Store only configured synthetic payload; no upstream response body persisted.

## Capabilities
simulated-webhooks

Localization Required: Yes.
