# Tasks

Run the groups in order, one commit each. Group 4 is the only one that can run in parallel: it changes only `apps/web` and needs nothing from groups 1 to 3. Running it at the same time needs a separate git worktree.

| Group | Needs |
| --- | --- |
| 1. Database | — |
| 2. API: projects | 1 |
| 3. API: notes in projects | 2 |
| 4. Web: move the card | — |
| 5. Web: Projects page | 2 |
| 6. Web: chips and picker | 3, 4, 5 |
| 7. Web: project page | 6 |
| 8. Web: rename and delete | 7 |
| 9. Final checks | 8 |
| 10. Simplify after the review | 9 |
| 11. Queries and invalidation | 10 |
| 12. The deleteNotes flag | 11 |

**Setup**

- **Gate:** from the repo root, `pnpm --filter api exec prisma generate && pnpm build && pnpm lint`.
- **Servers:** start `api` and `web` from `.claude/launch.json` (ports 3000 and 5175), with local Postgres running (`docker compose up -d` in `apps/api`).
- **Test users:** register new ones with curl, set `is_verified` in the database, then log in with a cookie jar (it lasts 15 minutes). **U25** owns 25 notes; **UX** owns one note and one project, for the 403 checks.
- **Database checks:** `docker exec -i later-postgres-1 psql -U postgres -d later -X`.
- **Slow or failing requests:** a temporary API middleware that delays a route by a few seconds, or makes it fail with 500 or without a response. Remove it after each group's checks, and check that `git diff` doesn't hold it. _Applied differently: the slow and failing requests were made by overriding `fetch` in the test page, so the API never got a temporary middleware._
- **Phone** means 375×812 and **desktop** 1280×800 in the browser pane.

## 1. Database

- [x] 1.1 `apps/api/prisma/schema.prisma`: add `Project` and `NoteProject`, and the `projects` relations on `User` and `Note` (design.md, Data model). Create the migration with `pnpm db:migrate:local --create-only --name create_projects_tables` in `apps/api`, and add the `projects_user_id_lower_name_key` index to it by hand. If the owner has already run the locale check and it returned false, use the ICU form of the index (design.md, Migration Plan, step 1). Verify that the SQL only creates the two tables, their keys and indexes, and changes no existing table.
- [x] 1.2 Apply it with `pnpm db:migrate:local`, then check in the database: inserting "rEACT" after "React" for one user fails and for another user works; "ŁÓDŹ" after "Łódź" and "КНИГИ" after "Книги" fail; another `prisma migrate dev --create-only` is empty (delete that empty migration and the test rows).
- [x] 1.3 Run the gate.

## 2. API: create, list and rename projects

- [x] 2.1 `packages/types/src/projects.ts` (new, exported from `index.ts`): the types for listing, creating and renaming projects (design.md, Types). Verify with `pnpm --filter api exec tsc --noEmit` after 2.2.
- [x] 2.2 `apps/api/src/projects/` (`projects.module.ts`, `projects.controller.ts`, `projects.service.ts`, `projects.dto.ts`, `projects.types.ts`, `projects.utils.ts`, `projects.constants.ts`) and `app.module.ts`: `GET`, `POST` and `PATCH v1/projects`, and `checkProjectAccess`, with the service exported from the module (design.md Decisions 2 and 3). Verify with curl as U25:
  - creating `"  React best practices "` gives 201, the trimmed name and `noteCount` 0; 100 characters give 201; 101, `""`, `"   "`, `{}`, a null character and an extra `color` give 400 with the messages in the projects spec and create nothing;
  - a taken name in another case, Polish and Cyrillic included, gives 409 `"You already have a project with this name"` on create and on rename; two creates of "Rust" and "rust" sent at the same time give one 201 and one 409, which also shows that the code `P2002` is caught; a name only UX has gives 201;
  - a rename gives 200 with the trimmed name and the same `createdAt` and `noteCount`; changing only the case gives 200;
  - the list is newest first, holds no project of UX, and is empty for a new user;
  - renaming UX's project or a made-up id gives 403 `"You don't have access to this project"` and changes nothing; without a cookie, all three routes give 401.
