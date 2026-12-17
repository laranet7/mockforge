# Stabilize documentation chapter navigation

## Why
Selecting a chapter calls scrollIntoView on its heading, shifting the page and sticky navigation according to the chapter's height.

## Scope
Keep the desktop documentation heading, demo controls, search and chapter list stable while the reading panel scrolls independently. Reset only reading-panel scroll when the route chapter changes, including previous/next and history. Preserve search input and list scroll. Maintain the single-column readable mobile layout.

## Capabilities
Add guide-navigation behavior to Phase 3B.

## Exclusions
No new features, guide content changes, backend/API, database, auth, deployment or dependency changes.

Localization Required: No new text; existing bilingual labels unchanged.
