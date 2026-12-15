# Tasks

Run the groups in order, one commit each. They can't run in parallel: group 2 needs group 1's types, and group 3 needs group 2's mutation and group 1's route.

**Setup**

- **Gate:** from the repo root, `pnpm --filter api exec prisma generate && pnpm build && pnpm lint`.
- **Servers:** start `api` and `web` from `.claude/launch.json` (ports 3000 and 5175), with local Postgres running (`docker compose up -d` in `apps/api`).
- **Test users:** local sign-ups only, with notes created by curl. Reuse existing local ones. **U3** owns 3 notes; **U25** owns 25, one of them with a link and one with several lines; **UX** owns one note that U3 uses for the 403 checks.
- **Database checks:** `docker exec later-postgres-1 psql -U postgres -d later`.
- **Slow or failing saves:** a temporary API middleware that delays `PATCH /api/v1/notes/*` by a few seconds, or makes it fail with 500 or without a response. Remove it after the checks, and check that `git diff` doesn't hold it.

## 1. API: edit a note's text

- [x] 1.1 `packages/types/src/notes.ts`: add `UpdateNoteRequestBody` and `UpdateNoteSuccessResponse` (design.md, Types). Verify with `pnpm --filter api exec tsc --noEmit` after 1.2.
- [x] 1.2 `apps/api/src/notes/` (`notes.dto.ts`, `notes.types.ts`, `notes.service.ts`, `notes.controller.ts`): add `UpdateNoteDto extends CreateNoteDto`, `UpdateNoteServiceDto`, `NotesService.updateNote` (`checkNoteAccess`, then a nested `textNote` update with `NOTE_SELECT`), and `@Patch(':noteId')` responding `"Note update successful"` with the whole note (design.md Decision 7). Verify with curl as U3:
  - a new text gives 200 with `"Note update successful"` and `data` holding `id`, the new `content`, `createdAt` and `tier`; a text with `\n` comes back unchanged; `GET /api/v1/notes?ids=<id>` then returns the new text;
  - 1000 characters give 200; 1001 give 400 with `"content must be shorter than or equal to 1000 characters"`; `"   "` gives `"content must not be blank"`, `""` gives `"content should not be empty"`, `{}` gives `"content must be a string"`, and `{ "content": "x", "tier": "S" }` gives `"property tier should not exist"`, each 400 with the note unchanged;
  - UX's note and a made-up id give 403 `"You don't have access to this note"`, and UX's note is unchanged; no cookie gives 401.
- [x] 1.3 Check in the database and with curl that an edit changes only the text: for a U3 note with tier A and an old `seen_at`, `tier`, `seen_at` and `created_at` are the same before and after the edit, and `GET /api/v1/feed/notes/order` returns the same ids in the same order before and after.
- [x] 1.4 Run the gate, and check that Swagger (`/api/docs`) shows `PATCH /api/v1/notes/{noteId}` with a `content` body.

## 2. Web: the updateNote mutation

- [x] 2.1 Move the length limit: add `features/notes/const/notes.constants.ts` with `NOTE_MAX_LENGTH = 1000`, remove `FEED_NOTE_MAX_LENGTH` from `features/feed/const/feed.constants.ts`, and import the new constant in `features/feed/components/FeedNoteInput.tsx` (design.md Decision 9). Verify with `pnpm --filter web exec tsc -b`, and that `git grep FEED_NOTE_MAX_LENGTH -- apps/web` finds nothing.
- [x] 2.2 `features/notes/types/notes.types.ts` and `features/notes/api/notes.api.ts`: add `UpdateNoteParams` and the `updateNote` mutation (`PATCH v1/notes/:noteId`). Its `onQueryStarted` writes only `content` into every loaded `feedNotes` list and never refetches or invalidates `feedOrder` or `feedNotes` (design.md A1). Export `useUpdateNoteMutation`, and extend the comment above `notesApi`. Verify with `pnpm --filter web exec tsc -b`.
- [x] 2.3 `CLAUDE.md`: the feed cache rule says a create, delete, tier change or edit must never refetch or invalidate either query, and that an edit patches only `content` in every loaded `feedNotes` list. Also name editing in "What this is" and in the API section's list of note routes in the `notes` module. Verify by reading it against `notes.api.ts`.
- [x] 2.4 Run the gate.

## 3. Web: the editor on the feed card