- [x] 2.3 Docs: name `projects` in the lists of capabilities in `CLAUDE.md`, `openspec/config.yaml` (the proposal rule) and `docs/sdd-workflow.md` (lines 7 and 120), and mention projects and the two tables in `CLAUDE.md`'s "What this is" and "One database". Verify with `git grep -n "dashboard" -- CLAUDE.md openspec/config.yaml docs/sdd-workflow.md` that no list of capabilities misses it.
- [x] 2.4 Run the gate, and check that Swagger (`/api/docs`) shows the three routes with their bodies.

## 3. API: notes in projects

- [x] 3.1 `packages/types/src/notes.ts` and `projects.ts`: the rest of design.md's Types. `apps/api/src/notes/notes.utils.ts` and `notes.types.ts`: `NOTE_SELECT` and `mapToNoteEntity` return `projects`, ordered by when they were added. Verify with curl that `GET v1/notes?ids=`, create and edit return `projects`, and `[]` for a note in none.
- [x] 3.2 `apps/api/src/notes/` (`notes.module.ts`, `notes.controller.ts`, `notes.service.ts`, `notes.types.ts`): `PUT` and `DELETE v1/notes/:noteId/projects/:projectId` (design.md Decision 3). Verify with curl as U25:
  - adding a note to a second project gives 200 and puts it last in `projects`; repeating an add or a removal gives 200 and changes nothing, the order included; a removal keeps the note and its other projects;
  - UX's note or a made-up one gives the note's 403, UX's project or a made-up one gives the project's 403, and nothing changes; no cookie gives 401;
  - `tier`, `seen_at` and `created_at` in the database and `GET v1/feed/notes/order` are the same before and after, and the order still lists all 25 notes;
  - `noteCount` counts a note in two projects in both; after a rename, the note's `projects` hold the new name.
- [x] 3.3 `apps/api/src/notes/notes.dto.ts` and `notes.service.ts`: move `content` to a base `NoteContentDto`, add the optional `projectId` to `CreateNoteDto` only, and create the note with its membership in one write (design.md Decision 4). Verify with curl: with U25's project, 201 with tier D and that project, and the next order lists the note; without `projectId`, `projects` is empty; UX's project or a made-up one gives 403, `5` gives 400 `"projectId must be a string"`, a null character gives 400, and none of them creates a note; `PATCH v1/notes/:id` with `projectId` gives 400 `"property projectId should not exist"`, and an edit keeps a note's two projects in order.
- [x] 3.4 `apps/api/src/projects/`: `GET v1/projects/:projectId/notes` (design.md Decision 3). Verify with curl: notes of mixed tiers and dates come S to D and then oldest first; an empty project gives `noteCount` 0 and no items; a project with 200 notes returns all 200; two requests give the same answer and leave every `seen_at` alone; the 403s and the 401 as in 2.2.
- [x] 3.5 `apps/api/src/projects/`: `DELETE v1/projects/:projectId` with `deleteNotes` (design.md Decision 5). Verify with curl on a project with 9 notes, 2 of them also in another project:
  - without the flag and with `false`, the project goes, all 9 notes stay with the same tier and `seen_at`, and their `projects` no longer hold it;
  - with `true`, the project and 7 notes go, the other 2 stay in their other project, and U25's notes outside the project stay;
  - `deleteNotes=yes` and `force=true` give 400 with the messages in the projects spec and delete nothing; the 403s and the 401 as in 2.2;
  - deleting a note that is in two projects keeps both projects and lowers each `noteCount` by 1.
- [x] 3.6 `CLAUDE.md`: in "Ownership checks", add `checkProjectAccess` and the bulk delete as the third exception; in the list of routes, add the membership routes, `projectId` on create and the `projects` module. Verify by reading it against the code.
- [x] 3.7 Run the gate, and check that Swagger shows the new routes and that the edit route's body has only `content`.

## 4. Web: move the note card to `features/notes`

- [x] 4.1 Move and rename the files and constants in design.md Decision 13's table, and update the imports in `FeedContainer.tsx` and `notes.api.ts`. `NoteInput` takes `projectId`, `placeholder` and `onCreated` in group 7, not here. Verify that `git grep -nE "FeedItem|FeedTierSlider|DeleteFeedNoteDialog|FeedNoteInput|FEED_TIER" -- apps/web` finds nothing, and that `git diff -M` shows only renames, names and imports.
- [x] 4.2 `features/notes/api/notes.api.ts`: replace the repeated loops over `feedNotes` with one helper that changes the items of every loaded list (design.md Decision 7), and drop `removeFeedItem` from `feed.utils.ts`. Verify in the browser as U25: a tier change, an edit and a deletion still show on the card, the counter's total drops by 1 only for the deletion, and no order or note request is made.
- [x] 4.3 Run the gate.

