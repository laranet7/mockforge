# Security impact

Security Required: Yes.

## Pre-implementation
Preserve native loopback bind and host/origin guard. Explicit container-only bind and loopback host port publishing. Preserve Host header to pass same-origin checks without weakening host validation. Refuse arbitrary host headers at Nginx, disable request access logging, limit payloads, ignore .env, database and generated artifacts in build context. Run backend as node user. No credentials embedded or forwarded in URLs. Local testing only.

## Post-implementation
Native and explicit container-style listening tested, hostile Host/Origin and invalid bind rejected, same-origin Swagger proxy tested. Reviewed loopback publication, Nginx host policy, no access logging, build context and node user. Actual Docker/Nginx runtime remains unverified. See [verification record](../../../docs/docker-local-verification.md).
