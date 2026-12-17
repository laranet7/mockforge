# Request matching rules

## Why
Deliver the next approved roadmap capability.

## Scope
An exact enabled static endpoint may carry an ordered list of up to 10 variants. A variant matches all configured query, header and top-level JSON body scalar equality conditions. First matching variant wins; otherwise the existing endpoint response/status is returned. Rule responses have explicit status and JSON. Rules cannot change method/path, do not use regex and do not evaluate code. Existing precedence over collections remains.

## Capabilities
Add `matching-rules`.

## Exclusions
Public deployment, multi-user accounts, request inspector, production packaging and Phase 4.

Localization Required: Yes. English/Spanish UI, HTTP contracts unchanged.
