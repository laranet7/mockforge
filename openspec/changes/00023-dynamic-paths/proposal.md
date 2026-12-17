# Dynamic paths

## Why
Expand reusable HTTP mocking and training.

## Scope
Support literal segments and named :parameter segments in endpoint definitions. Expose named values to rule matching and response templates.

## Boundaries and exclusions
Exact active endpoints first; then templates ranked by literal segments with deterministic left-weighted tie-break; then collections. Reject repeated parameter names, equivalent route shapes and encoded/dot segments. Bound templates per environment.

## Capabilities
dynamic-paths

Localization Required: Yes.
