# Design

## Context

Today one request ranks notes, returns a page and changes `seen_at`. The next page is found from the changed `seen_at`, so paging and ranking depend on each other. `ask.md` holds the full analysis.

## Goals / Non-Goals

**Goals:**

- Reading never changes data.
- A change to `seen_at` affects the next visit only.
- The web app knows exactly where the list ends.

**Non-Goals:**

- A general notes list or search. `GET /api/v1/notes` only loads notes by id.
- Lists too big for one response. An id costs about 37 bytes, so 1,400 notes are about 55 KB.

## How it fits together

```
open feed / Start over
  web --> GET /v1/feed/notes/order ----> ranked ids (no write)

end of cards on screen
  web --> GET /v1/notes?ids=<next 10> --> notes (no write)
  web --> POST /v1/feed/notes/seen -----> sets seen_at
```

## Decisions

### 1. The browser keeps the order

One request returns every id. This needs no tables, expiry, cleanup or visit id.

Rejected:

- **A list per visit on the server** (option C, the recommendation in `ask.md`): small responses, but it needs a migration, about 1,400 new rows per visit, and expiry rules.
- **A permanent feed table** (option D, the CQRS idea): every note write must update it, and its order goes stale because ranking depends on the clock. It still needs a fixed list for paging.
- **A visit start time** (option B): paging would still depend on `seen_at`.
- **A web-only fix** (option A): fixes the storm, but the order still moves.

### 2. Three routes, and the old one is deleted

- `GET /api/v1/feed/notes/order` and `POST /api/v1/feed/notes/seen` live in the `feed` module.
- `GET /api/v1/notes?ids=` lives in the `notes` module.
- `GET /api/v1/feed` is deleted.

Rejected: keeping the old route for open tabs. It would keep both designs in the code.

### 3. Seen marks are a separate request

The web app marks a page after it arrives. A failure is ignored and not sent again. Those notes just come back early next time.

Rejected: marking while loading (a lost response hides notes), marking when a card is scrolled into view (changes what Seen means), resending marks, and an error message.

### 4. Ids that can't be used are skipped

Both id routes filter by `id IN (…) AND user_id = …`. One deleted note must not block the other nine. No one can read or mark another user's note, so `checkNoteAccess` isn't called here. `CLAUDE.md` records this exception.

Both accept 1 to 50 ids, matching the old page limit. Rejected: a 403 for the whole request, and a limit of 10.

`ids` in the GET route is one comma-separated value, split by a DTO `@Transform`. A missing, empty or blank value becomes an empty list, so the minimum-size rule rejects it. The POST route gives `ids` a default of `[]` for the same reason.

### 5. The web app uses two queries and one mutation

All three are in `feedApi`:

- **`feedOrder`**, a query with no argument. Its stored data is `{ ids, total }`. `ids` never changes during a visit. Deleting a note lowers `total` only, so positions don't move.
- **`feedNotes`**, an infinite query with the argument `{ visitId, ids }`.
  - The page param is an offset into `ids`, starting at 0. The next one is `offset + 10`, or `undefined` at the end. It never depends on how many notes came back.
  - `visitId` is the order's `fulfilledTimeStamp`. `serializeQueryArgs` uses only `visitId`, so the cache key doesn't hold 55 KB of ids.
  - It's skipped while the order is loading, has failed, or has no ids.
  - `onQueryStarted` marks the newest page's notes after `queryFulfilled`, if there are any.
- **`markNotesSeen`**, a mutation. Its result is ignored.

Both queries keep `keepUnusedDataFor: 0`, so leaving the page ends the visit.

`setNoteTier` and `deleteNote` find the loaded lists with `selectCachedArgsForQuery(state, 'feedNotes')` and patch each one.

Rejected: one infinite query that also loads the order. Starting over would reload every loaded page.

### 6. Starting over refetches the order

The button calls the order query's `refetch` and scrolls to the top. The skeleton shows while the order loads. The new `fulfilledTimeStamp` starts a new `feedNotes` list. It doesn't wait for pending marks (owner's choice), so the last notes may come back near the top.

Rejected: rolling into a new list automatically (brings back repeats and rounds), an end without a button, and waiting for marks.

### 7. The sentinel is observed again after each page

An `IntersectionObserver` reports only changes, so on a tall screen it stays silent after a page that doesn't fill the screen. `FeedSentinel` gets a `pageCount` prop and creates a new observer when it changes. A new observer reports its first state after layout, so it never uses an old position. The callback still checks `hasNextPage`, loading and errors.

This can't storm: each offset loads once and the list ends. Rejected: loading only after a scroll, because a tall screen would get stuck.

### 8. The counter's total is the list size

It drops on a delete and ignores creates, so the user can always reach `N/N`. The first note in an empty feed also stays hidden until the next visit (owner's choice).

Rejected: counting all owned notes (ends at 300/301), adding new notes to the end, and reloading an empty feed.

## Types (`@later/types`)

- `feed.ts`: add `FeedOrder { ids: string[] }`, `GetFeedOrderSuccessResponse`, `MarkNotesSeenRequestBody { ids: string[] }` and `MarkNotesSeenSuccessResponse`. Remove `GetFeedQueryParams`, `FeedPage` and `GetFeedSuccessResponse`.
- `notes.ts`: add `GetNotesQueryParams { ids: string[] }` and `GetNotesSuccessResponse` with `{ items: NoteEntity[] }`.

## Risks / Trade-offs

- [The id list grows with every note] → Fine for thousands of notes. If it gets too big, the list can move to the server behind the same route.
- [A note deleted on another device makes the count end early, e.g. 299/300] → Out of scope by the owner's choice.
- [A card deleted while the next page loads may reappear] → RTK adds the new page to the data it read when the request began. The risk exists today too. A reload clears it.
- [A tier changed just before starting over may miss the new ranking] → The save still happens and counts next time.

## Migration Plan

There is no database migration. Release the API, then the web app right after it. Between the two, and in tabs opened before the release, the feed shows an error until the page is reloaded with the new web app. To roll back, revert both apps.
