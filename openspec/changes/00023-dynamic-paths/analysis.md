# Analysis
Support literal segments and named :parameter segments in endpoint definitions. Expose named values to rule matching and response templates.
Acceptance: Create GET /users/:id and GET /users/me; GET /users/42 selects the template and /users/me selects the literal. Duplicate shape /users/:userId returns 409.
