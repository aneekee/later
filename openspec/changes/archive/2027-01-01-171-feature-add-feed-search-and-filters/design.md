# Design

## Context

See proposal.md for why, and `specs/feed/spec.md` for the behavior. ADR 0002 (the feed is ranked once per visit) and ADR 0004 (a filtered feed marks nothing as seen) settle the model. What shapes the approach today:

- **API.** `FeedService.getOrder` is one raw query over `notes`, built by `buildFeedWhereSql` and `buildFeedOrderSql`. The route takes no query params and ignores any that are sent.
- **Web.** `FeedContainer` holds a whole visit: the order query, the number of pages, the scroll counter and the sticky header with the note input. `feedOrder` takes no argument, and only opening the page, "Start over" and its retry button request it.
- **Cache.** `keepUnusedDataFor: 0` drops data once nothing uses it, and cache patches are not allowed (`CLAUDE.md`). `ask.md` still mentions a `deleteNote` patch and `feedNotes`; neither exists any more.
- **Analytics.** `PerformanceInterceptor` saves the query params of every request in `performance_events`.

**Where decisions come from.** The behavior in decisions 1 to 11 was agreed with the owner in #186, while grilling this change, and in the proposal. How the code does it, and all of decisions 12 to 15, is this design's proposal, for the owner to review. "Not confirmed one by one" lists the details that nobody has discussed with the owner.

**What was tested.** The API points were run through Prisma against the dev database, read-only. The web points marked "tested" were tried in a throwaway page with the app's own versions of React, react-router, RTK Query and Tailwind, in the desktop app's built-in browser (Chromium). Safari and Firefox were not tried.

## Goals / Non-Goals

**Goals:**

- One path for every filter, from the URL to the SQL, so that a new tier-like filter is a small addition (decision 12).
- One set of controls for the column and the sheet.
- No new dependency, and no new rule for the cache.

**Non-Goals:**

- Making the filters reusable outside the feed. The project page has none (proposal, Out of scope).
- Sharing code between the card's project picker and the filter's project list. One ticks many projects and creates new ones, the other picks one.

## How it fits together

```
tier buttons, project control      the search field's text (form state)
   |  at once                         |  400 ms after the last change, or on Enter
   v                                  v
page URL  /feed?q=react&tier=S,A                        (replaces the history entry)
   |  read on each render: the filters are the request params
   v
feedOrder({ q, tier })
   |
   v
GET /api/v1/feed/notes/order?...
   |-- 400            --> the feed's error and "Clear filters", no "Try again"
   |-- 403            --> "Project not found" and "Clear filters"
   |-- other failure  --> the feed's error, "Try again" and "Clear filters"
   |-- 200, no ids    --> "No notes match" (filtered) or "No notes yet" (unfiltered)
   `-- 200, ids       --> pages of 10 through GET /api/v1/notes?ids=
                             `-- marked as seen only when there are no request params
```

## Decisions

### 1. Every word of the keyword must appear, anywhere

