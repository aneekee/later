## Goal

Let the owner fix a note's text in place. Today the only way to change the wording is to delete the note and create a new one, which loses its tier and its place in the rotation. This is F1 of #186, the first of three follow-ups, and the smallest: it depends on nothing.

## Usage scenarios

- **S3: deep work** (evening, 1 to 2 hours, on a project page once #155 ships): reads a project's notes, edits their text, retiers them and deletes used-up ones.
- **S1: midday scroll** (the feed on mobile): spots a typo or a half-formed thought while reading the feed and fixes it on the spot.

## Requirements

- The owner can replace a note's text, with the same rules as creating a note: 1 to 1000 characters, not blank. A blank or too long text gets 400, and the note is unchanged.
- Editing doesn't change the note's tier, its last-seen time, its created time or its place in the current visit.
- A note that doesn't exist or belongs to another user gets 403 "You don't have access to this note", as for a tier change.
- The text is edited inline on the card, in the feed (and on the project page once #155 ships). Saving doesn't refetch the feed, and the card shows the new text at once. When the save fails, the text stays in the editor and an error toast shows.

## Sketch

A proposed direction. This change's explore session re-grills it, and its specs win.

- **API:** `PATCH /api/v1/notes/:noteId` with `{ content }`, in the `notes` module. `UpdateNoteDto` reuses `CreateNoteDto`'s validators, so the two can't drift apart. The service calls `checkNoteAccess` and updates only `text_notes.content`.
- **@later/types:** `UpdateNoteRequestBody { content }` and `UpdateNoteSuccessResponse` (a `NoteEntity`).
- **Web:** an `updateNote` mutation in `notesApi` that patches every loaded `feedNotes` list, as `setNoteTier` does. The editor lives on `FeedItem.tsx`. How editing opens on a phone, where there's no double-click, is this change's call.
- **Data:** no schema change and no raw SQL. The feed SQL doesn't read `content`.

## Open assumptions

Not confirmed yet. This change's explore session settles them; until then the default stands.

- **A6 Editing:** inline on the card, in the feed and on the project page. Same rules as creating: 1 to 1000 characters, not blank. Editing doesn't change the tier, the seen mark or the order of the visit.

## Depends on

Nothing. #155 (projects) reuses the editor on its project page, so this goes first.

## Design and decisions

- #186 and its design: [`openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md`](https://github.com/aneekee/later/blob/main/openspec/changes/archive/2026-12-14-186-feature-investigate-notes-workflow/design.md) (F1, and decisions D1 and D11).
- [ADR 0003: Projects are labels with a page](https://github.com/aneekee/later/blob/main/docs/adr/0003-projects-are-labels-with-a-page.md) and [ADR 0004: A filtered feed marks nothing as seen](https://github.com/aneekee/later/blob/main/docs/adr/0004-a-filtered-feed-marks-nothing-as-seen.md), for the context the editor will live in.

## Screens

On the #186 design canvas, https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT (private to the owner; a Claude Code session on the owner's account reads it with the claude-artifacts connector: `list_files` lists the screens, `read_file` with `project/<Screen>.dc.html` returns one). Where this change's specs settle something differently, the specs win.

- [EditDesktop](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-EditDesktop)
- [EditMobile](https://claude.ai/artifact/QFqimjJtq6NYSoYtCLykCT#artboard-EditMobile), which shows a failed save
