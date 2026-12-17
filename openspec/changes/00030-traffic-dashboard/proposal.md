# Traffic dashboard

## Why
Improve practical mock workflows and NestJS/Node training.

## Scope
Opt-in environment-scoped aggregate request counts, successes/failures, average elapsed time, HTTP methods/statuses, configured-route rankings and time buckets for 1h/6h/24h. Admin workspace selects the environment and period.

## Boundaries and exclusions
Use only in-memory metadata aggregates; persist the opt-in flag via additive migration. Do not store concrete runtime paths, credentials, bodies, headers or query values. Keep memory bounded, erase on disable or clear. Only completed requests reaching a known environment are counted; restart loses data. No global cross-project telemetry or external analytics.

## Capabilities
traffic-dashboard

Localization Required: Yes (bilingual UI where applicable and user guide).
