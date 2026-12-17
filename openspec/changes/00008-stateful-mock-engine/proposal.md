# Stateful mock engine

## Why
Expose collection-based GET list/detail, POST create, PUT replace, PATCH update and DELETE through the runtime.

## Scope
Literal collection paths with an optional single record ID segment. Enabled static exact method/path takes precedence; enabled collections otherwise resolve by base path. Reject nested/overlapping collection paths. Bound pagination, top-level scalar filters, search and stable sorting. List returns JSON array and count/page headers. Runtime mutation accepts JSON object; cannot alter record ID.

## Capabilities
Add `stateful-mock-engine`.

## Exclusions
No optional login, API keys, network-failure simulation, generation, history or packaging.

Localization Required: Yes. English/Spanish UI; machine contracts unchanged.
