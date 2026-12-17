# Design

An exact enabled static endpoint may carry an ordered list of up to 10 variants. A variant matches all configured query, header and top-level JSON body scalar equality conditions. First matching variant wins; otherwise the existing endpoint response/status is returned. Rule responses have explicit status and JSON. Rules cannot change method/path, do not use regex and do not evaluate code. Existing precedence over collections remains.

Add rulesJson to MockEndpoint with [] default. Store validated rules as JSON data; no additional table.

Preserve Phase 2 behavior when features are disabled.
