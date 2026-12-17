## ADDED Requirements

### Requirement: Stable guide navigation
The desktop guide SHALL keep the documentation header, search and chapter navigation stable as chapters of different lengths are selected. The chapter list and reading content SHALL scroll independently of one another and the search SHALL remain visible within the navigation.

#### Scenario: Switch from long chapter to short chapter
- **WHEN** a user selects a different chapter after scrolling the reading pane
- **THEN** only that pane resets to its top while the document scroll and navigation position remain unchanged

#### Scenario: Navigate through chapter links or browser history
- **WHEN** a chapter route changes through the chapter list, previous/next or browser history
- **THEN** the new article begins at its top and the search and chapter list position are retained

#### Scenario: Small screen
- **WHEN** the viewport is narrow
- **THEN** the guide uses its single-column natural document flow, bounded chapter list and readable article without horizontal page overflow
