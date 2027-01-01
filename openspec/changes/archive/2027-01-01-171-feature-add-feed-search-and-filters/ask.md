## Goal

Let the owner narrow the feed to the notes they're looking for: by words in the text, by tier, by project membership and by when a note was created. Search and filters live on the feed itself, as query params, not on a separate page. A filtered feed is still a feed, the same ranking over fewer notes, and it marks nothing as seen. This is F3 of #186, the last of three follow-ups. It replaces #156 (a tier filter).

## Usage scenarios

- **S2: building a project** (`/feed?q=react&project=none` on desktop): filters the feed down to notes that match "react" and are in no project yet. The counter shows the number of matches. Ticks the relevant notes into "React best practices" (#155). Nothing is marked as seen. Clearing the filters starts a normal visit.

## Decisions (from #186)

- Search and filters live on the feed, as query params, all combined with AND. A separate Search page (like X's Explore tab) was rejected: it would be a second list UI with its own rules.
- Changing a filter starts a new visit, and the counter's total becomes the number of matches.
- Filtered views don't mark notes as seen (ADR 0004). Only the unfiltered feed changes the rotation; notes scrolled past in a filtered view still come back in the main feed when they're due.
- Later will add more tier-like params to notes, one at a time, so a new filter must be cheap to add.
- Search by meaning (a search for "AI" finding "artificial intelligence") comes later. Keyword search is plain text matching.

## Requirements

- **Params:** the feed URL takes `q` (keyword), `tier` (one or more of S, A, B, C, D), `project` (`none` or a project id; absent means any) and a created-date range (`from` and `to`, both days inclusive). They are combined with AND. The final param names are this change's call.
- **Keyword:** every typed word must appear in the note's text, case-insensitively and anywhere in it (A1). A missing word means no match.
- **Order:** a filtered list is in rotation order, the same ranking over only the matching notes.
- **Visits:** changing a filter starts a new visit with a new order request. The counter's total is the number of matches. "Start over" keeps the filters (A7).
- **Seen:** a filtered visit sends no seen marks. Only the unfiltered feed marks notes.
- **During a visit:** a note that is retiered, edited or unticked keeps its place until the next visit, even if it no longer matches. That's today's rule for tier changes.
- **Empty:** when nothing matches, the feed shows "No notes match" with a "Clear filters" button (A7).
- **UI:** a right-hand filter column next to the feed on desktop, and a sheet behind a button in the feed header on mobile. The keyword applies after a short pause in typing (A7).
- **Invalid params:** an unknown tier or a malformed date gets 400.
- **Note input:** the feed's note input never adds a project, even when the feed is filtered by one (A5).

## Sketch

A proposed direction. This change's explore session re-grills it, and its specs win.

- **One filters shape, end to end.** A `FeedFilters` type in `@later/types`, one DTO, one SQL builder that adds a clause per filter, and one URL parser and serializer on the web side. A new tier-like param is then one field in each of the four.
- **API:**
  - `GET v1/feed/notes/order` gets a `GetFeedOrderDto` that declares every param, because the global `ValidationPipe` uses `forbidNonWhitelisted`. A single `?tier=S` arrives as a string, not a list, so the DTO normalizes `tier` to an array (for example with a `@Transform`) before `@IsArray` and `@IsIn` run.
  - `buildFeedWhereSql(userId, filters)` adds:
    - tier: `n.tier = ANY(…)`;
    - project: `EXISTS` or `NOT EXISTS (SELECT 1 FROM note_projects np WHERE np.note_id = n.id …)`;
    - dates: a range on `n.created_at`;
    - keyword: one `EXISTS (SELECT 1 FROM text_notes t WHERE t.note_id = n.id AND t.content ILIKE … )` with every word, after escaping `%`, `_` and `\`.
  - `buildFeedOrderSql` doesn't change.
- **Keyword index:** a `pg_trgm` GIN index on `text_notes.content`. Prisma can express `@@index([content(ops: raw("gin_trgm_ops"))], type: Gin)`, but the extension needs a `CREATE EXTENSION` in the migration. A trigram index doesn't help words shorter than 3 characters. Measure on a scratch database first: scanning one user's few thousand notes may be fast enough without an index.
- **Raw SQL that this changes:** `buildFeedWhereSql` and `buildFeedOrderSql` in `apps/api/src/feed/feed.utils.ts`, used by `FeedService.getOrder` through `$queryRaw`. The new clauses name `text_notes.content`, `text_notes.note_id`, `note_projects.note_id`, `note_projects.project_id`, `notes.created_at` and `notes.tier`. tsc doesn't check them, so this change's checks must call the route with each filter.
- **@later/types:** `FeedFilters` and `GetFeedOrderQueryParams`.
- **Web:**
  - The filters live in the URL (`useSearchParams`). `feedOrder` takes them as its argument, so each filter set gets its own cache entry, and "Start over" refetches with the same argument.
  - `feedNotes` learns whether the visit is filtered and skips `markNotesSeen` when it is.
  - `deleteNote` patches `feedOrder` for every cached argument (`selectCachedArgsForQuery`), as it already does for `feedNotes`, instead of for `undefined`.
  - On desktop, the centered `max-w-150` column becomes two columns.
- **Prod:** before this merges, the owner checks that the prod Postgres allows the `pg_trgm` extension (if the index ships).

## Risks

- Notes scrolled past in a filtered view come back soon in the main feed. Accepted: only triage in the main feed changes the rotation.
- A filter button would make the mobile feed header taller, but the feed spec fixes the header's height. Fit the button into the existing title row.
- `deleteNote` patches `feedOrder` for the argument `undefined`. Once the order takes filters, that patch would miss the current visit, so patch every cached argument.
- Keyword search may be slow for a user with very many notes. Measure with the trigram index and without it before shipping either.
- The seen rule for filters lives only in the web app. The API never marks notes on load (ADR 0002); marking is a separate request, which a filtered visit just doesn't send.

## Open assumptions

Not confirmed yet. This change's explore session settles them; until then the default stands.

- **A1 Keyword match:** every word must appear, case-insensitively and anywhere in the text, kept fast by a trigram index.
- **A5 Feed note input:** it never adds a project, even when the feed is filtered by one (#155 holds to the same rule).
- **A7 Filter UI:** a right-hand column on desktop and a sheet behind a feed-header button on mobile. The keyword applies after a short pause. "Start over" keeps the filters. An empty result shows "No notes match" with "Clear filters".
- **A8 Dates:** the time zone of the created-date range. The suggestion is that the web app sends the instants of local midnight for the bounds.
- **A9 Stale project filter:** a `project` param naming a deleted project or another user's project. It either shows "No notes match" or responds 403.

## Depends on

- #155 (projects), for the project filter. Build it first.
- #82 (editing note text), for the "edited during a visit" rule.

## Design and decisions

- #186 and its design: [`openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md`](https://github.com/aneekee/later/blob/main/openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md) (F3, and decisions D1, D8 and D9).
- [ADR 0004: A filtered feed marks nothing as seen](https://github.com/aneekee/later/blob/main/docs/adr/0004-a-filtered-feed-marks-nothing-as-seen.md)
- [ADR 0003: Projects are labels with a page](https://github.com/aneekee/later/blob/main/docs/adr/0003-projects-are-labels-with-a-page.md), for the project filter and why it replaces hiding notes in projects.
- [ADR 0002: The feed is ranked once per visit](https://github.com/aneekee/later/blob/main/docs/adr/0002-rank-the-feed-once-per-visit.md), which a filtered visit follows.

## Screens

On the #186 design canvas, https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT (private to the owner; a Claude Code session on the owner's account reads it with the claude-artifacts connector: `list_files` lists the screens, `read_file` with `project/<Screen>.dc.html` returns one). A screen that depends on an open assumption shows its default, and its note names the assumption. Where this change's specs settle something differently, the specs win.

- [FilterDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterDesktop) (S2's `q=react` and `project=none`)
- On mobile: [FilterMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterMobile), [FilterSheet](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterSheet) and [NoMatch](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-NoMatch).
