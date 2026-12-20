# Proposal

## Why

Issue #193. Main has 106 commits, no tags and no releases, so there's no way to see what shipped between two points of the app's history. Each merge to main already deploys the app (Vercel for `apps/web`, Railway for `apps/api`), and each PR already lands as one squash commit titled with its branch name. What's missing is a written versioning strategy: when to tag, how to number a tag, and how to get one line per merged PR between two tags.

This change writes that strategy down in `docs/branching-and-releases.md`, next to `docs/sdd-workflow.md`, and replaces the Turborepo boilerplate in `README.md` with a short description that points to it. No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only, per the runbook. The decisions agreed while exploring are recorded below, under Decisions, with the options that were rejected.

## What Changes

- **`README.md` is rewritten.** The Turborepo starter text is deleted. In its place go a one-line description of Later and a pointer to `CLAUDE.md` for commands and architecture, `docs/sdd-workflow.md` for the change loop and the new guide.
- **`docs/branching-and-releases.md`** is a new, short guide that states the decisions below.
- **`CLAUDE.md`** gets one line under Workflow conventions that points to the guide, so sessions follow it.

### Decisions

- **D1. Trunk-based branching.** Feature PRs go from `<issue#>-<type>-<slug>` straight to `main`, as today. Each merge deploys.
  - _Rejected: `develop` → `main`._ The `develop` → `main` PR would need a merge commit, because a squash collapses the batch into one commit, so the release notes show one line and `develop` drifts from `main`. It would also batch the hand-run prod migrations of several PRs into one deploy. Main already deploys and the notes come from tags, so `develop` would add steps without adding anything.
- **D2. One squash-merged PR per change, as a written rule only.** Every change reaches `main` through a PR that is squash-merged and titled with its branch name. The release notes list merged PRs, so a direct push to `main` doesn't appear in them.
  - _Rejected: turning off merge commits and rebase merging in the repo settings, or a branch ruleset that requires a PR._ The owner prefers to keep the settings as they are.
- **D3. SemVer tags, `vMAJOR.MINOR.PATCH`, on `main`.** The bump is the largest one that any PR since the previous tag calls for:
  - **major:** the product's model or core flow changes, so old habits no longer apply (e.g. chats became notes, #163);
  - **minor:** a new user-visible feature or capability (e.g. projects, #190; editing notes, #188);
  - **patch:** only fixes, chores and refactors since the previous tag.
  - _Rejected: CalVer (`v2026.12.20`)_, which needs no bump decision but says nothing about a release's size; _a plain counter (`v1`, `v2`)_, which isn't SemVer.
- **D4. The first tag is `v1.0.0`,** on `main` right after this change merges, as a baseline. Earlier commits stay untagged.
  - _Rejected: backfilling tags on past milestones_, which takes a lot of judgment calls for little benefit; _starting at `v0.1.0`_, which understates an app that has been in production through a product-level shift.
- **D5. The owner creates releases by hand in the GitHub UI, when they decide a milestone is done:** Releases → Draft a new release → a new tag `vX.Y.Z` on target `main` → Generate release notes → edit → Publish. GitHub lists each PR merged since the previous tag as one line (`<PR title> by @<author> in #<n>`) and adds a compare link.
  - _Rejected: a workflow that creates the release on a tag push_, which adds a workflow file when the ask limits this change to md files; _bare git tags read with `git log`_, which keep no notes on GitHub.
- **D6. Tags are the only version.** The `version` fields in the `package.json` files stay as they are and aren't bumped.

### Out of scope

- Grouping the release notes by type (features, bugs, chores). It needs PR labels and a `.github/release.yml`.
- A GitHub Actions workflow that creates releases or tags.
- Backfilling tags on past commits.
- Branch protection, rulesets and merge-method settings on GitHub.
- A `develop` branch and the develop → main → sync loop from the ask. D1 rejects it.
- Bumping or syncing the `package.json` versions.
- Creating the `v1.0.0` release itself. The owner does it after the merge (see `tasks.md`, Workflow follow-up).

## Capabilities

### New Capabilities

<!-- none: docs and workflow only (skip_specs) -->

### Modified Capabilities

<!-- none: docs and workflow only (skip_specs) -->

## Impact

- **apps/api, apps/web, @later/types, prisma/schema.prisma:** no change.
- **Docs:** `README.md` (rewritten), `docs/branching-and-releases.md` (new) and `CLAUDE.md` (one line under Workflow conventions).
- **GitHub:** no setting changes. After the merge the owner publishes the `v1.0.0` release in the UI.
- **Prod:** nothing to run. The merge deploys as usual and changes nothing at runtime.
