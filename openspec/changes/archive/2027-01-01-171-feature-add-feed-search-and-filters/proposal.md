# Proposal

## Why

The feed only shows all notes in rotation order, so there is no way to find the notes on a topic, or the ones that are in no project yet, without scrolling past everything else (#171). This is F3 of #186, the last of its three follow-ups. The two it builds on, note editing (#82) and projects (#155), are merged. It replaces #156 (a tier filter).

## What Changes

- **Filters on the feed.** The feed can be narrowed by keyword, tier (one or more) and project (any, none or one project). They are combined with AND and live in the page's URL, so a reload, a bookmark or coming back from another page keeps them. The order route takes the same filters and returns only the matching notes, in the same rotation order.
- **Keyword.** Every typed word must appear in the note's text, in any order, regardless of case and also inside longer words. Accents count. The keyword is trimmed and at most 100 characters long.
- **A filtered visit.** Changing a filter starts a new visit from the top, and the counter's total is the number of matches. A note that stops matching during the visit keeps its place. "Start over" keeps the filters. An open text editor is dropped with its draft, as "Start over" does today; the text in the note input stays.
- **Seen marks.** A visit with any filter on marks nothing as seen (ADR 0004). The unfiltered feed marks notes as today, also when the user only passes through it between two searches.
- **Filter column and sheet.** Where the feed and a filter column both fit at full width, the column sits to the right of the feed and stays in view while the feed scrolls. Elsewhere, a button in the "Feed" title row opens the filters in a sheet: at the right side from 768 px up, from the bottom on a phone. The button's badge shows how many filters are on, and the header keeps its height.
- **Controls.** A search field, five tier buttons, and a project list with its own search that expands in place. A line under them says that filtered views don't mark notes as seen. When a filter is on, "Clear filters" shows, and the column also shows the number of matches ("14 notes match").
- **Applying.** Changes apply at once. The keyword waits for a 400 ms pause, and Enter applies it right away. The sheet's "Show N notes" button only closes it. Filter changes add no browser history, so Back leaves the feed.
- **Nothing matches.** The feed shows "No notes match" with "Clear filters", and no counter.
- **Errors.** An unknown tier or a keyword over the limit gets 400. A project that doesn't exist and another user's project get the same 403, "You don't have access to this project", and the feed shows "Project not found" with "Clear filters". An invalid filter in the page's own URL shows the feed's error with "Clear filters" only, since trying again would fail the same way. Any other failure of a filtered order shows the feed's error with "Try again" and "Clear filters".

### Out of scope

- A filter by created date, which `ask.md` includes. It will be a separate, later change.
- Highlighting the matched words on the cards.
- Search by meaning, and matching that ignores accents.
- An index for the keyword search (`pg_trgm`), and with it the check of the production database. One user's notes are few enough to scan: about 9 ms warm for 1,478 short notes on the dev database.
- A separate Search page (rejected in ADR 0004), saved filters and other sort orders.
- Adding a project to notes written in the feed's input, also when the feed is filtered by one.
- Changing when the unfiltered feed marks notes as seen.
- Filters on the project page.
- Automated tests. The scenarios are checked by hand, and each filter with curl.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `feed`: the order can be filtered, and a filtered visit marks nothing as seen. A filter change starts a new visit, which restarts the counter and drops open editors. The page gains the filter column, the sheet and its button in the title row, and the states for no match, a missing project and a failed filtered order.

The requirements of `notes` and `projects` don't change: the feed only reads tiers, texts and memberships, and the list of projects loads through its existing route.

## Impact

- `apps/api`:
  - The `feed` module. The order route gains validated query params and one more SQL condition per filter. It also checks access to the project, so the module now imports the `projects` module. The raw SQL now also reads `text_notes` and `note_projects`.
  - The performance analytics helper, `shared/interceptors/performance.utils.ts`. It saves the keyword's length (`qLength`) in `performance_events` instead of the keyword.
- `apps/web`:
  - `features/feed` gains the filter controls, reads and writes the filters in the URL, and starts a new visit when they change. `FeedPage` skips the seen marks when a filter is on.
  - `shared/components/LoadError.tsx` gains an optional second button, and its retry becomes optional. The Projects page and the project page also use it, and look the same as before.
  - `ProjectPicker` in `features/projects`: its phone sheet rules move to the new `shared/components/SideSheetContent.tsx`, which the filter sheet uses too. The picker behaves as before.
  - No new dependency.
- `@later/types`: `feed.ts` gains the order route's query params, `GetFeedOrderQueryParams`.
- `prisma/schema.prisma`: no change, so there is no migration.
- Release: the API goes out before the web app. The current order route ignores query params, so an older API would answer a filtered feed with every note. Before that, the owner checks that the production database ignores case for Polish and Cyrillic letters.
- Docs: `CLAUDE.md` (the feed's order route and its params, the tables that the feed's SQL reads, `qLength` in the performance analytics, what may request the order again, and when notes are marked as seen). `CONTEXT.md` and ADR 0004 already describe filtered visits.