- [x] 3.1 `features/notes/hooks/useNoteEditor.ts`: the editor's state for one note (open, draft, save through `useUpdateNoteMutation`, the error toast with `"Note update failed"` as fallback, `silence()`, and focus handling) as in design.md Decisions 2, 5, 6 and 8 and A3 to A6. Verify with `pnpm --filter web exec tsc -b`.
- [x] 3.2 `features/notes/components/NoteEditor.tsx`: the textarea labeled "Note text" (`maxLength` from `NOTE_MAX_LENGTH`, read-only while saving), the `<length>/1000` counter, Cancel and Save with a `Spinner`, and the keys Enter, Shift+Enter and Esc (design.md Decision 3). Verify with `pnpm --filter web exec tsc -b`.
- [x] 3.3 `features/feed/components/FeedItem.tsx`: add the pencil button ("Edit note", `PencilIcon`) before delete, swap the text for `NoteEditor` while editing, and make `onBeforeDelete` also call the editor's `silence()`. Verify with `pnpm --filter web exec tsc -b`.
- [x] 3.4 Check the button in the browser as U25, at 375×812 and 1280×640: every card shows the pencil next to delete; double-clicking a word selects it and opens nothing; clicking a link opens it in a new tab and opens nothing; `read_page` shows a button named "Edit note".
- [x] 3.5 Check the open editor in the browser: the pencil replaces the text with a focused textarea, the cursor after the last character, the counter at the text's length, Cancel and Save, with the date, slider and footer still shown; typing 3 characters adds 3 to the counter; at 1000 characters nothing more is typed and the counter shows `1000/1000`; adding lines grows the textarea and the card.
- [x] 3.6 Check closing in the browser: clicking outside, scrolling and creating a note leave the editor open with its draft; two cards can be in edit mode with separate drafts; Cancel, Esc and the pencil close it with no request, no confirmation and the saved text, and the pencil has focus after; "Start over" drops the draft and the note's card in the new list shows the saved text with no editor.
- [x] 3.7 Check saving in the browser, reading the network tab:
  - Save and Enter each send one `PATCH` with the draft as typed; on 200 the editor closes, the card shows the new text and the pencil has focus; Shift+Enter adds a line and sends nothing; a saved `https://example.com` shows as a link;
  - with a slow save: the textarea can't be typed in, Save shows a spinner, and Save, Enter, Cancel and Esc send nothing more and keep the editor open;
  - a blank draft disables Save and Enter sends nothing; an unchanged text, and one changed and changed back, close the editor with no request;
  - after a save, reopening the editor shows the new text as the draft (the card reads it from the cache), the old text never flashes between the editor closing and the new text showing (design.md, Risks), the card keeps its place, the counter's total doesn't change, and no order or note request was made because of the edit.
  - Fix during apply: the old text did show for a moment. RTK batches the cache patch's store notification to the next animation frame, so the closed editor first rendered the old `item.content`. As design.md Risks says, `useNoteEditor` now returns `content`, the saved text until the cache catches up, and `FeedItem` shows it.
- [x] 3.8 Check failed saves in the browser: change the note's `user_id` to UX in the database while its editor is open, then Save: the editor stays open with the draft and the toast shows `"You don't have access to this note"` (put `user_id` back after). With the API stopped, Save shows `"Note update failed"` and keeps the draft. Pressing Save again sends one new request.
- [x] 3.9 Check the tier and delete during an edit in the browser: moving the tier while editing saves the tier and keeps the editor and its draft; with a slow save, moving the tier to A and then saving an edit sends both requests, and the card ends with tier A and the new text; deleting a card in edit mode shows the dialog and removes the card; with a slow save that fails, confirming the delete before it responds shows no edit toast.
- [x] 3.10 Remove the temporary middleware, then run the gate.

## 4. Review fix: a save keeps the user's focus

- [x] 4.1 `features/notes/hooks/useNoteEditor.ts`: when a save succeeds, focus the pencil only if the focus is still in the editor (the textarea, the pencil or nowhere), with `preventScroll`; a failed save refocuses the textarea with `preventScroll` too (design.md A5). Check in the browser with a slow save: Enter and Save still leave the focus on the pencil; opening another card's editor and typing during the save keeps the focus there with no scroll; scrolling the card out of view during the save leaves the page where it is. Then run the gate.

## Workflow follow-up

- Release the API, then the web app.
- Close #82 when the PR merges.
- When archiving, no Decision in design.md looks hard to reverse enough for an ADR; check again then.
