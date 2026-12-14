# Tasks

This change is design-only: it touches no code, schema or specs. Applying it writes two ADRs and the new glossary terms, and hands the design over to the follow-ups' GitHub issues. Every decision these tasks write down comes from `design.md`. Don't make new ones here.

Run the groups in order. Groups 1 and 2 touch different files and could run in parallel, each in its own git worktree, but they're too small to make that worth it. Group 3 links the ADRs and the glossary from groups 1 and 2.

## 1. ADRs

- [ ] 1.1 With the `domain-modeling` skill (`.claude/skills/domain-modeling/ADR-FORMAT.md`), write `docs/adr/0003-projects-are-labels-with-a-page.md` from design.md D3, D4 and D6. Say that a note can be in many projects, that notes in a project keep rotating with chips on their cards, and that each project has a page with a stable order and no seen marks. Name the lesson from chats (#157). Its Considered Options are: a folder with one project per note, hiding notes in projects from the feed, the project page as a filtered feed, and tags. Verify that the number follows `0002`, the file matches ADR-FORMAT (a title and a short paragraph, then the optional sections) and it names no route, table or component
- [ ] 1.2 Same skill: write `docs/adr/0004-a-filtered-feed-marks-nothing-as-seen.md` from design.md D8 and D9. Say that search and filters narrow the feed's list as query params, that a filter change starts a new visit, and that only the unfiltered feed sends seen marks. Refer to ADR 0002, which made marking its own request. Its Considered Options are: marking in every view, and a separate Search page. Verify the same way as 1.1, and that it doesn't contradict ADR 0002's Consequences
- [ ] 1.3 Gate: `pnpm --filter api exec prisma generate`, `pnpm build`, `pnpm lint` and `openspec validate 186-feature-investigate-notes-workflow --strict` all pass (docs only, so no build output should change). Commit `186: ADRs for projects and the filtered feed`

## 2. Glossary

- [ ] 2.1 With the `domain-modeling` skill (`CONTEXT-FORMAT.md`), add **Project** to `CONTEXT.md` under Language, as design.md's "Glossary and ADRs" section defines it, with _Avoid_: folder, tag, plate, collection, chat. Verify that the definition is one or two sentences and names no route, param or table
- [ ] 2.2 Same skill: redefine **Seen** in `CONTEXT.md` so that a note is seen once it arrives in the _unfiltered_ feed and is marked, and that a new note is still created already seen. Check whether **Feed** and **Visit** need "a filter narrows the list" and "changing a filter starts a new visit", and add them only as domain language. Verify that the "Retired terms" list is unchanged and that no term contradicts ADR 0003 or 0004
- [ ] 2.3 Gate: `pnpm --filter api exec prisma generate`, `pnpm build`, `pnpm lint` and `openspec validate 186-feature-investigate-notes-workflow --strict` all pass. Commit `186: add Project to the glossary, redefine Seen`

## 3. Follow-up issues

- [ ] 3.1 Draft the three issue updates in `openspec/changes/186-feature-investigate-notes-workflow/issues.md`, which stays as a record of what was handed over. Each body is self-contained, because it becomes the follow-up's `ask.md` verbatim. It holds the goal, the usage scenarios it serves (S1 to S4), its requirements and sketch from design.md (F1, F2 or F3), its open assumptions (A1 to A13), what it depends on, links to ADRs 0003 and 0004 and to #186's design.md, and the design canvas link with that follow-up's screens (design.md, under Follow-up changes). The updates:
  - #82: retitle to `[feature] Add editing notes`, and fill the body from F1.
  - #155: keep the title, and fill the body from F2.
  - #171: retitle to `[feature] Add feed search and filters`, and fill the body from F3.
  - Close #174 and #175, each with a comment that #155 covers it.
  - Close #156, with a comment that #171 covers it.

  Verify that every F1 to F3 requirement and every A1 to A13 assumption appears in exactly one draft (A5 in both #155 and #171), and that each draft links the canvas and lists its follow-up's screens

- [ ] 3.2 Show the drafts from 3.1 to the owner, and ask before writing anything to GitHub. On their yes, update the three issues with `gh issue edit <n> --title … --body-file …`. Verify with `gh issue view 82`, `gh issue view 155` and `gh issue view 171` that each title and body matches its draft
- [ ] 3.3 With the same yes, close the covered issues: `gh issue close 174 --comment "Covered by #155 (see #186's design)"`, the same for 175, and `gh issue close 156 --comment "Covered by #171 (see #186's design)"`. Verify that `gh issue list --state open` no longer lists #174, #175 or #156
- [ ] 3.4 Gate: `pnpm --filter api exec prisma generate`, `pnpm build`, `pnpm lint` and `openspec validate 186-feature-investigate-notes-workflow --strict` all pass. Commit `186: hand the design over to #82, #155 and #171`

## Workflow follow-up

- Review gate (owner): read proposal.md and design.md, run `openspec validate 186-feature-investigate-notes-workflow --strict`, and commit `186: plan`.
- Apply in a fresh session (`/opsx:apply 186-feature-investigate-notes-workflow`), then `/opsx:verify`.
- `/opsx:archive` as the PR's last commit. Specs are skipped, so there's nothing to sync. Groups 1 and 2 already wrote the ADRs and the glossary terms, so archive's promote step should find nothing new.
- Open the PR and squash-merge it as `186-feature-investigate-notes-workflow`. There are no prod steps.
- After the merge, start the follow-ups one at a time, in order. For each one, run `openspec new change <branch>` and copy the issue body into `ask.md` verbatim, then run `/opsx:explore` and grill:
  - F1 on `82-feature-add-editing-notes`;
  - then F2 on `155-feature-add-note-projects`;
  - then F3 on `171-feature-add-feed-search-and-filters`.
