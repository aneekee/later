# Design

## Context

See proposal.md for why. ADR 0003 (a project is a label with a page) and ADR 0004 (only the unfiltered feed marks notes as seen) already settle the model. What shapes the approach today:

- **API.** `NotesService` reads and returns notes through one pair, `NOTE_SELECT` and `mapToNoteEntity` (`notes.utils.ts`), and guards each write with `checkNoteAccess`. `UpdateNoteDto` extends `CreateNoteDto`, so any field added to create is also accepted by edit. The feed ranks with raw SQL that reads only `notes`.
- **Web cache.** On `main`, each feature has its own RTK Query API and the note mutations patch the feed's infinite query by hand. Nothing is kept after a page closes, so the feed and a project page are never loaded at the same time in one tab. #183 gave the browser the ids of the whole visit, so every page of the feed is known before it loads.
- **The card.** `FeedItem.tsx` holds the tier slider (`useBatchedTier`), the editor (`useNoteEditor`, built for reuse in #82) and the delete dialog. All of it lives in `features/feed` apart from the editor.

**Where decisions come from.** The behavior in decisions 1 to 13 was agreed with the owner in #186 and while grilling this change. How the code does it (hooks, cache, components, file moves) is this design's proposal, for the owner to review. "Defaults" lists the behavior and scope that were proposed as defaults, and which of them the owner confirmed on review.

**Simplified after the review of PR 190 (2026-12-17).** The owner prefers a simple solution to covering rare cases: ignore them, hide them from the user or fetch again. Decisions 5 to 8 and 10 to 12 were revised for that. Their "Rejected" lists name what was built first. On the same day the owner chose plain queries with invalidation over cache patches, which revised decisions 6, 7, 8 and 11 again.

## Goals / Non-Goals

**Goals:**

- One note card, one note input and one set of note mutations for the feed and the project page.
- A tier change, a text edit and a project change on the same note never overwrite each other, in the database or on the card.
- One path that creates notes, so "created already seen, at tier D" stays in one place.

**Non-Goals:**

- Preparing the feed's SQL for the project filter. #171 adds it.
- Paging, virtualizing the list, or a limit on a project's size.
- Syncing open tabs. A tab that is out of date learns about it from a 403 or a 409.

## How it fits together

```
card: tick a project
  ProjectPickerList ── its own checkbox shows the tick at once
        └─ PUT or DELETE /api/v1/notes/:noteId/projects/:projectId
             ├─ error ──> the checkbox goes back, toast
             └─ then ──> tags: this note, ProjectNotes
                  feed:          GET /api/v1/notes?ids=<the note's 10 ids>
                  project page:  GET /api/v1/projects/:id/notes
                       └─ chips, the header's count, the delete dialog's N and M
```

## Decisions

### 1. Two new tables, and a project has only a name

`projects` and `note_projects`, as in the ask's sketch (see Data model and migrations). The membership's primary key is `(note_id, project_id)`, so a note can't be in a project twice. Its `created_at` gives the order of a note's chips.

Rejected: a `project_id` column on `notes` (one project per note, which ADR 0003 rejects), and an array of project ids on the note (no foreign key, and deleting a project would have to clean it up).

### 2. Names are unique regardless of case, through a hand-written index

A unique index on `(user_id, lower(name))`, added by hand to a `--create-only` migration. The stored name keeps the user's case. Checking in the service first would still let two requests at once through, so the index is the only check.

- **The conflict is detected by its code.** The service catches `PrismaClientKnownRequestError` with code `P2002` around the create and the rename and throws a `ConflictException`. It must not read the error's field names: `@prisma/adapter-pg` takes them from the Postgres message with a regex that stops at the first `)`, which cuts `lower(name)` short. This was read in the adapter's code, not tested, so task 2.2 tests it.
- **Prisma leaves the index alone.** In a scratch database on Prisma 7.8.0 and Postgres 17, the index rejected "rEACT" after "React", and the next `migrate dev --create-only` was empty.
- **`lower()` depends on the database's locale.** Checked locally: with `en_US.utf8`, "ŁÓDŹ КНИГИ" lowers to "łódź книги"; with the `C` collation it doesn't; with `COLLATE "und-x-icu"` it does again. The owner checks production before migrating (see Migration Plan). If that check fails, the index becomes `lower("name" COLLATE "und-x-icu")`, which doesn't depend on the database's locale.
- Changing only the case of a project's own name updates the same row, so it doesn't conflict.

Rejected: a `citext` column with `@@unique([userId, name])`, which needs an extension in production and has the same locale question; and a second column with the lowered name, which every write has to keep in step.

### 3. The API: a `projects` module, with membership under `notes`

| Route | Success |
| --- | --- |
| `GET v1/projects` | 200, `{ items: ProjectEntity[] }`, newest first |
| `POST v1/projects` `{ name }` | 201, `ProjectEntity` |
| `PATCH v1/projects/:projectId` `{ name }` | 200, `ProjectEntity` |
| `DELETE v1/projects/:projectId?deleteNotes=true` | 200, no data |
| `GET v1/projects/:projectId/notes` | 200, `{ project: ProjectEntity, items: NoteEntity[] }` |
| `PUT v1/notes/:noteId/projects/:projectId` | 200, no data |
| `DELETE v1/notes/:noteId/projects/:projectId` | 200, no data |

- **Access.** `ProjectsService.checkProjectAccess` mirrors `checkNoteAccess`: 403 for a missing project and for another user's. `ProjectsModule` exports the service and `NotesModule` imports it. `projects.service.ts` imports `NOTE_SELECT` and `mapToNoteEntity` from `notes.utils.ts`, which are plain values, so the modules don't depend on each other in a circle. The membership routes check the note first, then the project.
- **Ticking twice is fine.** The service adds with `createMany` and `skipDuplicates` (`ON CONFLICT DO NOTHING`, so `created_at` stays) and removes with `deleteMany`. Neither writes to `notes`.
- **The order of a project's notes** is `orderBy: [{ tier: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }]`. Postgres sorts the enum by its declared order, S first.
- **The notes response holds the project** (added while writing this design), so the page needs one request and has one loading, one error and one 403 state. Rejected: a separate `GET v1/projects/:projectId` (two requests that can disagree), and finding the name in `GET v1/projects` (loads every project for one name).
- **Names** go through a `@Transform` that trims, then `@IsString`, `@IsNotEmpty` and `@MaxLength(100)`. A null character gets 400 as well: Postgres text can't hold one, so it would be a 500.

Rejected: `GET v1/notes?projectId=` (that route takes 1 to 50 ids and keeps their order), and 404 for a missing project (it would tell a user which ids exist, and notes already answer 403).

### 4. A note is created in a project through the one create route

`POST v1/notes` takes an optional `projectId`, checks it with `checkProjectAccess`, and creates the membership in the same nested write as the note.

`projectId` must not reach the edit route. `UpdateNoteDto` inherits from `CreateNoteDto` today, so the shared `content` field moves to a base class, `NoteContentDto`, that both extend, and only `CreateNoteDto` adds `projectId`. The notes spec has a scenario for it.

Rejected: `POST v1/projects/:projectId/notes`, a second create path that would have to repeat the tier and seen rules; and creating the note first and adding it with a second request, which can leave a note outside the project.

### 5. Deleting a project can delete its notes, and the server picks them

With `?deleteNotes=true`, one `$transaction` first deletes the notes where `userId` matches and `projects: { some: { projectId }, every: { projectId } }`, then the project. Cascades remove the memberships. Without the flag only the project goes, so a caller that forgets it loses nothing. When the dialog counts no such note, it shows no checkbox and doesn't send `true`.

The server picks the notes at that moment. A note added from another device since the page loaded is deleted too, although the dialog didn't count it (see Risks).

This is a third bulk exception to `checkNoteAccess`. It filters by `user_id` and by membership in a project that was just checked, and `CLAUDE.md` lists it.

Rejected: sending the ids of the notes the dialog counted (built after the first review, then dropped). It only covers a page that is out of date, and it needs a body on a DELETE, because a project has no limit on its notes and a long list doesn't fit in a URL.

### 6. A tick shows in the picker at once and is saved right away

`setNoteProject({ noteId, projectId, isTicked })` is one mutation that sends a PUT or a DELETE. `ProjectPickerList` calls it and holds the ticked ids itself while it is open, so the checkbox doesn't wait for the save and the refetch. The chips on the card do wait: the sheet's overlay covers them meanwhile.

- A failure sets that checkbox back and shows a toast. Nothing else to undo, since no cache was changed.
- Each click sends its own request, also a second click on the same project. If two of them were handled in the wrong order, the chip shows what the server saved, and so does the picker the next time it opens.
- Closing the picker doesn't stop a running save, and its toast still shows.

Rejected: patching `projects` in the loaded lists, with the opposite patch on failure (built first): the same change written by hand for every list; a guard that ignores a second click during the save: it loses the click; and disabling the rows during a save: ticking three projects quickly would lose clicks.

### 7. One API with tags, and one query per page of the feed

Tags work only within one `createApi`, so `shared/api/api.ts` creates the only one and each feature adds its endpoints with `injectEndpoints`. `keepUnusedDataFor: 0` drops a page's data when it closes, so each opening requests it again.

| Query | Provides | | Mutation | Invalidates |
| --- | --- | --- | --- | --- |
| `notes({ ids })`, one page of the feed | `Notes` with each id | | `createNote` | `ProjectNotes` |
| `projectNotes` | `ProjectNotes` | | `deleteNote`, `setNoteProject` | `Notes` with the note's id, `ProjectNotes` |
| `projects` | `Projects` | | `createProject`, `renameProject`, `deleteProject` | `Projects` |
| `feedOrder` | nothing: another order is another visit | | `setNoteTier`, `updateNote`, `markNotesSeen` | nothing |

- **The feed** splits the order's ids into pages of 10. `FeedContainer` counts the pages it shows and adds one when the end of the cards is on screen. `FeedPage` renders a page's cards and marks its notes as seen when they first arrive. A changed note reloads only its own page: 2 requests, however many pages are loaded.
- **The tier and the text** need no tag: a card reads them from its note once and holds them while it is on the page, so a refetch can't bring back an old value.
- **A page opened while a project change is being saved** may first load the old data. The mutation's tags then load it again. RTK holds an invalidation back until the running requests end, so it isn't lost. A tier or a text that is still being saved isn't covered (see Risks).
- **The counter** counts places in the order's list. A deleted note keeps its place, so nothing has to be subtracted.
- `deleteProject` doesn't invalidate `ProjectNotes`: the page is still mounted at that moment and would request a deleted project.

Rejected:

- **Patching the caches with `updateQueryData` and `onQueryStarted`** (built first). It was about 190 lines that had to repeat on the client what the server does.
- **Invalidating an infinite query.** RTK reloads all its pages, one after another. In a test with 10 pages and 100 ms per request, a deleted card took 1.1 s to go, against 0.2 s with a query per page. The infinite query dates from when each page depended on the one before.
- **Making queries wait for running mutations** (`afterSaves`, built first). Tags cover project changes, and the rest is rare.

### 8. The project page holds still

The page's container is keyed by the project id, so going from one project to another through a chip starts clean: no old cards, drafts or "Just added" labels.

- **Places:** `ProjectContent` keeps the ids in the order in which the page opened and shows the refetched notes in that order, so a retiered card doesn't jump when something else is saved.
- **Just added:** a note that wasn't there when the page opened. It goes on top, newest first. One added from another device gets the label too.
- **Taken out of the project:** the card leaves with the refetch, and its picker closes with it. A toast offers Undo, which is the same `setNoteProject`. The card comes back in its old place.
- **Counts:** the header's count is the number of loaded notes. The delete dialog's N is the number of those in no other project, and M is the rest.
- **403** shows "Project not found". Any other error shows "Try again".
- **No paging.** The owner expects about 100 notes in the biggest projects. Task 9.1 checks 200 on a phone-sized screen.

Rejected: keeping the card, dimmed, with an Undo button on it (built first): after a refetch the note is no longer in the data, so the page would have to keep a copy of it. Also rejected: using the API's order after each refetch, which would move cards under the reader and put a new note at the bottom.

### 9. The chips

Chips come from the note's `projects`, in the API's order, with the projects ticked on this card last. An optional `pageProject` on the card, set only on a project's page, makes them links and names the project to leave out; without it (the feed) they are labels. On a phone the extra chips are hidden with CSS at the `md` breakpoint, not with `useIsMobile`, so nothing jumps after the first render. "+N" is a button that expands that card until it unmounts.

Rejected: links in the feed (the ask's version): leaving the feed ends the visit, and a tap while scrolling would do that by accident. Also rejected: the page's own chip on every card, and a sideways-scrolling row of chips.

### 10. The picker is a list of checkboxes in a sheet

`ProjectPicker` opens the existing `Sheet`. Its body is a search `Input` and a list of Radix `Checkbox` rows with labels.

- **On a phone** the sheet opens from the bottom and is about 90% of the screen's height, with the search field above the list, so the keyboard covers only the end of the list. Radix focuses the first field when it opens, which would open the keyboard, so the sheet prevents that and focuses itself.
- **On desktop** the same sheet opens at the right side, and the search field takes the focus.
- **It's modal,** so a note input that takes the focus after a save can't close it.
- **`useIsMobile` is called in `ProjectPicker`, which is mounted with the card,** not in the sheet: the hook returns false on its first render, and the sheet would start to open at the wrong side on a phone.
- **The order** is computed from the ids that were ticked when the picker opened. A refetch can add or remove rows but not move them.
- `checkbox` comes from `shadcn add`, on the installed `radix-ui`. Its generated file imports `cn` from a package named `cn` and adds that package: fix the import to `@/shared/lib/utils`, remove the package, and don't let it overwrite existing files.

Rejected: a popover by the button on desktop (built first). It is a second layout, and it moves when the first tick adds the chip row above the button, so a quick second click hits the wrong row. Also rejected: the shadcn `combobox`, which the ask's sketch names and which needs `@base-ui/react`, and `command`, which needs `cmdk`. Each adds a dependency, and the rows here are checkboxes that should announce as such. The price is no arrow-key movement in the list: Tab and Space work. Also rejected: `vaul` for the sheet (a dependency for a drag gesture nobody asked for).

### 11. Creating a project from the picker

"Create" shows when the list has loaded, the trimmed text is 1 to 100 characters, and no project has that name ignoring case. It calls `createProject`, then the same function as a tick. If the second step fails, the project stays, unticked, and the toast of a failed tick shows. The search text stays after creating. The new project reaches the list through the refetch that its tag causes, and Create stays disabled until then, so it can't be pressed twice.

Rejected: one API route that creates a project and adds the note. It would save a request and a rare half-done state, and it would be a second way to do both.

### 12. The Projects page, rename and delete

- The list, the create field, and rename and delete on the project's own page only. Rejected: a menu on each row (two places for the same actions).
- Rename waits for the server, as the note editor does, with Save and Cancel buttons because a phone has no Esc key. An unchanged name closes the field without a request. The header holds the name in its own state, so the page's notes needn't load again. The field only takes the focus when it opens: the focus isn't given back to the pencil. Rejected: handling the focus by hand, as the note editor does.
- Delete follows `DeleteFeedNoteDialog`: it can't be closed while the request runs. On success the app goes to `/projects` with `replace`, so Back doesn't open the deleted project. Someone who pressed Back during the request lands there too.
- The project page's header scrolls with the page. New notes show at the top, next to the input, so a sticky header would only take room on a phone.

### 13. The card and the input move to `features/notes`

The card is used by two features, so it moves first, in a commit of its own that changes no behavior:

| From `features/feed` | To `features/notes` |
| --- | --- |
| `components/FeedItem.tsx` | `components/NoteCard.tsx` |
| `components/FeedTierSlider.tsx` | `components/TierSlider.tsx` |
| `components/DeleteFeedNoteDialog.tsx` | `components/DeleteNoteDialog.tsx` |
| `components/FeedNoteInput.tsx` | `components/NoteInput.tsx` |
| `components/TextWithLinks.tsx` | `components/TextWithLinks.tsx` |
| `hooks/useBatchedTier.ts` | `hooks/useBatchedTier.ts` |
| `FEED_TIERS`, `FEED_TIER_STYLES`, `FEED_TIER_DEBOUNCE_MS`, `URL_REGEX`, `FeedTierStyle` | `const/notes.constants.ts`, `types/notes.types.ts`, with `NOTE_` in place of `FEED_` |

`NoteInput` takes an optional `projectId`, a placeholder and `onCreated`. The feed passes none of them, so it can't send a project. `features/projects` holds `projectsApi`, the two pages, the picker and the chips. `projects.api.ts` imports nothing from `notes.api.ts`, so the two API files don't import each other in a circle.

Rejected: a copy of the card for the project page, and moving it to `shared/` (it calls `notesApi`).

## Defaults

The owner accepted these on 2026-12-15, after the plan was written. D7, D10, D11 and D12 are small and weren't pointed out one by one in that review; they stand unless the owner objects.

**From the explore session:**

- **D1.** A new `projects` capability, although `openspec/config.yaml` prefers the existing four. A project has its own routes, pages and lifecycle. Rejected: spreading it over `notes` and `feed`, where neither would own the Projects page.
- **D2.** The hand-written unique index of decision 2, not `citext`.
- **D3.** One change and one PR. Rejected: splitting the API from the web app, which would merge routes nobody uses.

**Added while writing these artifacts.** None contradicts a confirmed decision, and each is cheap to change before apply:

- **D4.** `GET v1/projects/:projectId/notes` returns the project with its notes (decision 3).
- **D5.** The picker shows no note counts. The PickerMobile screen draws them; they don't help choose a project. The Projects page shows them.
- **D6.** Enter in the picker's search field creates the project only when no project matches the text, so typing "react" and pressing Enter can't create a near-duplicate of "React best practices".
- **D7.** The picker keeps the search text after creating a project (decision 11). Creating one on the Projects page stays on that page.
- **D8.** Dropped: a card taken out of the project leaves the page (decision 8).
- **D9.** The footer's order is edit, projects, delete, as on the screens. The feed spec said the pencil sits next to delete, so that requirement changes.
- **D10.** "Phone" means narrower than 768 px, the breakpoint `useIsMobile` and the sidebar already use.
- **D11.** A null character in a project's name or in `projectId` gets 400.
- **D12.** Fallback toasts: "Project create failed", "Project rename failed", "Project delete failed" and "Couldn't change the note's projects".

## Data model and migrations

```prisma
model Project {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  name      String
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  user  User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  notes NoteProject[]

  // unique per user on lower(name): projects_user_id_lower_name_key, written by hand in the migration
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

`User` gains `projects Project[]` and `Note` gains `projects NoteProject[]`.

One migration, created with `--create-only`, with this line added by hand:

```sql
CREATE UNIQUE INDEX "projects_user_id_lower_name_key" ON "projects" ("user_id", lower("name"));
```

- The index starts with `user_id`, so it also serves the list of a user's projects. No separate index.
- Nothing is renamed and no existing table changes, so there are no `ALTER … RENAME` statements and no backfill script.
- **Raw SQL:** no query changes. `feed.service.ts` and `feed.utils.ts` name only `notes`, and they read neither new table.

## Types (`@later/types`)

- **`projects.ts` (new):** `ProjectEntity { id, name, createdAt, noteCount }`, `GetProjectsSuccessResponse`, `CreateProjectRequestBody`, `CreateProjectSuccessResponse`, `UpdateProjectRequestBody`, `UpdateProjectSuccessResponse`, `DeleteProjectQueryParams { deleteNotes?: boolean }`, `DeleteProjectSuccessResponse`, `GetProjectNotesSuccessResponse` (`{ project, items }`).
- **`notes.ts`:** `NoteProjectEntity { id, name }`, `NoteEntity.projects: NoteProjectEntity[]`, `CreateNoteRequestBody.projectId?: string`, `AddNoteToProjectSuccessResponse`, `RemoveNoteFromProjectSuccessResponse`.

## Risks / Trade-offs

- [Deleting a project with its notes can't be undone] → The dialog states N, only notes in no other project go, and unticking the checkbox keeps every note. N is what the page shows; the server picks the notes when it deletes them.
- [A note is added to the project from another device after the page loaded, and the project is deleted with its notes] → That note is deleted too, although the dialog didn't count it. Accepted by the owner.
- [The user unticks a note and confirms deleting the project with its notes before the untick is saved] → That note is deleted too. It takes several clicks during one slow save. Accepted by the owner.
- [The user changes a tier or a text and opens another page that holds the note before it is saved] → That page may show the old value until it is opened again. The change is saved. Accepted by the owner.
- [The refetch after a deletion or a project change fails] → The card shows its old state until the page is opened again. The change is saved, and deleting the note again shows the API's 403 message. Accepted.
- [Production's locale doesn't lower Polish or Cyrillic letters] → Duplicates that differ in case would get through the API, though the picker, which compares in the browser, still wouldn't offer to create them. The owner's check comes before the migration, and the ICU collation is the fallback. Its `lower()` was checked locally; an index on it was not.
- [The web app is released before the API] → Notes arrive without `projects` and the cards would crash. `NoteCard` treats a missing list as empty, as the tier slider does with an unknown tier, and the picker shows its error.
- [A project or note deleted between the access check and the write gives a 500] → The same race exists for notes today.
- [200 cards, each with a slider and a picker button, are slow on a phone] → Task 9.1 checks it. The picker's body is only rendered while it is open. If it's slow, report it to the owner before adding paging or virtualization.
- [A 403 makes the web app refresh the session and repeat the request once] → Existing behavior of `baseQueryWithCookies`. A missing project therefore shows two requests in the network tab.

## Migration Plan

1. **Owner, best before apply starts, and at the latest before the merge:** check on the production database that this returns true. It only reads:
   ```sql
   SELECT lower('ŁÓDŹ КНИГИ') = 'łódź книги';
   ```
   If it returns false, the index has to be on `lower("name" COLLATE "und-x-icu")`. Before task 1.1, write it that way from the start. After it, add a second migration that drops the index and creates it again: editing a migration that is already applied makes `prisma migrate dev` ask to reset the local database. Then repeat task 1.2's checks.
2. Owner: run `pnpm db:migrate:prod`. The old API doesn't read the new tables, so it keeps working.
3. Release the API, then the web app.

**Rollback:** revert the web app, then the API. The new tables can stay, since nothing else reads them. Dropping them would lose the projects.
