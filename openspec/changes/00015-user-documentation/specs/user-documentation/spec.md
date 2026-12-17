## ADDED Requirements

### Requirement: Bilingual user guide
The application SHALL provide a searchable EN/ES guide with stable chapter navigation, instructions, JSON and curl examples, and a link to API documentation. Code examples SHALL remain unchanged by language.

#### Scenario: Change language
- **WHEN** the user opens a guide chapter and changes the language
- **THEN** the chapter and example code remain selected while headings, instructions and controls display the new language

#### Scenario: Search documentation
- **WHEN** a user searches for a word in the selected language or sample code
- **THEN** matching chapters are shown, or an explicit no-results state appears

### Requirement: Copy working examples
The guide SHALL allow a user to copy code examples, with accessible success or failure feedback.

#### Scenario: Copy sample
- **WHEN** the user copies a JSON or curl block
- **THEN** the block text is copied or remains selectable with a visible failure message

### Requirement: Isolated synthetic demo
The management API SHALL create a new bounded synthetic demo namespace atomically only on explicit request. It SHALL reject arbitrary input and respect management authentication and origin restrictions. Existing projects SHALL remain unchanged.

#### Scenario: Create demo
- **WHEN** an authorized user requests the built-in demo
- **THEN** a fresh project and environment contain working static, generated, matched and simulated responses plus a resettable product collection, and the guide displays their actual base URL and workspace link

#### Scenario: Create again
- **WHEN** the user requests another demo
- **THEN** the new unique namespace does not overwrite the previous demo

#### Scenario: Unauthorized request
- **WHEN** an unauthenticated caller requests the demo while admin login is enabled
- **THEN** the request is rejected without creating data

#### Scenario: Atomic error
- **WHEN** provisioning fails
- **THEN** no partially created demo is committed
