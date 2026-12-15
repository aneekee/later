## Goal

Let the owner gather notes from different months into one topic and work through them in one place. A project is a new entity that works like a label: a note can be in any number of projects, or in none, and several projects can be active at once. Notes in a project keep rotating in the feed, with a chip for each project on the card, and each project has its own page for deep work. This is F2 of #186, the second of three follow-ups. It replaces #174 and #175.

## Usage scenarios

- **S1: midday scroll** (the feed on mobile, unfiltered): reads, tiers and captures notes, as today. Spots a note that belongs to "React best practices", opens the card's project picker and ticks the project, or types a new name and picks "Create '…'". A chip shows on the card, and the note keeps its place in the feed.
- **S2: building a project** (the feed on desktop, filtered once #171 ships): ticks the notes that match a search into a project.
- **S3: deep work** (`/projects/<id>`, evening, 1 to 2 hours): reads all of the project's notes, S first and then oldest first. Edits their text (#82), retiers them, deletes used-up ones, unticks ones that don't fit and adds new notes from the page's input. Does the research and the write-up in Obsidian, by hand. Nothing is marked as seen.
- **S4: finishing** (`/projects/<id>`): deletes the project. The dialog's checkbox, on by default, also deletes its N notes that aren't in another project. For a dropped topic, the owner unticks it and the notes stay in the feed.

## Decisions (from #186)

- A project is a label, not a folder: a note can be in many projects or none, and there's no single home (ADR 0003). Before #157 every note lived in exactly one chat, and one note often belongs to two topics.
- Notes in projects keep rotating in the feed. Hiding them was rejected: notes in a stalled project would never come back.
- The card gets a project picker that can also create a project. Duplicates are handled by case-insensitive unique names.
- Each project has its own page with a stable order (tier from S to D, then oldest first) and no seen marks. The page is not a filtered feed.
- Deleting a project asks about its notes, with a checkbox on by default.
- Nothing project-specific on a note other than its membership.

## Requirements

- **Create:** a project has a name, trimmed, 1 to 100 characters and unique per user regardless of case (A2). It is created from the card picker's "Create '…'" and from the Projects page.
- **List:** `/projects`, linked from the sidebar, lists each project's name and note count, newest first (A3).
- **Rename** from the project page's header (A3).
- **Membership:** the card picker ticks and unticks projects. A note can be in any number of projects. Ticking an already ticked project and unticking an unticked one change nothing.
- **Chips:** each card, in the feed and on the project page, shows one chip per project, and each chip links to `/projects/<id>` (A11).
- **Project page:** `/projects/<id>` lists all of the project's notes, sorted by tier from S to D, and within a tier oldest first, so a thought reads in the order it formed. Its cards have the same actions as feed cards: tier, delete, edit (#82) and the project picker. Opening the page marks nothing as seen. It loads all of the project's notes at once. A card whose tier changes keeps its place until the page reloads (A4), and so does a card unticked from the page's own project (A10).
- **Create in a project:** the page's note input creates a note that's in the project. The note shows at the top of the list until the page reloads (A4). Like any new note, it is created already seen and joins the feed's rotation. The feed's note input never adds a project, even when the feed is filtered by one (A5).
- **Delete:** the confirm dialog has a checkbox, on by default: "Also delete its N notes that aren't in another project". With it on, those notes are deleted with the project. With it off, only the project goes. Notes that are in another project always stay. A deleted note leaves all its projects. When no note would be deleted (N is 0), the dialog has no checkbox (A12).
- **Ownership:** a project that doesn't exist or belongs to another user gets 403, with the same response for both, as for notes. That includes the project a new note is created in. The exact message is this change's call.

## Sketch

A proposed direction. This change's explore session re-grills it, and its specs win.

- **Capability:** a new `projects` capability, plus `notes` and `feed` modified. `openspec/config.yaml` prefers the existing four, but a project has its own routes, page and lifecycle, and none of them owns those. The proposal confirms it.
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
  - Lazy routes `/projects` and `/projects/:projectId` in `App.tsx`, and a sidebar link in `AppSidebar.tsx`. Its icon shouldn't be a folder (ADR 0003).
  - The card (tier slider, delete dialog, editor, picker and chips) moves out of `features/feed/components/FeedItem.tsx` into a note card that both pages share.
  - Note mutations patch every loaded `feedNotes` list and the loaded project page list. They never refetch either. CLAUDE.md's feed cache rule gets updated in the same task group.
  - The picker is a shadcn combobox on desktop and a bottom sheet on mobile (A13). Check the files `shadcn add` generates, as CLAUDE.md says.
- **Raw SQL:** none changes. The feed SQL doesn't read the new tables until #171.

## Risks

- Deleting a project with its notes can't be undone. The dialog states N and deletes only notes in no other project; unticking the checkbox keeps every note.
- Many chips crowd a phone-sized card. This change decides how chips overflow, for example "+2".

## Open assumptions

Not confirmed yet. This change's explore session settles them; until then the default stands.

- **A2 Project names:** trimmed, 1 to 100 characters, unique per user regardless of case. The picker offers the existing project instead of creating a duplicate.
- **A3 Projects page:** a sidebar link to `/projects`, which lists each project's name and note count, newest first. A project is renamed from its page header.
- **A4 Project page loading:** all notes load at once, without paging. A retiered card keeps its place, and new notes show at the top, until the page reloads.
- **A5 Feed note input:** it never adds a project, even when the feed is filtered by one (#171 holds to the same rule).
- **A10 Unticking on the project page:** a card unticked from the page's own project stays in the list until the page reloads, as a retiered card does (A4). The alternative is that it leaves the list at once. The canvas marks this with a red note.
- **A11 Own chip on the project page:** as written, every card on a project page repeats that page's own chip. The suggestion is to hide that one chip there and keep the card's other chips.
- **A12 Delete dialog with nothing to delete:** when no note is in this project alone (N is 0), the dialog hides the checkbox and only confirms deleting the project.
- **A13 Mobile project picker:** a bottom sheet instead of the desktop combobox's popover, so the keyboard doesn't cover the list. The canvas draws it in PickerMobile.

## Depends on

- #82 (editing note text), so the project page's cards can be edited. Build it first.
- #171 (search and filters) depends on this, for its project filter.

## Design and decisions

- #186 and its design: [`openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md`](https://github.com/aneekee/later/blob/main/openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md) (F2, and decisions D3 to D7).
- [ADR 0003: Projects are labels with a page](https://github.com/aneekee/later/blob/main/docs/adr/0003-projects-are-labels-with-a-page.md)
- [ADR 0004: A filtered feed marks nothing as seen](https://github.com/aneekee/later/blob/main/docs/adr/0004-a-filtered-feed-marks-nothing-as-seen.md), which the project page follows too: it marks nothing as seen.

## Screens

On the #186 design canvas, https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT (private to the owner; a Claude Code session on the owner's account reads it with the claude-artifacts connector: `list_files` lists the screens, `read_file` with `project/<Screen>.dc.html` returns one). A screen that depends on an open assumption shows its default, and its note names the assumption. Where this change's specs settle something differently, the specs win.

- The feed card's chips and project picker: [Main](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-Main) (desktop), [FeedMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-FeedMobile) and [PickerMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-PickerMobile).
- The Projects list and its sidebar link: [ProjectsDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectsDesktop) and [ProjectsMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectsMobile).
- The project page: [ProjectDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectDesktop) and [ProjectMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-ProjectMobile), which shows a rename.
- Deleting a project: [DeleteDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-DeleteDesktop) and [DeleteMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-DeleteMobile).
