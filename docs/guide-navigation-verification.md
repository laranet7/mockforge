# Documentation navigation verification (00016)

Observed 2026-12-17 (America/Santiago), Node 24, pnpm 11 and temporary Chromium outside the repository. The maintainer reported the jumping documentation layout and authorized a validated merge to develop.

| Check | Observed result |
| --- | --- |
| Frozen install, Prisma generation, documentation parity | Passed |
| Strict typecheck and production builds | Passed |
| Browser regression with admin login | 7/7 passed, including both guide cases |
| Desktop chapter layout | Tested 1440 × 900: header, title, navigation, search, list-scroll position, reader location and height remain invariant within 1 px across long and short chapters; reader returns to 0 |
| History and article previous/next navigation | Passed |
| Narrower/shorter desktop and Spanish | Passed at 1024 × 660 |
| Mobile | Tested 390 × 844: single-column document flow, working chapter navigation, no horizontal page overflow |
| Visual review | Inspected desktop screenshot; code blocks retain full content and copy controls are usable |
| OpenSpec | Schema valid; 16/16 strict validation |
| Actual Docker rebuild | Pending maintainer test; no Docker Engine available locally |

Initial browser regression revealed compressed code blocks in a bounded grid. Explicit max-content row sizing corrected this, and the full browser suite passed afterward.

## Review

- SEC: no new API, persistence, executable HTML, network interaction or dependency. Only route-derived reader scroll state and guide-specific CSS changed. Existing auth, JSON examples, search, demo and clipboard behaviors verified.
- CQ: layout shell rules apply only when the guide component is present and viewport is desktop; chapter list and reader have separate scroll regions, stable gutters, and reader keyboard access. Mobile keeps natural document flow. Independent short-desktop page scroll may be necessary for very small heights, but chapter length does not change the pane size.
- QA/LT: test explicitly compares bounding rectangles and scroll offsets; no independent reviewer claimed. The browser regression covers projects, CRUD, generation, rules, login and Swagger. No backend changes; backend build and integration via browser passed.

## Maintainer acceptance

After pulling develop and rebuilding Docker, open `/guide`. Scroll the reader, choose a shorter chapter, then a longer chapter; the search and header must remain unchanged on desktop. Scroll the chapter list independently. Test copy and Previous/Next. On mobile use the single-column guide. No volume reset is necessary.
