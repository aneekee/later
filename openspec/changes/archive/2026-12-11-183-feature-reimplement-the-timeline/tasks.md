# Tasks

Run the groups in order, one commit each. They can't run in parallel: group 2 needs group 1's routes, and group 3 deletes what group 2 stops using.

**Setup**

- **Gate:** from the repo root, `pnpm --filter api exec prisma generate && pnpm build && pnpm lint`.
- **Servers:** start `api` and `web` from `.claude/launch.json` (ports 3000 and 5175), with local Postgres running (`docker compose up -d` in `apps/api`).
- **Test users:** local sign-ups only, with one-line notes created by curl: **U0** (0 notes), **U3**, **U8**, **U11**, **U15** and **U25**. Reuse existing local ones.
- **Database checks:** `docker exec later-postgres-1 psql -U postgres -d later`.

## 1. API: the three new routes

- [x] 1.1 `packages/types/src/feed.ts` and `notes.ts`: add the types from design.md, and keep the old ones for now. Verify with `pnpm check-types`.
  - Note: `pnpm check-types` runs no tasks (no package defines the script), so `tsc` was run directly in `packages/types`, `apps/api` and `apps/web`.
- [x] 1.2 `apps/api/src/notes/` (`notes.dto.ts`, `notes.constants.ts`, `notes.types.ts`, `notes.service.ts`, `notes.controller.ts`): add `GET v1/notes?ids=` (design.md Decisions 2 and 4). Verify with curl:
  - order is kept, and a repeated id returns once;
  - missing and foreign ids are skipped, down to an empty list;
  - 50 ids give 200; 51, `ids=` and no `ids` give 400 with the spec's messages; no cookie gives 401;
  - `seen_at` is the same before and after, and every item has a tier and no rating.
- [x] 1.3 `apps/api/src/feed/` (`feed.service.ts`, `feed.controller.ts`): add `GET v1/feed/notes/order`, reusing `buildFeedWhereSql` and `buildFeedOrderSql` without a limit. Verify with curl for U25 and U0, and with no cookie (401). Set `seen_at` and `tier` in the local database to check each rotation scenario, including a note with no tier. `seen_at` must not change.
- [x] 1.4 `apps/api/src/feed/` (`feed.dto.ts`, `feed.types.ts`, `feed.service.ts`, `feed.controller.ts`): add `POST v1/feed/notes/seen`, responding 200. Verify with curl and the database:
  - own notes get a new `seen_at`; a foreign note doesn't change;
  - 50 ids give 200; 51, `[]`, `{}` and an extra field give 400 with the spec's messages; no cookie gives 401;
  - after marking S notes, a D note seen 1 day ago is listed before them.
- [x] 1.5 Run the gate, and check that Swagger (`/api/docs`) shows all three routes.

## 2. Web: one list per visit

- [x] 2.1 `features/feed/api/feed.api.ts` and `features/feed/types/feed.types.ts`: replace `feed` with `feedOrder`, `feedNotes` and `markNotesSeen` (design.md Decisions 3 and 5). In the same task, update `features/notes/api/notes.api.ts` to patch `feedNotes` and lower `total` on a delete. Verify with `pnpm --filter web exec tsc -b` after 2.4.
- [x] 2.2 `features/feed/utils/feed.utils.ts`: remove `dedupeKeepLast` and `toFeedRound`, and make `removeFeedItem` remove items only. Verify with the same type check.
- [x] 2.3 `features/feed/hooks/useFeedScrollCounter.ts`, `components/FeedScrollCounter.tsx` and `components/FeedNoteInput.tsx`: remove rounds, the served count and the created-note count. The total comes from `feedOrder`. Verify with the same type check.
- [x] 2.4 `components/FeedContainer.tsx`, `FeedSentinel.tsx` and `FeedEnd.tsx`: use the two queries, add "Start over", and observe the sentinel again after each page (design.md Decisions 6 and 7). Verify with `pnpm --filter web exec tsc -b`.
- [x] 2.5 Check loading in the browser at 375×812 and 1280×640, reading the network tab:
  - U11 and U15: scroll to the bottom repeatedly, with normal and slow responses: exactly two note requests. U8: exactly one;
  - U25: three note requests, each note once and in the fetched order, and one mark request per page with that page's ids. Two tabs each show all 25;
  - U25 at 1280×2400: page 2 loads without a scroll. Deleting cards until the end shows also loads the next page.
- [x] 2.6 Check failures in the browser, by stopping the API or temporarily making one route throw (undo this after):
  - order fails, first notes fail, and next notes fail: the right error shows, nothing retries by itself, and retry works;
  - a failed notes request sends no mark; a failed mark shows no error, isn't sent again, and scrolling still works;
  - a failed "Start over" shows the feed error.
  - Note: one temporary API middleware failed or slowed the chosen route and logged the requests; it was removed after the checks.
- [x] 2.7 Check the visit in the browser:
  - "Start over" shows for U3 and at the end of U25, not for U0. It requests the order at once and shows the new list from the top;
  - a created note doesn't show and the total stays; after "Start over" both include it. U0's first note shows only after a reload;
  - a tier change updates the card, keeps its place and sends no order or note request;
  - reload and Dashboard → Feed both request a new order and start at the top.
- [x] 2.8 Check the counter in the browser at both sizes: first page, scrolling both ways, next page, a tall card, the note input growing, deletes above and below the scroll bottom, the end at `N/N` with a full bar, no round pill, and no counter in the loading, first-error and empty states.
  - Note: deleting a card above the visible area lowers the count by 1 (8/25 to 7/24). Deleting a card that is on screen lowers only the total, because the next card slides up into its place (7/24 to 7/23). The measurement is unchanged by this change. The owner approved splitting the spec's "Deleting a scrolled note" scenario into these two cases.
- [x] 2.9 Update the feed cache rule in `CLAUDE.md`. Verify it names `feedOrder`, `feedNotes` and the cache patches, and says a create, delete or tier change must not refetch them because that would start a new visit.
- [x] 2.10 Run the gate.

## 3. Remove the old route and update the docs

- [x] 3.1 `apps/api/src/feed/` and `packages/types/src/feed.ts`: remove `GET v1/feed`, `getNextPage`, `GetFeedDto`, `GetFeedServiceDto`, `buildFeedWhere` and the old types. Verify that `curl` gets 404 from `/api/v1/feed`, and that `git grep -nE "getNextPage\b|GetFeedDto|GetFeedQueryParams|GetFeedSuccessResponse" -- apps packages` finds nothing.
- [x] 3.2 `CLAUDE.md`: replace the "not idempotent" note with the three routes, and record the exception to the ownership rule (design.md Decision 4). Verify by reading it against the code.
- [x] 3.3 `CONTEXT.md`: update Feed, Seen, Rotation and Scrolled, add **Visit**, and move **Round** to Retired terms. Verify that Feed is no longer "endless" and Seen means marked after the notes arrive.
- [x] 3.4 `openspec/specs/feed/spec.md`: update only the Purpose, which still says "endless queue". Verify with `openspec validate 183-feature-reimplement-the-timeline --strict`.
- [x] 3.5 Run the gate, then open the feed as U25 and scroll to the end once more.

## Workflow follow-up

- Release the API, then the web app right after it.
- Close #183 and #180 when the PR merges.
- When archiving, turn design.md Decision 1 into an ADR.
