# Analysis
Synthetic user management, mock login, refresh, me, logout, JWT and role/permission-protected route prefixes.
Acceptance: Login as synthetic user; access protected route; missing/expired/revoked token yields 401; insufficient role yields 403. Refresh rotates token and logout revokes session.
