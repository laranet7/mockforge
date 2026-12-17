## ADDED Requirements

### Requirement: Request matching rules
The system SHALL implement the approved scope: An exact enabled static endpoint may carry an ordered list of up to 10 variants. A variant matches all configured query, header and top-level JSON body scalar equality conditions. First matching variant wins; otherwise the existing endpoint response/status is returned. Rule responses have explicit status and JSON. Rules cannot change method/path, do not use regex and do not evaluate code. Existing precedence over collections remains.

#### Scenario: Supported behavior
- **WHEN** a maintainer configures the feature and a client invokes it
- **THEN** Matching headers, query and body select the first qualifying rule and unmatched requests receive the existing default.

#### Scenario: Invalid or unauthorized behavior
- **WHEN** the feature is used with invalid or unauthorized input
- **THEN** Malformed rules, empty conditions, secret/cookie header matching, duplicate case-folded header names, and non-scalar conditions return 400.
