# Tasks

This change is docs-only: it touches no code, schema or specs. It writes the versioning strategy from proposal.md (D1 to D6) into `docs/branching-and-releases.md`, points `README.md` and `CLAUDE.md` at it and drops the Turborepo boilerplate from `README.md`. Don't make new decisions here. There is one group, so nothing runs in parallel.

## 1. Release guide

- [x] 1.1 Rewrite `README.md`. Delete all of the Turborepo starter text. Write, in this order:
  - a `# Later` title and a description of at most two sentences, taken from `CLAUDE.md`'s "What this is" (a feed-like notes app: notes, tiers, the feed, projects, the dashboard; a pnpm + Turborepo monorepo of `apps/api`, `apps/web` and `packages/types`);
  - one line that points to `CLAUDE.md` for commands, architecture and conventions, and to `docs/sdd-workflow.md` for the change loop;
  - a `## Branching and releases` section that states D1 to D6 as short rules, with no rejected options and no rationale beyond half a sentence each: trunk-based branching, where each merge to `main` deploys (D1); one squash-merged PR per change, titled with its branch name, because a direct push to `main` doesn't appear in the release notes (D2); SemVer tags on `main`, with the meaning of major, minor and patch and the "largest bump since the previous tag" rule (D3); `v1.0.0` as the first tag (D4); the GitHub UI steps for a release (Releases → Draft a new release → new tag `vX.Y.Z` on `main` → Generate release notes → edit → Publish) (D5); tags as the only version, with `package.json` versions not bumped (D6).

  Verify that the file has no Turborepo boilerplate left (no `create-turbo`, `my-turborepo`, `Next.js` or Remote Caching text), that every one of D1 to D6 appears in the section, that it names no `develop` branch and that the whole file fits on one screen (about 40 lines)

- [x] 1.2 In `CLAUDE.md`, under Workflow conventions, add one bullet right after the branch-naming bullet: releases are SemVer tags on `main`, made by hand in the GitHub UI with generated notes, per the README's "Branching and releases" section. Verify that it is one bullet and that it doesn't restate the README's rules
- [x] 1.3 Gate: run `pnpm exec prettier --check README.md CLAUDE.md` (run `pnpm exec prettier --write` on the two files if the check fails), then `pnpm --filter api exec prisma generate`, `pnpm build`, `pnpm lint` and `openspec validate 193-chore-setup-versioning-strategy --strict`. All pass (docs only, so no build output should change). Commit `193: add the versioning strategy to README`
- [x] 1.4 The owner's call after 1.1 to 1.3: move the "Branching and releases" section out of `README.md` into `docs/branching-and-releases.md` (a `# Branching and releases` title, same rules), next to `docs/sdd-workflow.md`. `README.md` keeps the owner's one-line description and a list of links to `CLAUDE.md`, `docs/sdd-workflow.md` and the new guide; the `CLAUDE.md` bullet points to the new file. Rerun the 1.3 gate with `pnpm exec prettier --check README.md CLAUDE.md docs/branching-and-releases.md`. Commit `193: move the release guide to docs`

## Workflow follow-up

- Review gate (owner): read proposal.md, run `openspec validate 193-chore-setup-versioning-strategy --strict`, and commit `193: plan`.
- Apply in a fresh session (`/opsx:apply 193-chore-setup-versioning-strategy`), then `/opsx:verify`.
- `/opsx:archive` as the PR's last commit. Specs are skipped, so there's nothing to sync, and no decision here needs an ADR.
- Open the PR and squash-merge it as `193-chore-setup-versioning-strategy`. There are no prod steps.
- After the merge, publish the first release in the GitHub UI: Releases → Draft a new release → new tag `v1.0.0` on target `main` (the merge commit) → Generate release notes → replace the generated body with a one-line "Baseline: first tagged release" if you prefer → Publish. Then check that `git fetch --tags && git tag -l` lists `v1.0.0`.
