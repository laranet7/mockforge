## ADDED Requirements

### Requirement: Persistent generic datasets
The system SHALL create and manage scoped collections and records, including transactional reset to original records.

#### Scenario: Create and edit
- **WHEN** a valid collection with initial JSON records is saved and a record is changed
- **THEN** current data changes and the original snapshot remains intact

#### Scenario: Isolation and conflicts
- **WHEN** a record from another namespace is accessed or a duplicate ID/base path is submitted
- **THEN** the operation returns 404 or 409 and leaves unrelated data untouched

#### Scenario: Reset
- **WHEN** the user explicitly resets a modified collection
- **THEN** only its original records are restored atomically

#### Scenario: Deletion
- **WHEN** a user deletes a collection or attempts to delete a parent that still has children
- **THEN** only the explicitly deleted collection and its records disappear; deleting a nonempty environment returns 409
