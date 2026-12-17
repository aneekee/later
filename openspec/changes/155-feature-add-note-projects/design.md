# Design

## Context

See proposal.md for why. ADR 0003 (a project is a label with a page) and ADR 0004 (only the unfiltered feed marks notes as seen) already settle the model. What shapes the approach today:

- **API.** `NotesService` reads and returns notes through one pair, `NOTE_SELECT` and `mapToNoteEntity` (`notes.utils.ts`), and guards each write with `checkNoteAccess`. `UpdateNoteDto` extends `CreateNoteDto`, so any field added to create is also accepted by edit. The feed ranks with raw SQL that reads only `notes`.
- **Web cache.** Note mutations (`notes.api.ts`) patch every loaded `feedNotes` list and never refetch it, because refetching starts a new visit. `feedApi` keeps no unused data, so the feed's cache is gone once the user leaves the page: the feed and a project page are never loaded at the same time in one tab.
- **The card.** `FeedItem.tsx` holds the tier slider (`useBatchedTier`), the editor (`useNoteEditor`, built for reuse in #82) and the delete dialog. All of it lives in `features/feed` apart from the editor.
- **Patches land a frame late.** RTK batches `updateQueryData` to the next animation frame, after a component's own `setState` renders (#82). So a value lives in one place: the projects of a note in the cache, its tier and text in the card.

**Where decisions come from.** The behavior in decisions 1 to 13 was agreed with the owner in #186 and while grilling this change. How the code does it (hooks, cache patches, components, file moves) is this design's proposal, for the owner to review. "Defaults" lists the behavior and scope that were proposed as defaults, and which of them the owner confirmed on review.

**Simplified after the review of PR 190 (2026-12-17).** The owner prefers a simple solution to covering rare cases: ignore them, hide them from the user or fetch again. Decisions 5 to 8 and 10 to 12 were revised for that. Their "Rejected" lists name what was built first.

## Goals / Non-Goals

**Goals:**

- One note card, one note input and one set of note mutations for the feed and the project page.
- A tier change, a text edit and a project change on the same note never overwrite each other, in the database or in the cache.
- One path that creates notes, so "created already seen, at tier D" stays in one place.

**Non-Goals:**

- Preparing the feed's SQL for the project filter. #171 adds it.
- Paging, virtualizing the list, or a limit on a project's size.
- Syncing open tabs. A tab that is out of date learns about it from a 403 or a 409.

## How it fits together

```
card: tick a project
  useNoteProjects ── ignores the click if this project is being saved
        └─ setNoteProject patches `projects` in the loaded lists at once
             │            feedNotes (feedApi) and projectNotes (projectsApi)
             └─ PUT or DELETE /api/v1/notes/:noteId/projects/:projectId
                  └─ error ──> the opposite patch, toast

project page
  running saves end ──> GET /api/v1/projects/:id/notes ──> { project, items } ──> projectNotes cache
        header count, delete dialog's N and M ── derived from the cached notes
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
| `DELETE v1/projects/:projectId` `{ noteIds? }` | 200, no data |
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

### 5. Deleting a project deletes only the notes the user confirmed

The body holds `noteIds`, the ids of the notes the dialog counted. One `$transaction` first deletes the notes where `id` is in that list, `userId` matches and `projects: { some: { projectId }, every: { projectId } }`, then the project. Cascades remove the memberships. A missing list counts as empty, so a caller that forgets it loses nothing.

The list only narrows the server's own check: a note in another project stays even when it is listed. A note the dialog never counted, e.g. one added from another device, stays in no project. The dialog takes the ids from the cache, where a running tick or untick already shows, so it isn't deleted by mistake.

This is a third bulk exception to `checkNoteAccess`. It filters by `user_id` and by membership in a project that was just checked, and `CLAUDE.md` lists it.

Rejected: a `deleteNotes` flag with which the server picks the notes at that moment (built first). It could permanently delete notes the dialog never counted.

### 6. A tick shows at once and is saved right away

`setNoteProject({ noteId, project, isTicked })` is one mutation that sends a PUT or a DELETE. It patches `projects` in the loaded lists before the request, and patches the opposite when it fails. Both work by the project's id, so overlapping ticks of different projects don't disturb each other. The card shows the cached `projects` and holds no copy.

`useNoteProjects(noteId)` returns `toggle(project, isTicked)`. It keeps the ids of the projects whose change is being saved and ignores another click on them, so requests for one note and project never overlap. On failure it shows a toast. It lives in the card, so closing the picker doesn't lose a running change.

After a failed untick the chip comes back in last place until the next load.

Rejected: the user's choices as local state over the cache, with a send loop per project, a bridge for the late frame and `silence()` (built first; about 140 lines for a second click within one request's time); `patchResult.undo()`, which is recorded by position in the list and goes wrong when two ticks overlap; a pause that batches ticks, as the tier has, because each tick is a separate choice; and an Apply button in the picker.

### 7. Mutations patch what the cards don't hold, and a new page waits for running saves

| Mutation | Patches |
| --- | --- |
| `setNoteTier`, `updateNote` | nothing: the card holds its tier and text while it is on the page |
| `setNoteProject` | one entry in `projects`, in the loaded `feedNotes` and `projectNotes` lists |
| `deleteNote` | removes the item from both lists, and lowers `feedOrder`'s total as today |
| `createNote` | with a `projectId`, puts the returned note at the top of that project's list; the feed is never patched |

None of them refetches or invalidates `feedOrder`, `feedNotes` or `projectNotes`. The list of projects is different: `projects` has a tag that creating, renaming and deleting a project invalidate, and it is requested again each time the Projects page or a picker opens.

**A page opened while a change is being saved** would read the old data. Leaving a project page even sends a pending tier change at the same time as the next page's request. So `baseQueryWithCookies` keeps the running mutations, and a query with `extraOptions: { afterSaves: true }` waits for them before it is sent: `feedOrder`, `projectNotes` and `projects`. `feedNotes` doesn't have it. Its first page comes after `feedOrder`, and waiting before a next page would widen the moment in which RTK holds an old copy of the loaded pages.

**Why the tier and the text aren't patched.** Cards never unmount within a visit, so nothing read the patch. With it, the next feed page brought back the old tier from its copy, and the slider jumped back (`main` has this bug).

Rejected: replaying the patches on the response of each running list request (`createPatchReplay`, built first): more code, and it can't add a note that the response lacks; invalidating `projectNotes` after a change, which would reorder the page under the reader.

### 8. The project page loads fresh and then holds still

`projectNotes` has `refetchOnMountOrArgChange: true` and `keepUnusedDataFor: 0`. The page's container is keyed by the project id, so going from one project to another through a chip starts clean: no old cards, drafts or "Just added" labels.

- **Taken out of the project:** a card is dimmed when the projects it shows don't include the page's own. Undo is the same `toggle`. No extra state.
- **Just added:** the container keeps the ids of notes created on this visit to the page.
- **Counts:** the header's count is the number of cached notes that are in the project. The delete dialog's N is the number of those in no other project, and M is the rest.
- **403** shows "Project not found". Any other error shows "Try again".
- **No paging.** The owner expects about 100 notes in the biggest projects. Task 9.1 checks 200 on a phone-sized screen.

Rejected: removing an unticked card at once (a wrong tap would lose the place in the list), and re-sorting after a tier change.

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

"Create" shows when the list has loaded, the trimmed text is 1 to 100 characters, and no project has that name ignoring case. It calls `createProject`, then the same `toggle`. If the second step fails, the project stays, unticked, and the toggle's toast shows. The search text stays after creating. The new project reaches the list through the refetch that its tag causes, and Create stays disabled until then, so it can't be pressed twice.

Rejected: one API route that creates a project and adds the note. It would save a request and a rare half-done state, and it would be a second way to do both.

### 12. The Projects page, rename and delete

- The list, the create field, and rename and delete on the project's own page only. Rejected: a menu on each row (two places for the same actions).
- Rename waits for the server, as the note editor does, with Save and Cancel buttons because a phone has no Esc key. An unchanged name closes the field without a request. The header holds the name in its own state, so the rename patches nothing. The field only takes the focus when it opens: the focus isn't given back to the pencil. Rejected: handling the focus by hand, as the note editor does.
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
- **D5.** The picker shows no note counts. The PickerMobile screen draws them; they would need patching on every tick, and they don't help choose a project. The Projects page shows them.
- **D6.** Enter in the picker's search field creates the project only when no project matches the text, so typing "react" and pressing Enter can't create a near-duplicate of "React best practices".
- **D7.** The picker keeps the search text after creating a project (decision 11). Creating one on the Projects page stays on that page.
- **D8.** A dimmed card's tier, editor, picker and delete still work. The note still exists, only outside the project.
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

- **`projects.ts` (new):** `ProjectEntity { id, name, createdAt, noteCount }`, `GetProjectsSuccessResponse`, `CreateProjectRequestBody`, `CreateProjectSuccessResponse`, `UpdateProjectRequestBody`, `UpdateProjectSuccessResponse`, `DeleteProjectRequestBody { noteIds?: string[] }`, `DeleteProjectSuccessResponse`, `GetProjectNotesSuccessResponse` (`{ project, items }`).
- **`notes.ts`:** `NoteProjectEntity { id, name }`, `NoteEntity.projects: NoteProjectEntity[]`, `CreateNoteRequestBody.projectId?: string`, `AddNoteToProjectSuccessResponse`, `RemoveNoteFromProjectSuccessResponse`.

## Risks / Trade-offs

- [Deleting a project with its notes can't be undone] → The dialog states N, only notes in no other project go, and unticking the checkbox keeps every note. N is what the page shows, and the app sends exactly those ids. The server may delete fewer, never more.
- [A tick or untick is still running when the deletion is confirmed] → The tick is already in the cache, so the note isn't among the ids that are sent, and it stays.
- [A project is ticked, or a note deleted, at the moment the feed loads its next page] → That response brings back the loaded pages as they were when the request started, so the chip or the card can show its old state until the next visit. The change is saved. `main` has the same for a deleted card. Accepted.
- [A project is ticked and fails while its note is being deleted] → An extra toast. Accepted.
- [A save hangs] → A page opened meanwhile shows its skeleton until the save ends. Accepted.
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
