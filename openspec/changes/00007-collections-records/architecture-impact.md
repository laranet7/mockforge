# Architecture impact

Collection is bound to one environment, has literal basePath and name; record IDs are URL-safe strings or safe integers and immutable. Each row holds JSON object data. Seed snapshot immutable after creation. Explicit deletion of a collection removes only its owned records. Confirm delete/reset in Angular and run them atomically.

Keep static and stateful dispatch separated and preserve existing project/environment scope.
