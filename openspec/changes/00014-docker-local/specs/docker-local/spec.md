## ADDED Requirements

### Requirement: Local container startup
The repository SHALL provide a Docker Compose configuration that builds and starts the compiled Angular frontend and NestJS backend with dependency health checks, automatic SQLite migrations and loopback-only published ports.

#### Scenario: Fresh installation
- **WHEN** a user with Docker Compose V2 runs docker compose up -d --build
- **THEN** the UI is reachable at localhost:4200 and backend health at localhost:3000/health after the migrations complete

#### Scenario: Proxy and authorization
- **WHEN** a user signs in and uses the same-origin UI to create a project or invoke a mock
- **THEN** the proxy preserves existing host and origin protections, admin session behavior and runtime API keys

### Requirement: Persistent local database
SQLite SHALL reside in a dedicated Docker named volume, independently from native checkout data.

#### Scenario: Restart and rebuild
- **WHEN** a user creates a mock and restarts or rebuilds services without removing the volume
- **THEN** the existing mock data remains intact

#### Scenario: Failed setup
- **WHEN** a required migration fails
- **THEN** the backend does not start and the frontend does not become healthy

### Requirement: Local-only defaults
The native server SHALL continue binding only to loopback unless container binding is explicitly configured and published host ports SHALL remain loopback-only in the Compose defaults.

#### Scenario: Untrusted host
- **WHEN** a request presents a non-local Host header
- **THEN** the server or proxy rejects it