## 5. Web: the Projects page

- [x] 5.1 `features/projects/api/projects.api.ts`, `features/projects/types/projects.types.ts`, `features/projects/const/projects.constants.ts` (`PROJECT_NAME_MAX_LENGTH`) and `store.ts` (reducer and middleware): `projectsApi` with the `projects` query and `createProject`, with the tag and the cache patch in design.md Decision 7. Verify with `pnpm --filter web exec tsc -b`.
- [x] 5.2 `features/projects/pages/Projects.page.tsx` with its components, the lazy route in `App.tsx` and the link in `widgets/AppSidebar.tsx`. Verify in the browser on a phone and on desktop:
  - "Projects" with a layers icon sits between Feed and Dashboard, opens the page and is marked as active;
  - rows show names and counts, newest first, with "1 note" for one; a 100-character name is cut; a row's address is `/projects/<id>` (the page itself comes in group 7);
  - Enter and Create each add a project at the top with "0 notes", clear the field and stay on the page; a blank name disables Create and Enter sends nothing; the field takes 100 characters at most;
  - a taken name shows the 409 message as a toast, a request without a response shows "Project create failed", and both keep the text;
  - a user without projects sees the field and "No projects yet"; with the API stopped, the page shows an error, and "Try again" loads the list once it's back.
- [x] 5.3 Run the gate.

## 6. Web: chips and the picker on the card

- [x] 6.1 In `apps/web`, run `shadcn add popover checkbox`. Fix the `cn` import in both files, remove the `cn` package it adds, and refuse to overwrite existing files. Verify that `git status` shows only the two new files under `shared/components/ui`, and that `package.json` and the lockfile didn't change.
- [x] 6.2 `features/notes/api/notes.api.ts` and `types/notes.types.ts`: `addNoteToProject` and `removeNoteFromProject`, which patch one entry in `projects` in every loaded list. `features/notes/hooks/useNoteProjects.ts`: design.md Decision 6, with a missing `projects` treated as empty. Verify with `pnpm --filter web exec tsc -b`.
- [x] 6.3 `features/projects/components/ProjectChips.tsx` and `features/notes/components/NoteCard.tsx`: the chips as labels (design.md Decision 9). Verify in the browser on the feed, with notes in 0, 1, 2 and 5 projects: order as added, and no chip row without projects; on desktop all 5 show and wrap; on a phone two show with "+3", which expands only that card, and a card with 2 has no "+N"; a 100-character name is cut on one line with its full name as the title; tapping a chip does nothing; `read_page` shows the chips as text.
- [x] 6.4 `features/projects/components/ProjectPicker.tsx` (trigger, popover or sheet) and its list, added to `NoteCard.tsx` between the edit and delete buttons (design.md Decision 10). Verify in the browser:
  - the footer shows edit, "Projects", delete in that order on a phone and on desktop;
  - desktop: a popover opens by the button with the search field focused; phone: a sheet about 90% of the screen's height opens with the search field on top and not focused;
  - with projects A, B, C, D (newest first) and the note in B and D, it lists B, D, A, C; ticking C moves nothing; opening it again lists B, C, D, A;
  - "REACT" finds only "React best practices"; opening the picker again shows an empty field and all projects;
  - `read_page` shows each row as a checkbox with the project's name; with the list request failing, an error with "Try again" shows.
- [x] 6.5 Verify ticking in the browser, reading the network tab:
  - a tick and an untick show at once on the card and in the picker, send one request each and leave the picker open; with slow requests, three ticks are sent without waiting for each other;
  - with a slow request, tick then untick: the second request starts after the first ends, and the note ends up out of the project;
  - a project deleted in another tab shows the 403 message and reverts; with two ticks of which the second gets no response, the first stays and "Couldn't change the note's projects" shows;
  - with a slow request that fails, confirming the note's deletion first shows no toast about projects;
  - the card keeps its place, the counter's total doesn't change, and no order or note request is made; a tier change, an edit and a tick sent together all show in the end; a tick during an edit keeps the editor and its draft.
