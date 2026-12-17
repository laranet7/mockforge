## ADDED Requirements

### Requirement: Traffic dashboard
The system SHALL expose opt-in, bounded, metadata-only runtime metrics per environment and time range, including counts, rates, duration, status, method and configured-route rankings.

#### Scenario: 1 — an administrator enables metrics for one environment and requests complete with 200 and 404
- **WHEN** an administrator enables metrics for one environment and requests complete with 200 and 404
- **THEN** its summary shows two requests, one success and one failure; another environment stays empty

#### Scenario: 2 — a parameterized route receives different IDs
- **WHEN** a parameterized route receives different IDs
- **THEN** one configured-route bucket is used

#### Scenario: 3 — metrics are cleared or disabled
- **WHEN** metrics are cleared or disabled
- **THEN** old and in-flight data cannot reappear

#### Scenario: 4 — invalid range is requested
- **WHEN** invalid range is requested
- **THEN** return 400
