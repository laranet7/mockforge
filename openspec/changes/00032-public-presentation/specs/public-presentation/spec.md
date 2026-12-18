## ADDED Requirements

### Requirement: Public project documentation
The repository SHALL provide accurate public entry points, architecture, contribution and security guidance with authentic synthetic-data screenshots and clear local-only deployment constraints.

#### Scenario: New visitor
- **WHEN** a visitor opens the README
- **THEN** they can identify the implemented capabilities, stack, installation steps, English and Spanish guides, and repository policies

#### Scenario: Technical review
- **WHEN** a reviewer follows the architecture and progression links
- **THEN** diagrams reflect the current implementation and evidence distinguishes main CI from manual acceptance

#### Scenario: Screenshot safety
- **WHEN** screenshots are generated for public documentation
- **THEN** they use a separate temporary test database, synthetic fixtures and no credentials or private traffic

### Requirement: Scope and release status
The documentation SHALL preserve the release-candidate version, user-approved license decision and outstanding acceptance, without changes to runtime behavior.

#### Scenario: Publication
- **WHEN** the documentation is integrated
- **THEN** application sources, schemas, lockfile and deployment remain unchanged, and stable publication is not implied