- [x] 6.6 The picker's "Create '…'" (design.md Decision 11). Verify in the browser:
  - a new name shows it, and choosing it creates and ticks the project, keeps the picker open, removes the option and adds the chip;
  - with "React", typing "rEACT" shows no option; with "React best practices", typing "react" shows the project and the option, and Enter creates nothing; with no match, Enter creates and ticks; with the list loading or failed, there is no option;
  - a name taken in another tab shows the 409 message and keeps the text; when adding the note fails, the project stays unticked, the card has no chip and a toast shows.
- [x] 6.7 Check in the browser that a note created in the feed's input sends no `projectId`, and that the Projects page shows the new count after a tick in the feed.
- [x] 6.8 `CLAUDE.md`: the feed cache rule names project changes (they patch only `projects`). Verify by reading it against `notes.api.ts`.
- [x] 6.9 Run the gate.

## 7. Web: the project page

- [x] 7.1 `features/projects/api/projects.api.ts`: the `projectNotes` query (fresh on every open, nothing kept). `features/notes/api/notes.api.ts`: the helper also covers the loaded `projectNotes` lists, and `createNote` with a `projectId` puts the note on top of that list (design.md Decisions 7 and 8). Verify with `pnpm --filter web exec tsc -b`.
- [x] 7.2 `features/projects/pages/Project.page.tsx` with its container and header, the lazy route `/projects/:projectId` in `App.tsx`, and the card's project page variant: links for other projects, no own chip. Verify in the browser on a phone and on desktop:
  - the header shows the name, "9 notes", a link to the Projects page and the note input; the cards come S to D and then oldest first; the sidebar's "Projects" is active;
  - a note in two projects shows only the other project's chip, and clicking it opens that project with none of the first one's cards; a note only in this project has no chip row; "+N" doesn't count the page's own project;
  - an empty project shows "0 notes", the input and "No notes in this project yet";
  - a made-up id and UX's project show "Project not found" with a link; with the API stopped, an error with "Try again" shows, and it loads the notes once the API is back.
- [x] 7.3 Check the cards in the browser: moving the last card from D to S leaves it last, and opening the page again moves it up; an edit, a deletion (the count drops by 1) and the picker work as in the feed; an open draft is gone after leaving the page; no request to `v1/feed/notes/seen` is made, and `seen_at` in the database and the feed's order are the same before and after reading the page.
- [x] 7.4 `features/notes/components/NoteInput.tsx` (`projectId`, `placeholder`, `onCreated`) and the "Just added" label. Verify in the browser: Enter sends one request with the `projectId`; the card shows on top with tier D and the label, and the count grows by 1; a second note goes above the first; opening the page again sorts both in without labels; a failed create keeps the text and shows a toast; the feed's input still sends no `projectId` and shows no card.
- [x] 7.5 The dimmed card with "Removed from this project" and Undo. Verify in the browser: unticking the page's project keeps the card in place, dims it and lowers the count by 1; Undo brings it back and raises the count; a failed removal undims it and shows a toast; the dimmed card's tier, editor, picker and delete work; opening the page again doesn't show the note.
- [x] 7.6 `CLAUDE.md`: the cache rule covers `projectNotes` (loaded when the page opens and by its retry button, only patched after that), and the routes list names `/projects` and `/projects/:projectId`. Verify by reading it against the code.
- [x] 7.7 Run the gate.

## 8. Web: rename and delete a project

- [x] 8.1 `features/projects/api/projects.api.ts` (`renameProject`, which also patches the name in the loaded `projectNotes`) and the header's rename field (design.md Decision 12). Verify in the browser on a phone and on desktop: Rename shows a focused field with the name; Enter and Save send one request and then show the new name, with no flash of the old one; with a slow request the field can't be edited; Esc and Cancel send nothing; a blank name disables Save and Enter sends nothing; an unchanged name closes it without a request; a taken name shows the 409 message and a request without a response shows "Project rename failed", both with the field open; the Projects page and the picker then show the new name.
- [x] 8.2 `features/projects/api/projects.api.ts` (`deleteProject`) and `features/projects/components/DeleteProjectDialog.tsx`. Verify the dialog's text in the browser: with 7 notes only here and 2 also elsewhere, the checked checkbox and the second line; with 1 and 1, the singular texts; with none only here, and with an empty project, no checkbox; with none elsewhere, no second line; after ticking a second project on one of the 7, or unticking this one, 6.
- [x] 8.3 Verify confirming in the browser: with the checkbox on, the request has `deleteNotes=true`, the Projects page opens without the project, and the 7 notes are gone from the feed; with it off, the notes are still in the feed; Cancel deletes nothing; with a slow request the dialog can't be closed; a failed request keeps it open with "Project delete failed"; Back from the Projects page doesn't open the deleted project; a note added to a second project in another tab after the page loaded survives a deletion with the checkbox on.
- [x] 8.4 Run the gate.

