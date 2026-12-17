# Proposal

## Why

Notes on one topic are captured months apart and come back one at a time in the feed, so there is no place to read and work through them together (#155). This is F2 of #186, the second of its three follow-ups. It needs note editing (#82, merged), and search and filters (#171) need it for their project filter. It replaces #174 and #175.

## What Changes

- **Projects.** A user can create, rename, list and delete projects. A name is trimmed, 1 to 100 characters, and unique per user regardless of case. A project works like a label (ADR 0003): a note can be in any number of projects, or in none.
- **Membership.** New routes put a note in a project and take it out. Doing either twice changes nothing. Membership never changes a note's tier, its last-seen time or its place in the rotation.
- **Notes carry their projects.** Every note the API returns has `projects`, in the order they were added. `POST /api/v1/notes` takes an optional `projectId`, so a note can be created in a project.
- **Chips on the card.** Each card shows one chip per project. A phone shows the first two and "+N", which expands in place. In the feed the chips are plain labels. On a project page they link to the other projects, and the page's own project has no chip.
- **Project picker on the card.** A layers button opens a sheet with a search field and the list of projects: at the right side on desktop, from the bottom on a phone. A tick shows in the picker at once, is saved right away, and goes back with a toast when saving fails. The card's chips follow the save. Typing a new name offers "Create", which creates the project and ticks it.
- **Projects page.** `/projects`, linked from the sidebar, has a create field and lists each project's name and note count, newest first.
- **Project page.** `/projects/<id>` shows all of the project's notes at once, by tier from S to D and then oldest first, with the same card actions as the feed. It marks nothing as seen. Cards keep their place while the page is open:
  - a retiered card stays where it is;
  - a card taken out of the project leaves the list, and a toast offers Undo, which puts it back in its place;
  - a note added from the page's input goes on top, marked "Just added".
- **Rename and delete on the project page.** The header renames the project in place. Deleting asks first, with a checkbox, on by default, that also deletes the notes that aren't in another project. Only the notes the dialog counted are deleted.
- **Access.** A project that doesn't exist and another user's project get the same 403, "You don't have access to this project".

### Out of scope

- Search and filters on the feed, including the project filter (#171). Building a project from a filtered feed (scenario S2) works once #171 ships; until then notes are ticked from the unfiltered feed.
- Adding a project to notes written in the feed's input.
- Hiding notes that are in a project from the feed (rejected in ADR 0003).
- Anything on a project other than its name: description, color, status, archive, manual order, sharing.
- Anything project-specific on a note other than its membership, and ordering a project by when notes were added.
- Paging, or a limit on the number of projects or of notes in a project.
- Ticking several notes at once.
- Undoing a project's deletion.
- Live updates between tabs or devices.

## Capabilities

### New Capabilities

- `projects`: creating, listing, renaming and deleting projects, the Projects page, the project page, and the chips and project picker on a note card. A project has its own routes, pages and lifecycle, and none of `auth`, `notes`, `feed` and `dashboard` owns those.

### Modified Capabilities

- `notes`: every returned note carries its projects, notes can be put in and taken out of a project, and creating a note accepts an optional project. An edit still accepts only the text.
- `feed`: the card's footer gains the project picker, its chips are plain labels, and a project change or a deletion requests only that note's 10 notes again and never the order, so every card keeps its place. A deletion no longer lowers the counter's total during the visit. A saved tier and text stay on the card while more notes load.

## Impact

- `apps/api`: a new `projects` module. The `notes` module gains the membership routes, `projectId` on create and `projects` on every returned note.
- `apps/web`: a new `features/projects`; one shared RTK Query API with tags in `shared/api/api.ts` in place of one per feature, and a query per feed page in place of the infinite query; two lazy routes in `App.tsx`; a link in `AppSidebar.tsx`. The note card and the note input move from `features/feed` to `features/notes`, so both pages share them. A new `checkbox` UI component, with no new dependency.
- `@later/types`: a new `projects.ts`; `notes.ts` gains `projects` on a note, `projectId` on create and the membership responses.
- `prisma/schema.prisma`: two new tables, `projects` and `note_projects`, in one migration with a hand-written unique index. Nothing is renamed and there is no backfill. The owner checks the production database's locale first, and migrates production before the new API is released.
- Docs: `CLAUDE.md` (capabilities, ownership checks, the shared API and its tags, routes), `openspec/config.yaml` and `docs/sdd-workflow.md` (the list of capabilities).
