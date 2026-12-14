# Proposal

## Why

Issue #186. Later covers capture well: a note goes in from the feed in seconds, even on a phone. Processing doesn't work as well. The feed brings back one stale note at a time, so there's no way to pull together notes on one topic from different months, find a note by its words, or fix a note's text. The owner's evening deep work needs all three.

#186 is a requirements and design investigation. It records the usage scenarios, the decisions and the design for the processing workflow, and splits the build into three follow-up changes. No observable behavior changes in this change, so it sets `skip_specs: true`. Its `design.md` is a deliberate exception to the runbook, which gives a skip_specs change only a proposal and tasks: the design is the deliverable here.

## What Changes

- **Usage scenarios and decisions,** recorded in `design.md`: S1 a midday scroll on mobile, S2 building a project on desktop, S3 deep work in the evening, S4 finishing a project.
- **Scope of Later:** capture, triage and grouping. Research and write-ups stay in Obsidian, done by hand.
- **The design of three follow-up changes,** to be built in this order:
  1. **Editing a note's text,** inline on the card, with the same rules as creating a note.
  2. **Projects:** a new entity that works like a label. A note can be in several projects, and several projects can be active at once. Notes in a project keep rotating in the feed, and the card shows a chip for each project. The card gets a project picker that can also create a project. Each project gets its own page, `/projects/<id>`, with all of its notes, sorted by tier and then oldest first. Deleting a project can also delete its notes that are in no other project.
  3. **Search and filters on the feed,** as query params: keyword, tier, project membership and a created-date range, combined with AND. Changing a filter starts a new visit, and filtered views never mark notes as seen. This needs projects, because of the project filter.
- **Two ADRs** in `docs/adr/`: projects are labels with a page, not folders; and a filtered feed doesn't mark notes as seen.
- **`CONTEXT.md`:** gains **Project**. **Seen** is redefined as arriving in the _unfiltered_ feed.
- **The follow-ups' GitHub issues:** three existing issues, all with empty bodies, are reused and filled in from `design.md`. Editing goes to #82 (retitled, since it still says "messages"), projects to #155 and search and filters to #171. #174 and #175 (sub-issues of #155) and #156 (a tier filter) are closed as covered, each with a comment that links the issue covering it.

### Out of scope

- All code, schema and spec changes. Each follow-up gets its own branch, explore session, proposal and delta specs.
- Links between notes: parent and child notes, readable codes such as `#142`, and a note detail page. They get their own change later.
- Tags. Projects cover grouping. Tags as a search aid can be reconsidered after projects ship.
- Search by meaning (a search for "AI" finding "artificial intelligence"). It comes later.
- Hiding notes in projects from the feed. It was rejected in favour of chips, because a note hidden in a stalled project would stop coming back.
- A separate Explore or Search page. Search and filters live on the feed itself.
- Note params beyond tier. Later will add them one at a time, so the filter design leaves room for more, but none is defined here.
- Anything project-specific on a note other than its membership.
- The research itself and the write-ups in Obsidian.

## Capabilities

### New Capabilities

<!-- none: this change is design-only (skip_specs) -->

### Modified Capabilities

<!-- none: this change is design-only (skip_specs). The follow-ups will modify `notes` and `feed` and add `projects` (see design.md). -->

## Impact

- **apps/api, apps/web, @later/types, prisma/schema.prisma:** no change in this change. `design.md` sketches what each follow-up will touch.
- **Docs:** this change's `design.md`, two new ADRs (`docs/adr/0003-…`, `docs/adr/0004-…`) and `CONTEXT.md` (Project added, Seen redefined).
- **GitHub:** #82, #155 and #171 get bodies (and #82 and #171 new titles), and #174, #175 and #156 are closed, all with `gh` once the owner confirms the text.
- **Prod:** nothing to run.
