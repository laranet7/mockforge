# Design

Use a root module and a small health controller. GET /health returns JSON with status equal to ok, independent of storage. A constant response needs no persistence provider. Leave unknown paths to the framework's 404 handler and test the actual error payload. Document the local port, fail visibly on bind errors and stop the process on shutdown. Revert the runtime commit to roll back.
