# Architecture impact

An exact enabled static endpoint may carry an ordered list of up to 10 variants. A variant matches all configured query, header and top-level JSON body scalar equality conditions. First matching variant wins; otherwise the existing endpoint response/status is returned. Rule responses have explicit status and JSON. Rules cannot change method/path, do not use regex and do not evaluate code. Existing precedence over collections remains.

Separate management authorization from mocked runtime. Keep modular NestJS application and Angular standalone workspace; no new service.
