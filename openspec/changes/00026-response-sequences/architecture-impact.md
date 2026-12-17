# Architecture impact
Persist cursor in SQLite, atomic compare-and-set, scoped reset, network failures and matching rules do not advance sequence; definition edits changing sequence reset cursor; imported sequences start fresh. Keep management and runtime separate; reuse NestJS, Angular and SQLite.