The API splits `q` at whitespace and asks for every word, in any order and any case, also inside longer words. Accents count. The words go into one `EXISTS` on `text_notes`, with one `ILIKE '%word%'` per word, after escaping `\`, `%` and `_` with a backslash.

Tested: `ILIKE` ignores case for Polish and Cyrillic letters on the dev database, and escaped `%`, `_` and `\` match only themselves.

Rejected: the exact phrase (two words that aren't next to each other would find nothing), matching from the start of a word (needs a regex, and parts of compound words and URLs are harder to find), and ignoring accents (needs the `unaccent` extension, so a migration and a check on production).

### 2. No index for the keyword

The search reads one user's notes. For the largest user on the dev database, with 1,478 notes of 32 characters, explore measured about 9 ms warm and 239 ms on the first cold run. Through Prisma, one word took 21 ms and 50 words took 29 ms. An index can be added later without changing the API.

Rejected: a `pg_trgm` index (an extension, a migration, a check on production and a cost on every note write, for an index over every user's text), and measuring on a scratch database with longer notes first.

### 3. A missing project gets 403

`FeedModule` imports `ProjectsModule`, and `getOrder` calls `checkProjectAccess` when `project` is an id. The feed shows "Project not found" for a 403, as the project page does. Only the project check answers 403 on this route.

Rejected: an empty list, which looks like a real project where nothing matches, and would be a new exception to the ownership rule in `CLAUDE.md`.

### 4. A column where it fits, otherwise a sheet

The page's outer element is a size container. From 900 px of its width, CSS shows the column and hides the button; below that, the other way round. Nothing is measured in JavaScript, so nothing jumps on the first render, and switching can't restart the visit, because `FeedContainer` stays mounted.

- **The outer element, not the scroll area,** is the container, so a scrollbar that appears can't switch the layout back and forth.
- **The column sits inside the feed's scroll area** and is sticky, at most as tall as the container (`100cqh`), with its own scroll. The wheel scrolls the feed anywhere outside the column, as today.
- **Both can show** if the window grows while the sheet is open. The sheet is modal and stays until it's closed. That's rare and harmless.

Tested: the switch at 899 and 900 px, the sticky column, and scrolling a column that is taller than the page.

Rejected: a column from 768 px up (next to an open sidebar it squeezes the cards down to about 200 px), a sheet at every width (hides the filters behind a click on desktop and covers part of the feed), and a `ResizeObserver` or a media query in JavaScript (a media query doesn't know whether the sidebar is open).

### 5. Filters apply at once

Tier and project changes apply on the click. The keyword applies 400 ms after the last change or on Enter. The sheet's "Show N notes" only closes it.

Rejected: an "Apply" button in the sheet (two behaviors to build, no live count, and a rule for changes that were never applied).

### 6. Passing through the unfiltered feed marks its first notes

A visit is filtered when its order has any param. `FeedContainer` passes that to `FeedPage`, which skips its mark request. The API needs no change: marking is already a separate request.

Emptying the search field between two searches starts an unfiltered visit, whose first notes are marked. The owner accepted that: those notes did arrive in the unfiltered feed.

Rejected: applying an emptied field only on Enter or on leaving it (old results under an empty field), and marking after a delay or a scroll (changes the marking rule for every visit, so it would be a change of its own).

### 7. The project control expands in place

A button shows the current choice. It unfolds a search field and a list about 6 rows tall, and pushes the line about seen marks down. The rows are buttons, and the current one is marked as pressed. The list is mounted only while it's open, so each opening requests the projects again and starts with an empty search, like the card's picker. After a pick, the focus goes back to the control, because the row that had it is gone.

Rejected: a native select (no search; the owner chose a searchable list), a popover (a new component, and inside the phone sheet it competes with the keyboard for space), a sheet of its own (on a phone, a sheet over a sheet), and the canvas's radio buttons (they need a rule for "In a project" while none is chosen).

### 8. Filter changes replace the history entry

Every change calls `navigate` with `replace`. Rejected: an entry per change, which would let Back undo a filter but could take many presses to leave the feed.

### 9. An invalid filter in the URL goes to the API

The filters go to the API as the URL holds them, and its 400 becomes the feed's error. The web app doesn't check the URL itself, so every invalid filter takes the same path. If a URL typed by hand holds a param twice, only the first one counts.

A 400 shows "Clear filters" only, because the same filters would fail again. On this route a 400 always means an invalid filter, so the status is enough to tell it apart. Every other failure of a filtered order, such as a network error, keeps "Try again" next to "Clear filters".

Rejected: ignoring the bad part (the owner preferred to show the error), "Try again" next to "Clear filters" for a 400 (the owner dropped it while this design was written), and a separate client-side error state (a second way to the same screen).

### 10. A filter change drops open drafts

The cards of the old visit unmount, and their drafts go with them, as with "Start over". A tier change that is still waiting is sent, as on any unmount. The note input stays mounted, so its text stays.

Rejected: asking first. The feed would have to know about every card's draft, and the search field would ask in the middle of typing.

### 11. Scope and checks

- **Ships:** the badge, the line about seen marks, and the number of matches in the column. **Doesn't ship:** highlighted matches, the canvas's "In a project" choice, a visible "Search and filters" title, and the canvas's button that clears the search field (the owner left it out while the specs were written).
- "Clear filters" shows in the column and the sheet only while a filter is on.
- **Verification is by hand:** curl for each filter, and a browser pass over every scenario. Raw SQL isn't type-checked, so each filter has to be called. Rejected: Jest tests for the validation and the escaping, and tests against a real database (they need a setup that the repo doesn't have).

### 12. One shape for the filters, end to end

A new filter is one entry in each of these:

| Where | What |
| --- | --- |
| `packages/types/src/feed.ts` | a field in `GetFeedOrderQueryParams` |
| `apps/api/src/feed/feed.dto.ts` | the same field with its validation |
| `apps/api/src/feed/feed.utils.ts` | one more condition in `buildFeedWhereSql` |
| `apps/web/src/features/feed/const/feed.constants.ts` | its name in `FEED_FILTERS`, the same in the page's URL and in the request. Type checks fail without it |
| `apps/web/src/features/feed/components/FeedFilterForm.tsx` | its control |

`feedFilters.utils.ts` reads the URL by these names. It changes only for a filter with a rule of its own, as `q` has: a blank one is off.

`buildFeedWhereSql(userId, filters)` keeps the user's condition first and joins one `AND` per filter that is on. `buildFeedOrderSql` doesn't change, so a filtered list is ranked exactly like the full one.

| Filter | Condition |
| --- | --- |
| `tier` | `n.tier::text IN (…)`. An enum can't be compared with text params, so it's cast, as in the tier factor |
| `project=none` | `NOT EXISTS (SELECT 1 FROM note_projects np WHERE np.note_id = n.id)` |
| `project=<id>` | `EXISTS (… AND np.project_id = …)` |
| `q` | `EXISTS (SELECT 1 FROM text_notes t WHERE t.note_id = n.id AND t.content ILIKE … AND …)` |

Rejected: joining `text_notes` and `note_projects` (a note in two projects would show twice, and the query would need `DISTINCT`), and Prisma's `findMany` for the filters (it can't express the rotation order, so it would take a second query).

### 13. The DTO

`GetFeedOrderDto` declares the three params, all optional. The global `ValidationPipe` then rejects any other one.

- `tier` is split at the commas, as `ids` is in `GetNotesDto`, and then checked with `@ArrayMinSize(1)` and `@IsEnum(NoteTier, { each: true })`.
- `q` is trimmed, and a blank one becomes `undefined`. `q` and `project` reject a null character, which would otherwise be a 500.

### 14. Typed keywords don't go into the analytics

`performance_events` would keep every keyword, half-typed ones included, as plain text. Those rows belong to no user, so deleting an account wouldn't delete them. `getRequestPerformanceAnalyticsData` already replaces `ids` with `idsCount`; it does the same for `q`, with `qLength`. The other filters stay, since they help to explain a slow request.

Rejected: leaving `q` in, and dropping all params of this route.

### 15. The web app: the search text is form state, the URL holds the request params

**Form state and request params** are kept apart.

- **The form state** is the text in the search field. Typing changes only this text and requests nothing. After the pause, or on Enter, the text goes into the URL, trimmed.
- **The page's URL is the reactive state** that the request params are read from, and the only one. A change of the URL is what triggers a new request.
- The tier buttons and the project control have no form state. They show what the URL holds, and a click writes to it.

**Reading.** `useFeedFilters`, called once in `FeedContainer`, reads the filters from `useLocation().search`, without a blank `q`. They are the argument of `feedOrder` as they are, so each filter set has its own cache entry. The argument is `{}` for an unfiltered visit.

**Writing.** A change starts from `window.location.search`, not from the last render. The router applies URL changes as a transition, so a second click can come before the first one has rendered; read from the render, it would undo the first. Tested: S and A pressed in the same tick give `tier=S,A` and one request. The address is built by hand so that it reads `tier=S,A` and not `tier=S%2CA`. A change that gives the same address does nothing. Rejected: `setSearchParams`, which has both problems.

**The search field.** `useFeedFilters` also holds the typed text and its timer. The hook runs in `FeedContainer`, so closing the sheet doesn't drop a waiting keyword, while leaving the page does. If the pause ends while the next page is still loading, the text is dropped as well, so after Back the field shows the URL's keyword. The field shows the typed text until the URL has caught up, and from then on for as long as the URL still says the same. Without that, the old keyword comes back for a moment after each change, and typed letters could be lost.

**"Clear filters"** cancels the timer, drops the typed text and opens `/feed`.

**A new visit.**

- `feedOrder` is read through `currentData`. `data` would still hold the previous filters' list while the new one loads.
- `refetchOnMountOrArgChange: true` requests the order again when the user comes back to earlier filters.
- When the params change, `FeedContainer` sets the page count back to 1 during the render, before any request goes out for the new list. A layout effect scrolls to the top.
- The page count is kept together with the filters it belongs to. The previous list's "load more" signal can still arrive after a change, and it's ignored because its filters no longer match.
- While the order loads, the skeleton replaces the cards, so every card of the old visit unmounts.

Tested: a slow response for older filters never shows, going back to earlier filters requests the order again and starts at page 1, and the note input keeps its text.

Rejected: a `key` on the whole feed (the note input would remount and lose its text), and moving the visit into a keyed child (the counter in the header sits above the note input, so the visit's state would have to travel back up).

**Controls.** `FeedFilterForm` is rendered in the column and in the sheet and gets everything from `useFeedFilters`. The search field is `type="text"`, since `type="search"` draws a clear button of its own in some browsers. `FeedPage` becomes a `memo` component, so typing in a filter doesn't render every loaded page.

**The project's name** comes from the `projects` query, which runs only while a project is chosen or the list is open. While it loads, the control shows a placeholder bar. If it fails, the control says "Selected project". After a pick, the list closes in a transition, together with the router's new URL. Closed before it, the list would drop the projects, and the name would load once more.

**The sheet** has the same phone rules as the card's picker: the bottom side, 90% of the height, and no focus on the search field, which would open the keyboard. They move from `ProjectPicker` to `shared/components/SideSheetContent.tsx`, in a commit of its own that changes no behavior. Rejected: a copy, because the reason behind each of these lines is easy to lose. `useIsMobile` is called in `SideSheetContent` and not in its children, which mount when the sheet opens: the hook returns false on its first render, so on a phone the sheet would start to open at the right.

**The card's picker** requests the projects on each opening, also when the feed's project filter already holds them. It shows no rows until that request has finished, because replacing an old list would move them.

**The session refresh** in `shared/api/api.ts` gets an abort signal of its own. Other requests wait for the refresh too, so it has to go on when a filter change cancels the request that started it.

**Files** in `features/feed`:

| File | What |
| --- | --- |
| `utils/feedFilters.utils.ts` (new) | URL to filters and back, the number of filters on |
| `hooks/useFeedFilters.ts` (new) | the filters from the URL, the search text with its timer, the changes and "Clear filters" |
| `components/FeedFilterForm.tsx`, `FeedFilterSheet.tsx` (new) | the controls, the button with the badge and its sheet |
| `components/FeedProjectFilter.tsx`, `FeedProjectFilterList.tsx`, `FeedProjectFilterRow.tsx` (new) | the project control, its list and one row of it |
| `components/FeedFilterMessage.tsx` (new) | "No notes match" and "Project not found", each with "Clear filters" |
| `components/FeedContainer.tsx`, `FeedPage.tsx`, `api/feed.api.ts`, `types/feed.types.ts`, `const/feed.constants.ts` | changed |

`shared/components/LoadError.tsx` gains an optional second button, and its retry becomes optional. Without a retry, the line "Please check your connection and try again." doesn't show either.

**Docs.** `CLAUDE.md` changes with the code: the order route and its params, the tables that the feed's SQL reads, what may request the order again (now also a filter change), that `FeedPage` marks notes only in an unfiltered visit, and `qLength` next to the performance analytics.

## Types (`@later/types`)

`feed.ts` gains one interface and one type:

```ts
export interface GetFeedOrderQueryParams {
  q?: string;
  tier?: NoteTier[];
  project?: string;
}

