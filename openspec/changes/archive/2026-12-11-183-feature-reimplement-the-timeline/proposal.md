# Proposal

## Why

Each feed page ranks the notes by when they were last seen, then changes that same value (#183). So the order moves while the user scrolls, a lost response hides notes, two tabs take each other's notes, and the bottom of the feed can start a request storm (#180). The order should be fixed once per visit, with seen marks saved separately.

## What Changes

- Opening the feed ranks all of the user's notes once. The web app keeps that list of ids for the visit. Tier and last-seen time still decide the order, with the same rules as today.
- Notes load from the list, 10 at a time. Each listed note loads once, and loading stops at the end of the list.
- Loading changes nothing. A separate request marks notes as seen after they arrive. If it fails, the user sees no error and it isn't sent again.
- The end of the feed shows "That's all for now" and a "Start over" button, which loads a newly ranked list.
- The counter's total is the size of the list. Adding a note doesn't change it. Rounds are removed.
- **BREAKING:** `GET /api/v1/feed` is removed. Three routes replace it:
  - `GET /api/v1/feed/notes/order` returns the ordered ids;
  - `GET /api/v1/notes?ids=` returns notes;
  - `POST /api/v1/feed/notes/seen` marks notes as seen.
- Closes #180. Its "one page per scroll" rule becomes "each page loads once, and loading stops at the last note".

### Out of scope

- Storing the feed on the server: the separate feed table (CQRS) from `ask.md`, or a saved list per visit. `design.md` says why.
- Changing the ranking rules.
- Keeping the total correct when a note is deleted in another tab or on another device.
- Showing a new note in an open feed, even when that feed is empty.
- Waiting for seen marks to finish before starting over.
- Keeping the old route for feeds that are open during the release.
- Remembering the place in the feed after leaving the page.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `feed`: a fixed list per visit, separate seen marks, an end with "Start over", a new counter total, and no rounds.
- `notes`: adds loading notes by id.

## Impact

- `apps/api`: the `feed` and `notes` modules.
- `apps/web`: `features/feed` and `features/notes/api`.
- `@later/types`: `feed.ts` and `notes.ts`.
- `prisma/schema.prisma`: no change and no migration.
- Docs: `CLAUDE.md`, `CONTEXT.md` and the feed spec's Purpose.
