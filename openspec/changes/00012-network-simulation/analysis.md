# Functional analysis

Add optional jitter in milliseconds on top of static fixed delay, bounded total delay at 5,000 ms, and a configurable failure percentage (0–100) returning a synthetic 503 or 504 before the configured response. Apply to static endpoints including matched variants. Runtime records retain their normal behavior. UI configures numbers and designated failure status.

Success: 100 percent failure produces the selected HTTP failure and 0 percent returns normal response. Jitter stays in bounds.

Failure: Invalid ranges or delay plus jitter exceeding 5000 return 400 without changing existing endpoint.
