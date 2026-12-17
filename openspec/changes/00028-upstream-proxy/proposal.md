# Selective upstream fallback

## Why
Expand reusable HTTP mocking and training.

## Scope
Enable per-environment fallback to explicitly allowlisted origin and method/path prefixes when no active mock or collection matches.

## Boundaries and exclusions
Disabled by default; explicit operator origin allowlist via environment variable, local-only admin; literal path, bounded URL/query/JSON, no redirects, cookies/auth/sensitive headers not forwarded, no arbitrary raw data, JSON-only responses, timeout and concurrency bound. No transparent unrestricted proxy.

## Capabilities
upstream-proxy

Localization Required: Yes.
