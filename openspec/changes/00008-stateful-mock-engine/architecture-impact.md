# Architecture impact

Literal collection paths with an optional single record ID segment. Enabled static exact method/path takes precedence; enabled collections otherwise resolve by base path. Reject nested/overlapping collection paths. Bound pagination, top-level scalar filters, search and stable sorting. List returns JSON array and count/page headers. Runtime mutation accepts JSON object; cannot alter record ID.

Keep static and stateful dispatch separated and preserve existing project/environment scope.
