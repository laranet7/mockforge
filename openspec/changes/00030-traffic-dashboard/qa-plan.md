# QA plan
WHEN an administrator enables metrics for one environment and requests complete with 200 and 404 THEN its summary shows two requests, one success and one failure; another environment stays empty. WHEN a parameterized route receives different IDs THEN one configured-route bucket is used. WHEN metrics are cleared or disabled THEN old and in-flight data cannot reappear. WHEN invalid range is requested THEN return 400.
Run backend/CLI and browser tests, typecheck, build, docs parity and strict OpenSpec validation. Manual Docker acceptance pending.
