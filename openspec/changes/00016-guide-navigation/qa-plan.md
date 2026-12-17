# QA plan
Test normal desktop, shorter desktop (including zoom/resizing), mobile and both interface languages. Compare bounding rectangles and document scroll before/after selecting short/long chapters; scroll both panels, verify search stays fixed and list position retained, article resets via chapter links and browser history/previous/next. Verify mobile no horizontal overflow and chapter links usable. Run guide/browser regressions and strict build, docs parity, OpenSpec validation; record observed results and Docker limitation.

Observed: 7/7 browser regression, strict build/typecheck and 16/16 OpenSpec checks; see [verification](../../../docs/guide-navigation-verification.md).
