# Stateful response sequences

## Why
Expand reusable HTTP mocking and training.

## Scope
Add ordered per-endpoint response steps, hold-last or cycle behavior and explicit reset.

## Boundaries and exclusions
Persist cursor in SQLite, atomic compare-and-set, scoped reset, network failures and matching rules do not advance sequence; definition edits changing sequence reset cursor; imported sequences start fresh.

## Capabilities
response-sequences

Localization Required: Yes.
