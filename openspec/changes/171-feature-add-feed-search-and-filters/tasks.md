# Tasks

Run the groups in order, one commit each. Group 2 is the only one that can run in parallel: it changes only the project picker in `apps/web`, and needs nothing from the other groups. Running it at the same time as groups 1, 3, 4 or 5 needs a separate git worktree.

| Group | Needs |
| --- | --- |
| 1. API: filter the order | — |
| 2. Web: move the sheet's phone rules | — |
| 3. Web: filters from the URL | 1 |
| 4. Web: the column with search and tiers | 3 |
| 5. Web: the project control | 4 |
| 6. Web: the button and the sheet | 2, 5 |
| 7. Final checks | 6 |

**Setup**

- **Gate:** from the repo root, `pnpm --filter api exec prisma generate && pnpm build && pnpm lint`.
- **Servers:** start `api` and `web` from `.claude/launch.json` (ports 3000 and 5175), with local Postgres running (`docker compose up -d` in `apps/api`).
- **Database checks:** `docker exec -i later-postgres-1 psql -U postgres -d later -X`.
- **Test users:** register new ones with curl, set `is_verified` in the database, then log in with a cookie jar (it lasts 15 minutes). Create the notes with curl, or in bulk with SQL.
  - **UF** owns 25 notes of all five tiers. 20 contain "react": 14 of them are in no project and 6 are in one. The other 5 are in projects too. "React best practices" has 9 notes, 2 of them also in "Web performance" and at least one without "react" in its text. "Home lab" has the 2 that are left. "Empty" has none.
  - **UK** owns the notes from the scenarios of "The keyword matches every word".
  - **UX** owns an S note with "react" and one project. **U0** owns nothing. **U300** owns 300 notes, 14 of them S, and 40 projects.
- **curl:** `curl -G` with `--data-urlencode`, so that spaces, `%` and Cyrillic letters are sent correctly.
- **Slow or failing requests in the browser:** override `fetch` in the test page. Nothing temporary goes into the code.
- **Browser:** **phone** means 375×812 and **desktop** 1280×800. Keep the pane visible, since a hidden one slows down timers and frames.
- **Two mark requests in development:** React's StrictMode runs effects twice on the dev server. Count mark requests on the production build: stop `web`, then `pnpm --filter web build && pnpm --filter web exec vite preview --port 5175`.
- **Scenarios:** a requirement of `specs/feed/spec.md` named in quotes means all of its scenarios, unless some are listed after it in brackets.

## 1. API: filter the order

