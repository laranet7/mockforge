# Functional analysis

Confirmed scope: Configure generic persistent collections with initial records, edit and inspect records, enable/disable and reset to the original dataset.

Collection is bound to one environment, has literal basePath and name; record IDs are URL-safe strings or safe integers and immutable. Each row holds JSON object data. Seed snapshot immutable after creation. Explicit deletion of a collection removes only its owned records. Confirm delete/reset in Angular and run them atomically.

Observable cases are specified in the delta.
