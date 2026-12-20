# Later

Later is a feed-like notes app: users create, edit and tier notes, work through their stalest ones in a feed, gather them into projects and see totals on a dashboard. It's a pnpm + Turborepo monorepo of `apps/api` (NestJS), `apps/web` (React) and `packages/types`.

See [`CLAUDE.md`](CLAUDE.md) for commands, architecture and conventions, and [`docs/sdd-workflow.md`](docs/sdd-workflow.md) for the change loop.

## Branching and releases

- **Trunk-based.** Branch `<issue#>-<type>-<slug>` from `main` and open the PR straight to `main`. Each merge to `main` deploys.
- **One squash-merged PR per change,** titled with its branch name. Don't push to `main` directly: a direct push doesn't appear in the release notes.
- **SemVer tags on `main`,** `vMAJOR.MINOR.PATCH`. A release takes the largest bump that any PR since the previous tag calls for:
  - **major:** the product's model or core flow changes, so old habits no longer apply;
  - **minor:** a new user-visible feature or capability;
  - **patch:** only fixes, chores and refactors.
- **The first tag is `v1.0.0`,** a baseline on `main`. Earlier commits stay untagged.
- **Releases are made by hand in the GitHub UI** when a milestone is done: Releases → Draft a new release → new tag `vX.Y.Z` on target `main` → Generate release notes → edit → Publish. The notes list one line per PR merged since the previous tag, plus a compare link.
- **Tags are the only version.** The `version` fields in the `package.json` files aren't bumped.
