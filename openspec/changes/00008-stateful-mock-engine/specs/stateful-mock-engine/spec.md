## ADDED Requirements

### Requirement: Stateful HTTP simulation
The runtime SHALL support scoped persistent CRUD, query pagination, filtering and sorting for enabled collections without changing the static mock contract.

#### Scenario: CRUD
- **WHEN** a client creates, reads, updates and deletes a record against a collection URL
- **THEN** the HTTP codes are 201, 200, 200/200 and 204 and persisted records reflect each action

#### Scenario: Queries
- **WHEN** a client requests filtered, sorted or paginated records
- **THEN** the JSON array and total/page headers reflect matching records

#### Scenario: Route precedence
- **WHEN** an enabled explicit static mock matches a collection method/path
- **THEN** the configured static response is returned; otherwise collection runtime handles the route

#### Scenario: Invalid and disabled
- **WHEN** a malformed mutation or missing/disabled collection or record is requested
- **THEN** the response is 400, 404, 405 or 409 as appropriate with no unrelated changes
