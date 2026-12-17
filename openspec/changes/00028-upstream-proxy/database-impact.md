# Database impact
DBA Required: Yes. Add settings/state in the forward migration; preserve existing definitions.
Disabled by default; explicit operator origin allowlist via environment variable, local-only admin; literal path, bounded URL/query/JSON, no redirects, cookies/auth/sensitive headers not forwarded, no arbitrary raw data, JSON-only responses, timeout and concurrency bound. No transparent unrestricted proxy.