export type FeedNoProject = "none";
```

`project` is `FeedNoProject` or a project's id. Both apps give their constant the type `FeedNoProject`.

The web app sends the raw text of the URL, which can be invalid, so its own param type is `Partial<Record<keyof GetFeedOrderQueryParams, string>>`. The names stay tied to the shared type.

## Data model and raw SQL

`schema.prisma` doesn't change, so there is no migration and no backfill.

One raw query changes, the one in `FeedService.getOrder`. Besides `notes.id`, `user_id`, `seen_at`, `tier` and `created_at`, it now names `text_notes.note_id`, `text_notes.content`, `note_projects.note_id` and `note_projects.project_id`. A later rename of any of these has to update `feed.utils.ts` by hand.

## Not confirmed one by one

The owner approved the specs as a whole on 2026-12-30 and didn't comment on their individual details. These are worth a look in this review:

- **From the specs:** the column shows from 900 px; `tier=` and `project=` without a value show the error; "No notes match" also shows to a user without notes; "Any project" and "No project" stay while the project list is searched; "Clear filters" leaves the sheet open.
- **New in this design:** `qLength` instead of the keyword in the analytics (decision 14); the placeholder bar and "Selected project" (decision 15); moving the sheet's phone rules out of `ProjectPicker` (decision 15).

## Risks / Trade-offs

- [The web app is released before the API] → The old route ignores query params, so a filtered feed would show every note. The API goes first (see Migration Plan).
- [Production's locale doesn't match Polish or Cyrillic letters regardless of case] → A keyword would match those letters only in the same case. #155 planned an owner's check of `lower()` in production for its index; the same check covers this.
- [Search gets slow for a user with many long notes] → Only one user's notes are read. `performance_events` shows the route's duration, and an index can follow without an API change.
- [Notes scrolled past in a filtered view come back soon in the main feed] → Accepted in ADR 0004.
- [Every pause in typing costs a request for all matching ids, and one for the first 10 notes] → Accepted for the live count. RTK Query cancels a request that is no longer needed, so the network tab can show cancelled ones. The API may still finish the query.
- [The user changes a card's tier and then a filter less than 600 ms later] → The tier is saved (decision 10), but the new list can still be built with the old tier, and it stays so until the next visit. "Start over" has the same limit. Accepted: the fix would make the feed's order query wait for the cards' saves.
- [Browsers with scrollbars that take up room] → Between 900 and about 915 px, the feed is up to 15 px narrower than 600 px. Accepted: the column keeps its 300 px and nothing jumps.
- [The user types a keyword and clicks "Feed" in the sidebar within 400 ms, with no keyword on before] → The keyword still applies after the click. It takes a very fast click. Accepted.
- [A 403 makes the web app refresh the session and repeat the request once] → Existing behavior. A missing project shows two order requests in the network tab.
- [The error for an invalid URL doesn't say which filter is wrong] → "Clear filters" is the way out. The controls can't produce such a URL.

## Migration Plan

1. Release the API. It answers the current web app as before, since a request without params returns every note.
2. Release the web app.

**Rollback:** the web app first, then the API. There is no data to undo.
