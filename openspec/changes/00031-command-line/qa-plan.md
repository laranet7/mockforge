# QA plan
WHEN listing and exporting with admin login THEN authenticate in memory and output JSON. WHEN testing a mock THEN exit nonzero on unexpected status. WHEN reset runs without --yes THEN change nothing. WHEN confirmed THEN restore seeds and reset cursors only in the selected environment, atomically. WHEN a remote URL or redirect is supplied THEN refuse to follow it.
Run backend/CLI and browser tests, typecheck, build, docs parity and strict OpenSpec validation. Manual Docker acceptance pending.
