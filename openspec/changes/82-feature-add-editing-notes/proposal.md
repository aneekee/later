# Proposal

## Why

Today the only way to fix a note's wording is to delete it and create it again, which loses its tier and its place in the rotation (#82). This is F1 of #186 and the smallest of its three follow-ups. It depends on nothing, and #155 (projects) reuses its editor on the project page, so it goes first.

## What Changes

- A new route, `PATCH /api/v1/notes/:noteId` with `{ content }`, replaces a note's text. It follows the create rules: 1 to 1000 characters, not blank, and no other field. Success is 200 with `"Note update successful"` and the whole note.
- Only the owner can edit a note. A missing note or another user's note gets 403 `"You don't have access to this note"`, as for a tier change.
- An edit changes only the text. The tier, the last-seen time, the created time and the note's place in the current visit stay as they are.
- Each feed card gets a pencil button in its footer, next to delete, at every screen size. It opens an inline editor in place of the text: a textarea, an n/1000 counter, Cancel and Save.
- Saving waits for the server. While it runs, the textarea is read-only and Save shows a spinner. On success the editor closes and the card shows the new text, without refetching the feed. On failure the editor stays open with the draft and an error toast shows.
- The keys match the note input: Enter saves, Shift+Enter adds a line and Esc cancels. Saving text that hasn't changed closes the editor and sends nothing.
- Only Save and Cancel (or Esc) close the editor, and several cards can be in edit mode at once. Cancel discards the draft without asking.
- The tier slider and delete keep working during an edit and a save. Confirming a delete silences an in-flight save, as it already does for a tier change.
- The editor is its own component in `features/notes/components`, so the project page in #155 can use it as is.

### Out of scope

- Editing on the project page. #155 adds that page and puts this editor on it.
- Opening the editor by double-clicking or tapping the text. Links and text selection keep working as today.
- An "edited" label, an `updated_at` column, or any other schema change.
- Detecting conflicting edits from two tabs or devices. The last save wins.
- Keeping a draft after leaving the page or pressing "Start over", and asking before discarding one.
- Notes longer than 1000 characters. The editor keeps its 1000-character limit.
- Edit history and undo.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `notes`: adds editing a note's text through the API, with its validation and access rules.
- `feed`: adds the inline editor on the feed card, and extends "A visit keeps one order" and "The counter never requests the feed" to cover editing.

## Impact

- `apps/api`: the `notes` module (controller, DTO, service, types).
- `apps/web`: `features/notes` (the `updateNote` mutation and a new `components` folder for the editor) and `features/feed/components/FeedItem.tsx`.
- `@later/types`: `notes.ts` gains the update request and response types.
- `prisma/schema.prisma`: no change and no migration. No raw SQL reads `content`.
- Docs: the feed cache rule in `CLAUDE.md` names editing.
