# Design

Literal collection paths with an optional single record ID segment. Enabled static exact method/path takes precedence; enabled collections otherwise resolve by base path. Reject nested/overlapping collection paths. Bound pagination, top-level scalar filters, search and stable sorting. List returns JSON array and count/page headers. Runtime mutation accepts JSON object; cannot alter record ID.

Reuse collection/record model. Transactions for create, update and reset; no tables per endpoint.

Use 400 for invalid data, 404 for missing resources, 409 for conflicts, 405 for unsupported runtime methods. Preserve Phase 1 behavior. Back up the SQLite database before migration.
