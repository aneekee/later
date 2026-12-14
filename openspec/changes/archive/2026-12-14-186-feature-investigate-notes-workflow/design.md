# Design

This change is design-only (`skip_specs: true`). The motivation and scope are in `proposal.md`. This file holds what the ask (`ask.md`) wants as the result of #186: the usage scenarios, the requirements and the design solution. It also gives each of the three follow-up changes a starting point.

The **Decisions** were agreed while grilling in the explore session. The **Follow-up changes** section is a proposed direction. Each follow-up re-grills its own part and writes its own specs, and it may change the sketch. It still holds to the Decisions, unless it supersedes the matching ADR.

## Context

What exists today, as far as it shapes this design:

- **Notes.** A note is a `notes` row (`tier`, `seen_at`, `created_at`) plus a `text_notes` row (`content`). `v1/notes` can create a note, load notes by id (`GET ?ids=`), set a tier and delete a note. There is no route that changes the text. `CreateNoteDto` allows 1 to 1000 characters (`NOTE_MAX_LENGTH`) and no blank text.
- **Feed.** `GET v1/feed/notes/order` ranks all of the user's notes with raw SQL: `buildFeedWhereSql` (only `WHERE n.user_id = …`) and `buildFeedOrderSql`, both in `apps/api/src/feed/feed.utils.ts`. The web app keeps that list for the visit (ADR 0002). It loads notes 10 at a time and, after each load, sends `POST v1/feed/notes/seen` from `feedNotes.onQueryStarted` in `feed.api.ts`.
- **Web cache rule.** Note mutations patch the feed cache and never refetch it (`notes.api.ts`). `deleteNote` patches `feedOrder` with the argument `undefined`, because the order query takes no argument today.
- **Layout.** The feed is one centered column (`max-w-150`) with a sticky header: the title row with the counter, then the note input. The feed spec says showing the counter must not change the header's height. The sidebar has two links, Feed and Dashboard.
- **History.** Before #157, every note lived in exactly one chat. #157 replaced chats with the flat feed. The owner keeps the feed as the main UI, because reading, tiering and capturing all happen on one page, mostly on a phone. What the feed can't do is deep work across notes from different months.

## Usage scenarios

|                            | Where                                   | What the owner does                                                                                                                                                                                                                                                              | Needs  |
| -------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **S1: midday scroll**      | `/feed` on mobile, unfiltered           | Reads, tiers and captures notes, as today. Spots a note that belongs to "React best practices", opens the card's project picker and ticks the project, or types a new name and picks "Create '…'". A chip shows on the card, and the note keeps its place in the feed.           | F2     |
| **S2: building a project** | `/feed?q=react&project=none` on desktop | Filters the feed down to notes that match "react" and are in no project yet. The counter shows the number of matches. Ticks the relevant notes into "React best practices". Nothing is marked as seen. Clearing the filters starts a normal visit.                               | F2, F3 |
| **S3: deep work**          | `/projects/<id>`, evening, 1 to 2 hours | Reads all of the project's notes, S first and then oldest first. Edits their text, retiers them, deletes used-up ones, unticks ones that don't fit and adds new notes from the page's input. Does the research and the write-up in Obsidian, by hand. Nothing is marked as seen. | F1, F2 |
| **S4: finishing**          | `/projects/<id>`                        | Deletes the project. The dialog's checkbox, on by default, also deletes its N notes that aren't in another project. For a dropped topic, the owner unticks it and the notes stay in the feed.                                                                                    | F2     |

## Goals / Non-Goals

**Goals:**

- Agree on the processing workflow and the product decisions behind it, with the alternatives that were rejected.
- Give each follow-up change a scope, requirements and a technical sketch, detailed enough to seed its issue and its `ask.md`.
- Name the ADRs and the `CONTEXT.md` changes that this change writes when it is applied.

**Non-Goals:**

- Final route names, DTOs, error messages and UI copy. Each follow-up's specs set them.
- Delta specs. Each follow-up writes its own.
- Measuring search performance. F3 does that on a scratch database before it decides on an index.

