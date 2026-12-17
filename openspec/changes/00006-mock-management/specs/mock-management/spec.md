## ADDED Requirements

### Requirement: Manage and test static mocks
A user SHALL create, edit, list, delete and select projects/environments/endpoints, configure responses and test the saved mock from Angular.

#### Scenario: Create and test
- **WHEN** a user creates a project, environment and static endpoint with JSON
- **THEN** the mock is listed and the test panel shows the configured HTTP response

#### Scenario: Validation and errors
- **WHEN** a user enters invalid JSON, a duplicate route or tries deleting a nonempty parent
- **THEN** the form or API displays the error without losing edits

#### Scenario: Edit and toggle
- **WHEN** a user edits or disables a static mock
- **THEN** runtime returns the updated response or missing-route error
