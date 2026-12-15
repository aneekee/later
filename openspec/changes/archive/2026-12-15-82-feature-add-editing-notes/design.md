# Design

## Context

See proposal.md for why. A note is a `Note` row with a `TextNote` row that holds `content`. The `notes` module already has create, tier and delete. A tier change is the closest model for an edit: one route, `checkNoteAccess` first, and a web mutation that patches every loaded `feedNotes` list instead of refetching, because refetching the feed starts a new visit.

`FeedItem.tsx` renders the text with `TextWithLinks`, the tier slider (`useBatchedTier`) and a delete button that opens `DeleteFeedNoteDialog`. The dialog calls `onBeforeDelete` before it sends the delete, and the card uses that to cancel its tier change. `FeedNoteInput.tsx` is the model for the keys: Enter submits, Shift+Enter adds a line, the textarea is read-only while the request runs, and the error toast comes from `useDisplayErrorToast`.

## Goals / Non-Goals

**Goals:**

- One editor that the feed card uses now and the project page (#155) uses later without changes.
- An edit and a tier change on the same note never overwrite each other, in the database or in the cache.
- Same validation on create and edit, from one source.

**Non-Goals:**

- A general note update (tier, projects and text in one request). The tier keeps its own route.
- Patching caches other than `feedNotes`. #155 adds its own list and patches it.

## How it fits together

```
pencil ──> editor open (draft = saved text)
             │ Save / Enter
             ├─ draft === saved text ──> close, no request
             └─ PATCH /api/v1/notes/:id { content }
                  ├─ 200 ──> updateNote patches content in every loaded feedNotes list
                  │          ──> editor closes, card shows the new text
                  └─ error ──> editor stays open, toast
             │ Cancel / Esc / pencil ──> close, no request
```

## Decisions

### 1. A pencil button in the footer opens the editor

The pencil sits in the card footer, before the delete button, on every screen width, labeled "Edit note" like the delete button. The text itself opens nothing, so links open and text can be selected as today.

Rejected:

- **Double-click on the text** (desktop) with a long-press or tap on phones: it clashes with selecting a word and with links, and a phone has no double-click.
- **A pencil only on phones**, and double-click on desktop: two ways to learn, and the desktop way still breaks selection.
- **An item in a "…" menu**: one more tap for an action that S1 and S3 both use often, and the card has room for one more icon.

### 2. Saving waits for the server

Save sends the request and keeps the editor open until it responds. While it runs, the textarea is read-only (not disabled, so it keeps focus, as in `FeedNoteInput`) and Save shows a `Spinner`. On 200 the editor closes and the card shows the saved text. On failure the editor stays open with the draft and the error toast shows.

Rejected:

- **Optimistic save**, as the tier slider does: the card would show the new text and then have to put the draft back into a closed editor on failure. Text is typed work, so losing it to a revert is worse than waiting a moment.
- **Close at once and show a toast on failure**: the draft would be lost.

### 3. The keys match the note input

Enter saves, Shift+Enter adds a line, and Esc cancels. Users already know them from the note input.

Rejected: Ctrl/Cmd+Enter to save (differs from the note input and has no phone equivalent), and Enter for a line break with only the button to save.

### 4. The editor keeps the 1000-character limit

The textarea has `maxLength` 1000, as the note input does. Every note was created with that limit, so no note is longer and none needs a scenario.

Rejected: a soft limit that lets a longer note be opened and only blocks saving. No such note exists.

### 5. An unchanged text closes the editor and sends nothing

Save and Enter compare the draft with the saved text exactly, characters and whitespace alike. If they're equal, the editor closes without a request.

Rejected: sending it anyway (a wasted request that can still fail and show a toast for nothing), and disabling Save until the text changes (then Enter on an unchanged text does nothing, and the user has to find Cancel).

### 6. Only Save and Cancel close the editor, and drafts are not kept

Clicking outside, scrolling, creating a note and opening another card's editor leave an editor open. Several cards can be in edit mode at once. Cancel, Esc and the pencil discard the draft without asking. Leaving the page or pressing "Start over" unmounts the cards, and their drafts go with them.

Rejected:

- **One editor at a time**, closing the others: it either drops a draft silently or needs a prompt.
- **Closing on blur or saving on blur**: a phone keyboard blurs often, and a save the user didn't ask for can fail.
- **Asking before discarding a changed draft**: a dialog for a short text, and the saved text is still there.
- **Keeping drafts across visits** (in the store or `localStorage`): more state for a rare case.

### 7. API: `PATCH /api/v1/notes/:noteId` with a required `content`

- `UpdateNoteDto extends CreateNoteDto`. class-validator inherits the decorators, so the two DTOs can't drift apart, and Swagger reads the inherited `@ApiProperty`. Any other field gets 400 from the global `ValidationPipe` (`forbidNonWhitelisted`).
- `NotesService.updateNote` calls `checkNoteAccess`, then updates the note with a nested `textNote: { update: { content } }` and `select: NOTE_SELECT`, and returns `mapToNoteEntity`. Nothing else on `notes` is written, so `tier`, `seen_at` and `created_at` stay.
- The controller responds 200 with `"Note update successful"` and the whole `NoteEntity`.

Rejected:

- **`PUT /api/v1/notes/:noteId/content`**, matching the tier route: `PATCH` on the note itself reads as "change part of the note", and the response is the whole note.
- **An optional `content`**, to let one route change more fields later: then `{}` would be a valid request that changes nothing. A new field can make `content` optional when it comes.
- **Returning only `{ id, content }`**, like the tier route: the whole note costs nothing and is what F2's list will want.
- **Copying the create decorators** into a new DTO: they would drift apart.

### 8. The tier slider and delete keep working during an edit

The editor replaces only the text; the footer stays. A tier change during an edit or a save goes through `useBatchedTier` as usual. Confirming a delete calls the card's `onBeforeDelete`, which already cancels the tier change, and now also silences the editor: a save that is still running then shows no toast when it fails. If the delete fails, the next Save of that editor shows its errors again, as the next tier change does.

Rejected: disabling the slider and delete while editing (S3 retiers and deletes while editing), and closing the editor when delete is pressed (a cancelled dialog would lose the draft).

### 9. The editor lives in `features/notes`

- `features/notes/hooks/useNoteEditor.ts` holds the editor's state for one note: open or closed, the draft, the save (`useUpdateNoteMutation`), the toast, the silence flag and focus handling. It returns what the card needs: `content` (the text to show, see Risks), `isEditing`, `toggle`, `silence`, a ref for the pencil, and the props for the editor.
- `features/notes/components/NoteEditor.tsx` renders the textarea, the counter, Cancel and Save from those props.
- `FeedItem.tsx` keeps the pencil and the text, and swaps the text for `NoteEditor` while `isEditing`.
- The 1000-character limit moves from `features/feed/const` (`FEED_NOTE_MAX_LENGTH`) to `features/notes/const/notes.constants.ts` (`NOTE_MAX_LENGTH`), so the notes feature doesn't import feed constants. `FeedNoteInput` imports it from there.

#155 moves the card into a note card shared by the feed and the project page (#186 design). The hook and component move with no change.

Rejected: building the editor into `FeedItem.tsx` (#155 would have to pull it out again), and putting it in `shared/` (it calls `notesApi`, so it belongs to the notes feature).

## Confirmed defaults

The explore session proposed A1 to A5 and the propose session added A6 and A7. The owner confirmed all seven on 2026-12-14. They are decisions like the ones above; the specs named next to each one follow them.

- **A1. Cache patch writes only `content`.** `updateNote`'s `onQueryStarted` waits for `queryFulfilled`, then writes the returned `content` (or the sent one) into the matching item of every loaded `feedNotes` list, found with `selectCachedArgsForQuery`, through `feedApiEndpoints.util.updateQueryData`. It never refetches or invalidates `feedOrder` or `feedNotes`. Writing the whole returned note could put back an old tier while a tier save is still in flight: `useBatchedTier` copies the cached tier into its confirmed value. `setNoteTier` already writes only `tier`, so the two patches never overwrite each other. Rejected: writing the whole returned note, and invalidating `feedNotes` (a refetch starts a new visit). (feed: "A saved edit is written into the loaded feed", "The tier and delete work during an edit".)
- **A2. Out of scope:** an "edited" label, an `updated_at` column (the ask rules out a schema change), and conflict checks between tabs or devices: the last save wins. Rejected for now: each needs a schema change or a version check, and nothing in S1 or S3 needs them yet. (proposal: Out of scope.)
- **A3. The error toast** shows the server's message, or `"Note update failed"` when there is none, as the create and delete toasts do. Rejected: a fixed message, which would hide the 403's reason. (feed: "A failed save keeps the draft".)
- **A4. The editor's details.** Save is disabled while the draft is blank. A `<length>/1000` counter shows while editing. The textarea grows with its text (the `Textarea` component already has `field-sizing-content`). The text is sent exactly as typed, with no trimming, as on create. Rejected: trimming on save (create doesn't trim, so the two would differ), and a fixed-height textarea with a scrollbar. (feed: "The editor replaces the card's text", "The editor rejects a blank draft", "Saving waits for the server".)
- **A5. Focus.** Opening the editor puts the cursor at the end of the text. Closing it, by Save or Cancel, returns focus to the pencil. Pressing the pencil while the editor is open acts as Cancel. A save can be slow, and the user may type in another card's editor or the note input, or scroll away, while it runs: when it ends, the pencil takes the focus only if it is still in the editor (the textarea, the pencil, or nowhere, as Save loses it while disabled), and neither a successful nor a failed save scrolls the page (`preventScroll`). Rejected: selecting the whole text on open (one keystroke would replace it), a pencil that does nothing while the editor is open, and always focusing the pencil after a save (found in review: it took the focus from the field the user was typing in and scrolled back to the card). (feed: "The editor replaces the card's text", "Cancel discards the draft", "The end of a save keeps the user's focus and scroll".)
- **A6. Nothing closes the editor during a save.** Cancel, Esc and the pencil do nothing while a save runs, so the user never sees the editor close and the text change later anyway. It follows from decision 2 the way the delete dialog's disabled Cancel does. Rejected: letting Cancel close the editor mid-save, after which the card would change to the saved text anyway. (feed: "Saving waits for the server".)
- **A7. The pencil shows as pressed** (`aria-pressed`, with the ghost button's hover background) while its editor is open, as on the EditMobile screen. Not in the specs. Rejected: no pressed state, which leaves no sign of which pencil closes which editor.

## Types (`@later/types`)

`notes.ts` gains:

- `UpdateNoteRequestBody { content: string }`
- `UpdateNoteSuccessResponse extends BaseSuccessResponse<NoteEntity>`

The web app adds `UpdateNoteParams { noteId: string; body: UpdateNoteRequestBody }` to `features/notes/types/notes.types.ts`.

## Data

No schema change and no migration. Only `text_notes.content` is written, through Prisma. No raw SQL names `content` or `text_notes`: the feed's `Prisma.sql` queries (`feed.service.ts`, `feed.utils.ts`) read only `notes`.

## Risks / Trade-offs

- [The schema allows a `Note` without a `TextNote`, and the nested update then fails with a Prisma "record not found" error, a 500] → No such note exists among the ~1.4M notes in the local database, and every create writes both rows. If one shows up, switch the nested write to `upsert`.
- [A note deleted between `checkNoteAccess` and the update also gives a 500] → The same race exists for tier and delete today. The editor shows the toast and keeps the draft.
- [Two tabs edit the same note, and the last save wins without a warning] → Accepted (A2). The other tab shows its old text until its next visit.
- [The card could show the old text for a moment between the editor closing and the cache patch] → It does without a guard: RTK's default auto-batching delays the store notification of `updateQueryData` to the next animation frame, so the editor's own close renders the old `item.content` first (task 3.7 saw it in the browser). `useNoteEditor` therefore keeps the saved text and its `content` shows it while `item.content` still holds the value it had when the save started; once the cache patch lands, `content` follows the cache again. The card renders `content`, and reopening the editor and the unchanged-text check use it too.
- [A save that fails after the card unmounted (the user left the page) still shows its toast] → Intended: it tells the user the edit didn't land. Only a confirmed delete silences it.
- [Validation errors arrive as an array of messages] → The editor never sends a blank or too-long text, so the toast won't show one in normal use.

## Migration Plan

No database migration. Release the API, then the web app. A web app older than the API simply doesn't show the pencil. To roll back, revert the web app first, then the API.