## 9. Final checks

- [x] 9.1 Large project: seed a project with 200 notes of mixed tiers and lengths, a third of them in 3 or more projects, and open it on a phone-sized screen with the CPU throttled 4×, if the browser allows it. Verify: one notes request; all 200 cards are there; scrolling to the end, a tier change, opening the picker, an edit and adding a note respond without a visible freeze. Write the measured load time under this task. If it's slow, stop and report it to the owner instead of adding paging.
  - Measured on 375×812 in a headless Chromium with the CPU throttled 4× (the in-app browser can't throttle), with the API on the same machine, so without a phone's network. The production build opens the page with all 200 cards in about 0.7 s (0.83 to 0.85 s the first time). The notes request takes about 15 ms of it. The dev build takes 1.8 s.
  - After that, scrolling to the end, a tier change, a tick and an edit block nothing (slowest frame 25 ms). Three actions have one short pause: opening the picker's sheet 0.3 s, closing it 0.2 s, adding a note 0.2 s. Judged not slow, so nothing was added. Not tried on a real phone.
- [ ] 9.2 **Not done, left to the owner** (no Xcode or iOS Simulator on this machine). Phone keyboard: on the iOS Simulator or a real phone, open the picker's sheet. The keyboard stays closed until the search field is tapped, and then the field and the first rows stay visible above it. If neither is available, say so under this task and leave the check to the owner.
- [x] 9.3 Walk through scenarios S1, S3 and S4 of `ask.md` in the browser from start to end, then run `openspec validate 155-feature-add-note-projects --strict` and the gate, and check that no temporary middleware is left in `git diff main`.

## 10. Simplify after the review of PR 190

Groups 5 to 8 describe what was built first. This group replaces parts of it, and groups 11 and 12 replace parts of this one. Where they differ, the later group and the specs win.

- [x] 10.1 `packages/types/src/projects.ts` and `apps/api/src/projects/`: deleting a project takes `noteIds` in the body instead of `deleteNotes` (design.md Decision 5). Verify with curl on a project with 9 notes, 2 of them also in another project: without a body and with an empty list all 9 stay; with all 9 ids, 7 go and 2 stay; an unlisted note, a note outside the project, UX's note and a made-up id stay; `"n1"`, a null character and `deleteNotes` give 400 and delete nothing; the 403s and the 401 as in 2.2.
- [x] 10.2 `apps/web/src/shared/api/api.ts` and the three api files: `afterSaves`, without `patchReplay.ts` and the `patch*` helpers, and without the tier and text patches; `useBatchedTier.ts` and `useNoteEditor.ts` hold their values (design.md Decision 7). Verify in the browser with a slow save: a tier changed on a project page shows on the page of another project opened at once; a note ticked into a project shows on that project's page opened before the save ends; the Projects page shows the new count; a tier and a text saved while the feed loads its next page stay.
- [x] 10.3 `setNoteProject` and `useNoteProjects.ts` (design.md Decision 6), and a created project shown by the refetch alone (Decision 11). Verify in the browser: a tick shows at once; a second click during the save does nothing; three projects save at the same time; a failure reverts only its own project with a toast; Undo works; creating from the picker ticks the project and can't be sent twice.
- [x] 10.4 `ProjectPicker.tsx`: the sheet at every width, without `ui/popover.tsx` (design.md Decision 10). Verify in the browser: on desktop it opens at the right with the search field focused, and the first tick moves no row; on a phone it is as before; a note create that ends while it is open doesn't close it.
- [x] 10.5 `ProjectHeader.tsx` and `ProjectRenameForm.tsx` (design.md Decision 12). Verify the rename checks of 8.1 in the browser.
- [x] 10.6 `DeleteProjectDialog.tsx`: send the counted ids. Verify in the browser: the request holds them; a note added from another device after the page loaded stays; a note whose untick is still being saved stays.
- [x] 10.7 One `LoadError` in `shared/components` for the feed and the projects pages; `NoteInput` takes the focus before its save. `CLAUDE.md`: the ownership exception and both cache rules. Verify with `git grep` that nothing names the removed files and helpers.
- [x] 10.8 Run the gate, `pnpm check-types`, the API's tests and `openspec validate 155-feature-add-note-projects --strict`.
  - The browser checks ran in a headless Chromium with slowed-down requests, because animation frames are throttled in the hidden in-app browser pane.
  - Four API test files fail before they run any test, because jest can't resolve `src/…` and `generated/…`. No test or jest file changed here. The other tests pass.

## 11. Queries and invalidation in place of cache patches

- [x] 11.1 `apps/web/src/shared/api/api.ts`, `store.ts` and the five `*.api.ts` files: one API with tags, without `afterSaves`, `updateQueryData` and `onQueryStarted` (design.md Decision 7). Verify with `git grep` that none of the three is left, and in the browser that login, logout, the Dashboard and the Projects page work.
- [x] 11.2 `features/feed`: a query per page (`FeedPage.tsx`, `FeedContainer.tsx`, `FeedSentinel.tsx`) and the counter's loaded notes (`useFeedScrollCounter.ts`). Verify in the browser with 25 notes or more: three note requests and three mark requests to the end; a deletion and a tick each request one page again and mark nothing; a tier change and an edit request nothing; the counter stays at N/N after a deletion at the end; a failed next page shows "Retry" and loads once; "Start over" shows the new order from the top; deleting every note shows "That's all for now".
- [x] 11.3 The picker: `ProjectPicker.tsx`, `ProjectPickerList.tsx` and `NoteCard.tsx`, without `useNoteProjects.ts` (design.md Decision 6). Verify in the browser: the checkbox shows at once and the chip after the save; three quick ticks are all saved; a tick clicked twice ends unticked; a failure sets only its own checkbox back, with a toast; a created project is ticked.
- [x] 11.4 The project page: `ProjectContent.tsx`, `ProjectContainer.tsx`, `ProjectHeader.tsx`, `NoteInput.tsx` and `DeleteNoteDialog.tsx` (design.md Decision 8). Verify in the browser: a retiered card keeps its place when another note is ticked, added or deleted; two new notes show on top, newest first, with "Just added"; unticking the page's project removes the card and shows the toast, and Undo puts it back in place; the count and the delete dialog's numbers follow; deleting the project makes no request for its notes; a note ticked into a project shows on that project's page opened before the save ends.
- [x] 11.5 `CLAUDE.md`: the shared API, its tags and what must not be invalidated. Verify by reading it against the code.
- [x] 11.6 Run the gate, `pnpm check-types` and `openspec validate 155-feature-add-note-projects --strict`.
  - The browser checks ran against the local API in a headless Chromium at 1280×800 and 375×812, because the hidden in-app browser pane throttles animation frames. Not tried on a real phone. The dev server sends each mark request twice, because React's StrictMode runs effects twice; the production build sends one.

## 12. Back to the deleteNotes flag

- [x] 12.1 `packages/types/src/projects.ts`, `apps/api/src/projects/`, `apps/web/src/features/projects/` (`projects.api.ts`, `projects.types.ts`, `DeleteProjectDialog.tsx`, `ProjectHeader.tsx`) and `CLAUDE.md`: deleting a project takes `?deleteNotes=true` instead of `noteIds` in the body (design.md Decision 5). Verify against the API: without the flag and with `false` all the notes stay; with `true`, 7 of 9 go and the 2 in another project stay, and so do the notes outside the project; `deleteNotes=yes` and `force=true` give 400 and delete nothing; another user's project gives 403. Verify in the browser: the checkbox on sends `true`, off sends `false`, and the dialog's texts are as before.
- [x] 12.2 Run the gate and `openspec validate 155-feature-add-note-projects --strict`.

## Workflow follow-up

Owner only, in this order:

- Best before group 1, and at the latest before merging: run design.md's locale check on the production database (Migration Plan, step 1). If it returns false, the index needs its ICU form first.
- Run `pnpm db:migrate:prod` in `apps/api` before the new API is released.
- Release the API, then the web app.
- Create a project on production and try its name in another case, with a Polish or Cyrillic letter: it gets 409.
- Close #155 when the PR merges, and tell #171 that projects are available.

When archiving:

- No Decision here looks like a new ADR: ADR 0003 already covers the hard-to-reverse ones. Check again then.
- `CONTEXT.md` already defines Project. No new term is expected.
