# Collections and records

## Why
Configure generic persistent collections with initial records, edit and inspect records, enable/disable and reset to the original dataset.

## Scope
Collection is bound to one environment, has literal basePath and name; record IDs are URL-safe strings or safe integers and immutable. Each row holds JSON object data. Seed snapshot immutable after creation. Explicit deletion of a collection removes only its owned records. Confirm delete/reset in Angular and run them atomically.

## Capabilities
Add `collections-records`.

## Exclusions
No optional login, API keys, network-failure simulation, generation, history or packaging.

Localization Required: Yes. English/Spanish UI; machine contracts unchanged.