- [x] 1.1 `packages/types/src/feed.ts` (`GetFeedOrderQueryParams`), `apps/api/src/feed/feed.dto.ts` (`GetFeedOrderDto`), `feed.constants.ts` (the keyword's limit) and `feed.controller.ts` (`@Query()`): the three optional params with their validation (design.md Decision 13 and Types). Verify with curl as UF, reading the status and the message: "The keyword is validated" (Too long; Null character), "The tier filter takes one or more tiers" (Unknown tier; Empty value), "The project filter takes one project or none" (Invalid value) and "The order can be filtered" (Unknown field). A repeated `q` gives 400 too.
- [x] 1.2 `apps/api/src/feed/feed.utils.ts` (`buildFeedWhereSql(userId, filters)`), `feed.types.ts`, `feed.service.ts` and `feed.controller.ts`: one `AND` per filter that is on, and the escaped `ILIKE` words in one `EXISTS` (design.md Decisions 1 and 12). `buildFeedOrderSql` doesn't change. Raw SQL is checked only when it runs, so call the route with **each** filter on its own and then with all of them together. Verify with curl:
  - as UK: "The keyword matches every word", apart from Only the text;
  - as UF: "The keyword matches every word" (Only the text), "The keyword is validated" (Limit reached; Blank keyword), "The tier filter takes one or more tiers" (One tier; Several tiers), "The project filter takes one project or none" (Notes in no project; One project; Empty project) and "The order can be filtered" (Several filters; Order of the matches; Nothing matches; Another user's notes);
  - without filters: "The feed order is a list of ids" (as UF, U0 and without a cookie; `seen_at` in the database stays the same) and "Notes in projects stay in the feed".
- [x] 1.3 `apps/api/src/feed/feed.module.ts` (imports `ProjectsModule`) and `feed.service.ts`: `checkProjectAccess` when `project` is an id (design.md Decision 3). Verify with curl as UF: "The project filter checks access", with UX's project and with a made-up id; `project=none` still gives 200.
- [x] 1.4 `apps/api/src/shared/interceptors/performance.utils.ts`: save `qLength` in place of `q` (design.md Decision 14). Verify in `performance_events` after `q=react&tier=S` and after a `q` of 101 characters: the rows hold `qLength` 5 and 101, the tier is kept, and no row holds a `q`. A request to `GET v1/notes?ids=` still saves `idsCount`.
- [x] 1.5 `CLAUDE.md`: the order route takes filters and checks the project's access; the feed's raw SQL also reads `text_notes` and `note_projects`, so renaming their columns means changing `feed.utils.ts` by hand; the performance analytics save `qLength` instead of the keyword. Verify by reading it against the code.
- [x] 1.6 Run the gate, and check that Swagger (`/api/docs`) shows the three optional params on the order route.

## 2. Web: move the sheet's phone rules out of `ProjectPicker`

- [x] 2.1 `apps/web/src/shared/components/SideSheetContent.tsx` (new) and `features/projects/components/ProjectPicker.tsx`: move the side, the 90% height and the rule that keeps the focus off the search field, with the comments that explain them (design.md Decision 15). `useIsMobile` has to run before the sheet opens, as its comment says. No behavior changes. Verify in the browser on a feed card and on a project page's card: on desktop the picker opens at the right with the search field focused; on a phone it opens from the bottom, from its first frame, about 90% tall, with the search field not focused; Esc, the close button and a click outside close it, and the focus goes back to the "Projects" button.
- [x] 2.2 Run the gate, and check that `git diff` holds only the move.

## 3. Web: filters from the URL

After this group a filtered URL typed by hand works. The controls come in groups 4 to 6.

- [x] 3.1 `apps/web/src/features/feed/utils/feedFilters.utils.ts` (new), `types/feed.types.ts` and `const/feed.constants.ts`: read the filters from the URL, without a blank `q`, and count the ones that are on (design.md Decisions 9 and 12). Verify with `pnpm --filter web exec tsc -b`; its behavior is checked in 3.4 and 3.5.
- [x] 3.2 `features/feed/api/feed.api.ts` (`feedOrder` takes the params), `hooks/useFeedFilters.ts` (new: reading, and "Clear filters") and `components/FeedContainer.tsx`: the order for the current filters, read through `currentData`, and a new visit when they change (design.md Decision 15, "Reading" and "A new visit"). `components/FeedPage.tsx`: a `memo` component that skips the mark request in a filtered visit (Decision 6). Verify with `pnpm --filter web exec tsc -b`; its behavior is checked in 3.4 to 3.7.
- [x] 3.3 `shared/components/LoadError.tsx` (an optional second button and an optional retry), `components/FeedFilterMessage.tsx` (new: "No notes match" and "Project not found") and `components/FeedContainer.tsx`: the states of a filtered feed (design.md Decisions 3, 9 and 15). Verify in the browser that the error on the Projects page and on a project page looks as before, with its text and "Try again" (stop the API); the feed's states are checked in 3.5.
- [x] 3.4 Check filtered URLs in the browser, reading the network tab:
  - "The feed's filters live in its URL" (Coming back from another page; Blank keyword in the URL), and for Opening a filtered URL and The sidebar's link the notes that show;
  - "A visit keeps one order" (A note stops matching), with `/feed?project=none` and `/feed?tier=S`;
  - "The feed's note input never adds a project", the filtered case with "Home lab".
- [x] 3.5 Check the states in the browser: "An invalid filter in the URL shows an error"; "Nothing matches" (as UF and U0); "A missing project shows a message in the feed" (as UF, with a deleted project and with UX's; the order is requested twice there, because of the session refresh); "A failed load waits for the user"; "The counter shows only while notes are loaded".
- [x] 3.6 Check the marks on the production build: "A filtered visit marks nothing as seen" (Scrolling filtered notes; Filters cleared) and "Loaded notes are marked after they arrive". For the first one, `seen_at` in the database is the same before and after.
- [x] 3.7 Check in the browser that the unfiltered feed works as before, since `FeedContainer` changed: "A visit keeps one order", apart from A note stops matching; "The end of the feed offers to start over", with `/feed?tier=S` for its two filtered scenarios; "The counter starts over when the feed restarts" (Reload; Visiting the dashboard; Starting over); "Only Save and Cancel close the editor" (Clicking elsewhere; Two editors; Starting over).
- [x] 3.8 `CLAUDE.md`: the feed's filters live in the page's URL and are the argument of `feedOrder`; a filter change may request the order again too; `FeedPage` marks notes only in a visit without filters. Verify by reading it against the code.
- [x] 3.9 Run the gate.

## 4. Web: the column with search and tiers

Until group 6, a page narrower than 900 px shows no filter controls.

- [x] 4.1 `apps/web/src/features/feed/utils/feedFilters.utils.ts` (filters to an address) and `hooks/useFeedFilters.ts` (writing, and the search text with its timer): changes start from `window.location.search`, replace the history entry and do nothing when the address stays the same; the typed text stays out of the URL until the 400 ms are over or Enter is pressed (design.md Decisions 5, 8 and 15). Verify with `pnpm --filter web exec tsc -b`; the behavior is checked in 4.3 to 4.5.
- [x] 4.2 `components/FeedFilterForm.tsx` (new: the search field, the tier buttons, the line about seen marks, "Clear filters" and the number of matches) and `components/FeedContainer.tsx` (the size container and the sticky column; design.md Decisions 4 and 11). Verify in the browser: "A filter column shows where it fits" (Desktop; Scrolling; A low window, at 1280×400), and the column shows at a page width of 900 px and not at 899; "The feed header shows a scroll counter" (Desktop); `read_page` shows the column named "Search and filters".
  - The column is only 180 px tall until the project control comes, so it fits at 1280×400. "A low window" was checked at 1280×180 instead; check it again at 1280×400 with the project list open (5.1).
- [x] 4.3 Check the search field in the browser, reading the network tab: "The search field applies after a pause". There is no clear button in the field.
- [x] 4.4 Check the tier buttons in the browser: "Tier buttons turn tiers on and off". The URL reads `tier=S,A`, also after two quick clicks.
- [x] 4.5 Check a filter change in the browser, as U300 unless the scenario says otherwise:
  - "A filter change starts a new visit", "The latest filters win" (delay the order for `tier=S`), "Filter changes add no browser history", "The counter starts over when the feed restarts" (Changing a filter) and "Only Save and Cancel close the editor" (Changing a filter);
  - "The feed's filters live in its URL" (Opening a filtered URL; The sidebar's link): the controls follow the URL;
  - "Clear filters turns every filter off" (Keyword still waiting);
  - "The column shows the number of matches", also with 1 and 0 matches, and no number while the order loads or after it fails;
  - "The end of the feed offers to start over" (Starting over with filters): the controls stay the same;
  - a tier changed on a card less than 600 ms before a filter change is still saved.
- [x] 4.6 Check the marks on the production build: "A filtered visit marks nothing as seen" (All five tiers; Between two searches).
- [x] 4.7 Run the gate.

## 5. Web: the project control

- [x] 5.1 `apps/web/src/features/feed/components/FeedProjectFilter.tsx`, `FeedProjectFilterList.tsx` and `FeedProjectFilterRow.tsx` (new) and `FeedFilterForm.tsx` (under the tiers): the control that expands in place, its search and its list, and the name of the chosen project (design.md Decisions 7 and 15). Verify in the browser as UF, and as U300 for the 40 projects: "The project control expands in place" (U0 for No projects; also a name of 100 characters, cut with an ellipsis) and "The project list can be searched". After a pick, the focus is on the control.
- [x] 5.2 Check loading in the browser: "The project list loads each time it opens" and "The project control names a missing project". While the projects load, the control of `/feed?project=<id>` shows a placeholder bar; when they fail, it says "Selected project" and the feed still shows its notes.
- [x] 5.3 Check the whole column in the browser as UF: "The feed's filters live in its URL" (Setting filters), "The column and the sheet hold the same controls" (Column) and "Clear filters turns every filter off" (Clearing).
- [x] 5.4 Run the gate.

## 6. Web: the button and the sheet

- [x] 6.1 `apps/web/src/features/feed/components/FeedFilterSheet.tsx` (new: the button with its badge, and the sheet built on `SideSheetContent`) and `FeedContainer.tsx` (the button at the end of the title row, hidden by CSS where the column shows; design.md Decisions 4 and 15). Verify in the browser: "Elsewhere a button opens the filters in a sheet"; "The filter button shows how many filters are on" (the names through `read_page`); "The column and the sheet hold the same controls" (Screen reader, for the column and the sheet).
- [x] 6.2 Check the header in the browser: "The feed header shows a scroll counter" (Phone; Screen reader). Measure the header's height with the counter and the button, without the counter, and on `main`: it's the same.
- [x] 6.3 Check the sheet in the browser on a phone and at 800 px: "The sheet's Show button only closes it", also "Show 1 note", "Show 0 notes" and "Show notes" while the order loads and after it fails; "Clear filters turns every filter off" (In the sheet); the project list scrolls, and everything below it can be reached.
- [x] 6.4 Check the switch in the browser: "A filter column shows where it fits" (Collapsing the sidebar), with an open text editor and a filter on. Widening the window with the sheet open keeps the sheet and requests no order.
- [x] 6.5 Run the gate.

## 7. Final checks

- [x] 7.1 Walk through scenario S2 of `ask.md` on the production build as UF, on desktop and on a phone: `/feed?q=react&project=none` shows 14 matches; tick some of them into "React best practices"; they keep their places, and no mark request is sent; "Clear filters" starts a normal visit, whose first notes are marked.
- [ ] 7.2 Safari on a Mac, by hand with the owner: a Claude Code session can't operate Safari, and the design was tried only in Chromium. Prepare the servers, ask the owner to check that the search field has no clear button and that the column looks right, and write the results and the Safari version under this task. The iPhone check comes after the release (see "Workflow follow-up").
  - Skipped by the owner's decision on 2026-12-30.
- [x] 7.3 Run `openspec validate 171-feature-add-feed-search-and-filters --strict` and the gate, and check that `git diff main` holds nothing temporary.

## Workflow follow-up

Owner only, in this order:

- Before the release, and so before the merge (each merge to `main` deploys): check on the production database that this returns true. It only reads:
  ```sql
  SELECT 'Łódź' ILIKE '%ŁÓDŹ%' AND 'Книги' ILIKE '%книги%';
  ```
  If it returns false, the keyword would match Polish and Cyrillic letters only in the same case. Don't release then; the condition in `feed.utils.ts` needs another collation, which changes the design.
- Release the API, and check that it is live: the order route answers `tier=X` with 400.
- Release the web app after that. If the merge deploys both at once, hold the web deployment back until the API is live.
- After the release, check the live site in Safari on an iPhone, where a local check would need the local network's address and a changed login cookie: the filter sheet looks right; opening it leaves the keyboard closed until the search field is tapped; the search field has no clear button; the project list can be used with the keyboard open. A problem found there gets its own issue.
- To roll back, revert the web app first, then the API.
- Close #171 when the PR merges. #156, which this change replaces, is already closed.

When archiving:

- ADR 0004 already covers the hard-to-reverse decision here. Check the others again then.
- `CONTEXT.md` already describes filtered visits. No new term is expected.