## Decisions

### D1. Later is for capturing, triaging and grouping notes

Research and write-ups happen in Obsidian. A note's text becomes editable (F1). "Making notes more advanced" also means more tier-like params, added one at a time as the need shows up, so the filter design must make a new param cheap to add (see F3).

- _Rejected:_ **Only in Obsidian.** Notes stay as captured, with no editing in Later. Fixing a note's wording would then mean deleting it, which loses its tier and its place in the rotation.
- _Rejected:_ **Grow topics in Later first.** Notes would be edited and get child notes until a topic becomes a small tree, and only the final write-up would go to Obsidian. That needs links and a note page, and it doubles the scope (see D10).

### D2. The feed stays as it is

The feed stays the core flow: reading, tiering and capturing, mobile first. Deep work on many notes gets its own page (D6) instead of reshaping the feed.

- _Rejected:_ **Bending the feed into a deep-work tool.** The owner's answer was that the feed works because it is simple to read, tier and capture from, especially on a phone.

### D3. A new entity, Project, that works like a label

A user has projects. A note can be in any number of projects, including none, and several projects can be active at once. A project is a label with its own page, not a folder: a note has no single home.

- _Rejected:_ **At most one project per note (a folder).** It's the rule chats had before #157, applied to grouped notes. One note often belongs to two topics.
- _Rejected:_ **One active project at a time.** It's simpler on the card (a toggle, no picker), but the owner fills several projects in the same week.
- _Rejected:_ **Tags (ask 2.2).** There's no entity to manage, but tags need deduplication, and a topic would only be a filtered feed, with no page of its own for deep work.
- _Rejected:_ **Grouping through parent and child links (ask 2.3).** It needs readable codes and a note page. Links stay a separate idea (D10).

### D4. Notes in projects keep rotating in the feed

The feed ranks every note as before. A card shows one chip for each project its note is in, and each chip links to the project's page.

- _Rejected:_ **Hiding notes that are in a project from the feed.** The feed would become an inbox of unsorted notes, but notes in a stalled project would never come back.
- _Rejected:_ **A feed toggle, "Hide notes in projects".** More UI and spec work than either option. The "in no project" filter (D8) covers hunting for unsorted notes.

### D5. The card gets a project picker

The picker lists the user's projects. Ticking a project adds the note to it, and unticking removes it. Typing a name that doesn't exist offers "Create '…'", which creates the project and adds the note in one step.

- _Rejected:_ **Creating projects only on the Projects page.** It would mean fewer near-duplicate projects, but starting a topic from the note that sparked it would take a detour. Case-insensitive unique names (A2) handle the duplicates.

### D6. Each project has its own page

`/projects/<id>` lists all of the project's notes, sorted by tier from S to D, and within a tier oldest first, so a thought reads in the order it formed. Its cards have the same actions as feed cards: tier, delete, edit (F1) and the project picker. Opening the page marks nothing as seen. The page's note input creates a note in the project, and the note shows at once. There is nothing project-specific on a note other than its membership.

- _Rejected:_ **The project page as the feed filtered by the project** (`/feed?project=<id>`, with the rotation, seen marks and the counter). There would be one list UI, but a note created on the page would show only in the next visit, and the order would change every visit.
- _Rejected:_ **The filtered feed, with new notes shown at once.** It adds a special case to the feed's rules.
- _Rejected orders:_ oldest first only, where tier would just be a label on the card; and by when the note was added, which needs a time on each membership.

### D7. Deleting a project asks about its notes

The confirm dialog has a checkbox, on by default: "Also delete its N notes that aren't in another project". With it on, those notes are deleted with the project. With it off, only the project goes. Notes that are in another project always stay.

- _Rejected:_ **Always deleting those notes,** as the ask first described. To drop a topic without losing its notes, the owner would have to untick notes one by one first.
- _Rejected:_ **Never deleting notes.** Used-up notes would have to be deleted one by one.

