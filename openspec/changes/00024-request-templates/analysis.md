# Analysis
Add a template response mode with explicit JSON markers for safe scalar values from params, query and body. Allow parameter match conditions.
Acceptance: A request to /users/42?view=summary returns the selected id and view; invalid marker is rejected, missing field is null.
