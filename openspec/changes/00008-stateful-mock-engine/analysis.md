# Functional analysis

Confirmed scope: Expose collection-based GET list/detail, POST create, PUT replace, PATCH update and DELETE through the runtime.

Literal collection paths with an optional single record ID segment. Enabled static exact method/path takes precedence; enabled collections otherwise resolve by base path. Reject nested/overlapping collection paths. Bound pagination, top-level scalar filters, search and stable sorting. List returns JSON array and count/page headers. Runtime mutation accepts JSON object; cannot alter record ID.

Observable cases are specified in the delta.