### D8. Search and filters live on the feed, as query params

The filters are keyword, tier, project membership (any, in no project, or in a given project) and a created-date range, all combined with AND. A filtered feed is still a feed: the same ranking, over fewer notes. Changing a filter starts a new visit, and the counter's total becomes the number of matches.

- _Rejected:_ **Its own Search page** (`/search?q=…`, like X's Explore tab, which the ask asked about). It would leave the feed untouched, but it would be a second list UI with its own rules. Filtering the feed was the owner's own first idea.
- _Rejected:_ **Search only inside a project** (an "Add notes" search on the project page). It's the smallest option, but finding a note outside a project wouldn't be covered.

### D9. Filtered views don't mark notes as seen

Only the unfiltered feed changes the rotation. Notes scrolled past in a filtered view still come back in the main feed when they're due.

- _Rejected:_ **One rule everywhere, so every note that arrives in the feed is seen.** There would be no new branch in the feed logic, but searching would push notes to the back of the rotation without the owner having triaged them.

### D10. Out of scope, and why

- **Links between notes** (parent and child notes, readable codes such as `#142`, a note page) get their own change later, after living with projects for a while. _Rejected:_ including them here, which roughly doubles the scope, and dropping the idea for good.
- **Tags** are replaced by projects (D3).
- **Search by meaning** comes later. F3's keyword search is plain text matching.
- **Hiding notes in projects from the feed** is rejected in favour of chips (D4).

### D11. #186 is design-only, and three follow-ups build it, in order

#186 records the scenarios, decisions and design, writes the ADRs and the glossary terms, and fills in the follow-ups' issues. Those issues already exist with empty bodies, so they are reused rather than duplicated: #82 for F1, #155 for F2 and #171 for F3. #174 and #175 (sub-issues of #155) and #156 (a tier filter) are closed as covered. Then each follow-up goes through the full OpenSpec loop on its own branch:

1. **F1: editing note text.** The smallest piece, independent of the rest. The project page reuses it.
2. **F2: projects.**
3. **F3: search and filters on the feed.** Its project filter needs projects to exist.

- _Rejected:_ **One big change in #186,** with specs for notes, feed and projects and one large PR.
- _Rejected:_ **#186 builds editing and projects, and search gets its own change.** Two PRs, and the first one is still large.

## Follow-up changes

|     | Change                         | Capabilities                                            | Needs                               | Issue                                     |
| --- | ------------------------------ | ------------------------------------------------------- | ----------------------------------- | ----------------------------------------- |
| F1  | Edit a note's text             | `notes` (modified), `feed` (modified)                   | —                                   | #82, retitled from "Add editing messages" |
| F2  | Projects                       | `projects` (new), `notes` (modified), `feed` (modified) | F1, for editing on the project page | #155; #174 and #175 are closed as covered |
| F3  | Search and filters on the feed | `feed` (modified)                                       | F2, for the project filter          | #171, retitled; #156 is closed as covered |

`openspec/config.yaml` says to use `auth`, `notes`, `feed` or `dashboard` before adding a capability. F2 still adds `projects`: a project has its own routes, page and lifecycle, and none of the four owns them. F2's proposal confirms it.

Assumptions marked **(A1)** and so on aren't confirmed yet. They are listed under Open Questions, each with the follow-up that settles it.

**Screens.** The three follow-ups are drawn on one design canvas, in the app's current look: https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT. It is private to the owner. A Claude Code session on the owner's account reads it with the claude-artifacts connector: `list_files` with the link lists the screens, and `read_file` with `project/<Screen>.dc.html` returns one screen's markup. `project/canvas.json` holds the canvas's notes. A screen that depends on an open question shows the default from Open Questions, and its note names the question. Each section below lists its screens. Where a follow-up's specs settle something differently, the specs win over the canvas.

### F1. Edit a note's text

**Screens:** [EditDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-EditDesktop) and [EditMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-EditMobile), which shows a failed save.

**Requirements:**

- The owner can replace a note's text, with the same rules as creating a note: 1 to 1000 characters, not blank. A blank or too long text gets 400, and the note is unchanged. (A6)
- Editing doesn't change the note's tier, its last-seen time, its created time or its place in the current visit.
- A note that doesn't exist or belongs to another user gets 403 "You don't have access to this note", as for a tier change.
- The text is edited inline on the card, in the feed (and on the project page once F2 ships). Saving doesn't refetch the feed, and the card shows the new text at once. When the save fails, the text stays in the editor and an error toast shows.

**Sketch:**

- **API:** `PATCH /api/v1/notes/:noteId` with `{ content }`, in the `notes` module. `UpdateNoteDto` reuses `CreateNoteDto`'s validators, so the two can't drift apart. The service calls `checkNoteAccess` and updates only `text_notes.content`.
- **@later/types:** `UpdateNoteRequestBody { content }` and `UpdateNoteSuccessResponse` (a `NoteEntity`).
- **Web:** an `updateNote` mutation in `notesApi` that patches every loaded `feedNotes` list, as `setNoteTier` does. The editor lives on `FeedItem.tsx`. How editing opens on a phone, where there's no double-click, is F1's call.
- **Data:** no schema change and no raw SQL. The feed SQL doesn't read `content`.

### F2. Projects

**Screens:**

- The feed card's chips and project picker: [Main](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-Main) (desktop), [FeedMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FeedMobile) and [PickerMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-PickerMobile).
- The Projects list and its sidebar link: [ProjectsDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectsDesktop) and [ProjectsMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectsMobile).
- The project page: [ProjectDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectDesktop) and [ProjectMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectMobile), which shows a rename.
- Deleting a project: [DeleteDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-DeleteDesktop) and [DeleteMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-DeleteMobile).

**Requirements:**

- **Create:** a project has a name, trimmed, 1 to 100 characters and unique per user regardless of case (A2). It is created from the card picker's "Create '…'" and from the Projects page.
- **List:** `/projects`, linked from the sidebar, lists each project's name and note count, newest first (A3).
- **Rename** from the project page's header (A3).
- **Membership:** the card picker ticks and unticks projects. A note can be in any number of projects. Ticking an already ticked project and unticking an unticked one change nothing.
- **Chips:** each card, in the feed and on the project page, shows one chip per project, and each chip links to `/projects/<id>` (A11).
- **Project page:** see D6. It loads all of the project's notes at once. A card whose tier changes keeps its place until the page reloads (A4), and so does a card unticked from the page's own project (A10).
- **Create in a project:** the page's note input creates a note that's in the project. The note shows at the top of the list until the page reloads (A4). Like any new note, it is created already seen and joins the feed's rotation. The feed's note input never adds a project, even when the feed is filtered by one (A5).
- **Delete:** see D7. A deleted note leaves all its projects. When no note would be deleted (N is 0), the dialog has no checkbox (A12).
- **Ownership:** a project that doesn't exist or belongs to another user gets 403, with the same response for both, as for notes. That includes the project a new note is created in. The exact message is F2's call.

**Sketch:**

- **Data model and migrations:** two new tables, nothing renamed and no backfill.
  ```prisma
  model Project {
    id        String   @id @default(uuid())
    userId    String   @map("user_id")
    name      String
    createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
    user  User          @relation(fields: [userId], references: [id], onDelete: Cascade)
    notes NoteProject[]
    @@map("projects")
  }

  model NoteProject {
    noteId    String   @map("note_id")
    projectId String   @map("project_id")
    createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
    note    Note    @relation(fields: [noteId], references: [id], onDelete: Cascade)
    project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
    @@id([noteId, projectId])
    @@index([projectId])
    @@map("note_projects")
  }
  ```
  - The membership's `created_at` costs nothing now and would allow a "by when added" order later without a backfill.
  - Case-insensitive uniqueness needs either a `citext` column with `@@unique([userId, name])`, or a unique index on `(user_id, lower(name))` added by hand in a `--create-only` migration. Before picking the second option, check whether Prisma 7 later tries to drop an index it can't express.
  - **Prod order:** run `db:migrate:prod` before the new API is deployed. The old API never reads the new tables.
- **API:** a new `projects` module (`apps/api/src/projects/`, `@Controller('v1/projects')`) with the usual file layout:
  - `GET v1/projects`
  - `POST v1/projects` with `{ name }`
  - `PATCH v1/projects/:projectId` with `{ name }`
  - `DELETE v1/projects/:projectId?deleteNotes=true|false`, which calls `checkProjectAccess` and then runs in one transaction: first the notes whose only project is this one (if asked), then the project. Deleting those notes is a third bulk exception to `checkNoteAccess`, next to the two routes that take a list of ids: it filters by `user_id` and by membership in the checked project, with no per-note check. F2 updates CLAUDE.md's Ownership checks bullet to list it.
  - `GET v1/projects/:projectId/notes`, ordered with Prisma's `orderBy: [{ tier: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }]`. Postgres sorts the enum by its declared order, S first, so no raw SQL is needed.
  - Membership goes in the `notes` module: `PUT` and `DELETE v1/notes/:noteId/projects/:projectId`. Both call `checkNoteAccess` and a new `checkProjectAccess`.
  - `POST v1/notes` accepts an optional `projectId`, and calls `checkProjectAccess` on it before creating the note, so a missing or foreign project gets 403 and no note is created. This keeps one create path, so "created already seen" lives in one place. _Rejected:_ `POST v1/projects/:projectId/notes`, which would be a second create path.
  - Every returned note carries its projects, `GET v1/notes?ids=` included.
- **@later/types:** `NoteEntity.projects: { id, name }[]`; `ProjectEntity { id, name, createdAt, noteCount }`; an optional `projectId` on `CreateNoteRequestBody`; request and response types for the project routes.
- **Web:**
  - `features/projects/` with its own `projectsApi`, registered in `store.ts` (reducer and middleware).
  - Lazy routes `/projects` and `/projects/:projectId` in `App.tsx`, and a sidebar link in `AppSidebar.tsx`. Its icon shouldn't be a folder (D3).
  - The card (tier slider, delete dialog, editor, picker and chips) moves out of `features/feed/components/FeedItem.tsx` into a note card that both pages share.
  - Note mutations patch every loaded `feedNotes` list and the loaded project page list. They never refetch either. CLAUDE.md's feed cache rule gets updated in the same task group.
  - The picker is a shadcn combobox on desktop and a bottom sheet on mobile (A13). Check the files `shadcn add` generates, as CLAUDE.md says.
- **Raw SQL:** none changes. The feed SQL doesn't read the new tables until F3.

### F3. Search and filters on the feed

**Screens:** [FilterDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterDesktop) (S2's `q=react` and `project=none`), and on mobile [FilterMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterMobile), [FilterSheet](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FilterSheet) and [NoMatch](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-NoMatch).

**Requirements:**

- **Params:** the feed URL takes `q` (keyword), `tier` (one or more of S, A, B, C, D), `project` (`none` or a project id; absent means any) and a created-date range (`from` and `to`, both days inclusive). They are combined with AND. The final param names are F3's call.
- **Keyword:** every typed word must appear in the note's text, case-insensitively and anywhere in it (A1). A missing word means no match.
- **Order:** a filtered list is in rotation order, the same ranking over only the matching notes.
- **Visits:** changing a filter starts a new visit with a new order request. The counter's total is the number of matches. "Start over" keeps the filters (A7).
- **Seen:** a filtered visit sends no seen marks. Only the unfiltered feed marks notes (D9).
- **During a visit:** a note that is retiered, edited or unticked keeps its place until the next visit, even if it no longer matches. That's today's rule for tier changes.
- **Empty:** when nothing matches, the feed shows "No notes match" with a "Clear filters" button (A7).
- **UI:** a right-hand filter column next to the feed on desktop, and a sheet behind a button in the feed header on mobile. The keyword applies after a short pause in typing (A7).
- **Invalid params:** an unknown tier or a malformed date gets 400.

**Sketch:**

- **One filters shape, end to end (D1).** A `FeedFilters` type in `@later/types`, one DTO, one SQL builder that adds a clause per filter, and one URL parser and serializer on the web side. A new tier-like param is then one field in each of the four.
- **API:**
  - `GET v1/feed/notes/order` gets a `GetFeedOrderDto` that declares every param, because the global `ValidationPipe` uses `forbidNonWhitelisted`. A single `?tier=S` arrives as a string, not a list, so the DTO normalizes `tier` to an array (for example with a `@Transform`) before `@IsArray` and `@IsIn` run.
  - `buildFeedWhereSql(userId, filters)` adds:
    - tier: `n.tier = ANY(…)`;
    - project: `EXISTS` or `NOT EXISTS (SELECT 1 FROM note_projects np WHERE np.note_id = n.id …)`;
    - dates: a range on `n.created_at`;
    - keyword: one `EXISTS (SELECT 1 FROM text_notes t WHERE t.note_id = n.id AND t.content ILIKE … )` with every word, after escaping `%`, `_` and `\`.
  - `buildFeedOrderSql` doesn't change.
- **Keyword index:** a `pg_trgm` GIN index on `text_notes.content`. Prisma can express `@@index([content(ops: raw("gin_trgm_ops"))], type: Gin)`, but the extension needs a `CREATE EXTENSION` in the migration. A trigram index doesn't help words shorter than 3 characters. Measure on a scratch database first: scanning one user's few thousand notes may be fast enough without an index.
- **Raw SQL that F3 changes:** `buildFeedWhereSql` and `buildFeedOrderSql` in `apps/api/src/feed/feed.utils.ts`, used by `FeedService.getOrder` through `$queryRaw`. The new clauses name `text_notes.content`, `text_notes.note_id`, `note_projects.note_id`, `note_projects.project_id`, `notes.created_at` and `notes.tier`. tsc doesn't check them, so F3's checks must call the route with each filter.
- **@later/types:** `FeedFilters` and `GetFeedOrderQueryParams`.
- **Web:**
  - The filters live in the URL (`useSearchParams`). `feedOrder` takes them as its argument, so each filter set gets its own cache entry, and "Start over" refetches with the same argument.
  - `feedNotes` learns whether the visit is filtered and skips `markNotesSeen` when it is.
  - `deleteNote` patches `feedOrder` for every cached argument (`selectCachedArgsForQuery`), as it already does for `feedNotes`, instead of for `undefined`.
  - On desktop, the centered `max-w-150` column becomes two columns.

## Glossary and ADRs

Applying this change writes these, using the `domain-modeling` skill. Archiving it then has nothing left to promote.

**`CONTEXT.md`:**

- **Project** (new): a named group of a user's notes, gathered for one topic of deep work. A note can be in several projects or in none. _Avoid:_ folder, tag, plate, collection, chat.
- **Seen** (redefined): a note is seen once it arrives in the _unfiltered_ feed and is marked. A note in a filtered feed or on a project page isn't marked. This is already true today, because there's no filtered feed yet.
- **Feed** and **Visit**: the skill checks whether they need "a filter narrows the list" and "changing a filter starts a new visit". Only the domain language goes in, no params or routes.

**ADRs** (both are hard to reverse, surprising without the history, and the result of a real trade-off):

- `docs/adr/0003-projects-are-labels-with-a-page.md` covers D3, D4 and D6: many-to-many membership, notes keep rotating with chips, and a page of their own with a stable order and no seen marks. It names the lesson from chats. Considered options: a folder with one project per note, hiding notes in projects from the feed, the project page as a filtered feed, and tags.
- `docs/adr/0004-a-filtered-feed-marks-nothing-as-seen.md` covers D8 and D9: search and filters narrow the feed, and only the unfiltered feed changes the rotation. Considered options: marking in every view, and a separate Search page.

The other decisions are easy to reverse (D5, D7), or they are scope calls that this design already records (D1, D2, D10, D11), so they don't get ADRs.

## Risks / Trade-offs

- [The design goes stale before F2 and F3 are built] → Each follow-up's issue links this design and the ADRs, and each follow-up re-grills its part. A change to a Decision supersedes its ADR instead of quietly diverging from it.
- [The glossary defines Project before the entity exists] → `CONTEXT.md` records the agreed language, and F2 builds Project next. The new definition of Seen is already true today.
- [Notes scrolled past in a filtered view come back soon in the main feed] → An accepted trade-off (D9): only triage in the main feed changes the rotation.
- [Deleting a project with its notes can't be undone] → The dialog states N and deletes only notes in no other project. Unticking the checkbox keeps every note.
- [Many chips crowd a phone-sized card] → F2 decides how chips overflow, for example "+2".
- [A filter button would make the mobile feed header taller] → The feed spec fixes the header's height. F3 fits the button into the existing title row.
- [`deleteNote` patches `feedOrder` for the argument `undefined`] → Once the order takes filters, that patch would miss the current visit. F3 patches every cached argument.
- [Keyword search is slow for a user with very many notes] → F3 measures with the trigram index and without it before it ships either.
- [The seen rule for filters lives only in the web app] → The API never marks notes on load (ADR 0002). Marking is a separate request, which a filtered visit just doesn't send.

## Migration Plan

This change has nothing to deploy and no prod steps. The follow-ups bring their own:

- F1 has no schema change.
- F2 adds two tables. The owner runs `db:migrate:prod` before deploying its API.
- F3 may add `pg_trgm` and an index. Before F3 merges, the owner checks that the prod Postgres allows the extension.

## Open Questions

None of these changes #186's tasks. Each is settled in its follow-up's explore session, and until then the default stands.

- **A1 (F3) Keyword match:** every word must appear, case-insensitively and anywhere in the text, kept fast by a trigram index.
- **A2 (F2) Project names:** trimmed, 1 to 100 characters, unique per user regardless of case. The picker offers the existing project instead of creating a duplicate.
- **A3 (F2) Projects page:** a sidebar link to `/projects`, which lists each project's name and note count, newest first. A project is renamed from its page header.
- **A4 (F2) Project page loading:** all notes load at once, without paging. A retiered card keeps its place, and new notes show at the top, until the page reloads.
- **A5 (F2, F3) Feed note input:** it never adds a project, even when the feed is filtered by one.
- **A6 (F1) Editing:** inline on the card, in the feed and on the project page. Same rules as creating: 1 to 1000 characters, not blank. Editing doesn't change the tier, the seen mark or the order of the visit.
- **A7 (F3) Filter UI:** a right-hand column on desktop and a sheet behind a feed-header button on mobile. The keyword applies after a short pause. "Start over" keeps the filters. An empty result shows "No notes match" with "Clear filters".
- **A8 (F3) Dates:** the time zone of the created-date range. The suggestion is that the web app sends the instants of local midnight for the bounds.
- **A9 (F3) Stale project filter:** a `project` param naming a deleted project or another user's project. It either shows "No notes match" or responds 403.
- **A10 (F2) Unticking on the project page:** a card unticked from the page's own project stays in the list until the page reloads, as a retiered card does (A4). The alternative is that it leaves the list at once. The canvas marks this with a red note.
- **A11 (F2) Own chip on the project page:** as written, every card on a project page repeats that page's own chip. The suggestion is to hide that one chip there and keep the card's other chips.
- **A12 (F2) Delete dialog with nothing to delete:** when no note is in this project alone (N is 0), the dialog hides the checkbox and only confirms deleting the project.
- **A13 (F2) Mobile project picker:** a bottom sheet instead of the desktop combobox's popover, so the keyboard doesn't cover the list. The canvas draws it in PickerMobile.
