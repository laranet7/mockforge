# Architecture impact

Two services on a Compose bridge. Angular is built in a Node build stage and served by Nginx. Nginx proxies /api, /mock, /health and Swagger while preserving the original Host header; the existing NestJS host and origin protection remains. Backend defaults to loopback natively and binds 0.0.0.0 only when explicitly configured in Compose. A dedicated writable named volume is mounted at /data.
