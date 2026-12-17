## ADDED Requirements

### Requirement: Local backend startup
The workspace SHALL allow a contributor to start the backend without external services or secrets.

#### Scenario: Clean checkout
- **WHEN** a contributor installs dependencies with the documented frozen lockfile command and starts the backend
- **THEN** the backend listens on the documented loopback address without a database connection

### Requirement: Process liveness
The backend SHALL expose a fixed JSON liveness response without sensitive diagnostics.

#### Scenario: Running without a database
- **WHEN** a client requests GET /health while the process is running without a database
- **THEN** the response is HTTP 200 with JSON body `{"status":"ok"}` and no extra fields

#### Scenario: Unknown route
- **WHEN** a client requests GET /missing
- **THEN** the response is HTTP 404 without a stack trace
