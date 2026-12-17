# Database impact
DBA Required: Yes. Add settings/state in the forward migration; preserve existing definitions.
Persist cursor in SQLite, atomic compare-and-set, scoped reset, network failures and matching rules do not advance sequence; definition edits changing sequence reset cursor; imported sequences start fresh.
