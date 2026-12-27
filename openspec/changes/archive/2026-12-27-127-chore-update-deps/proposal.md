# Proposal

> Written on 2026-12-27, after the work was done. The change started as a plain `pnpm update`, without `/opsx:propose`, so this records what was changed and decided. It isn't a plan that was followed.

## Why

Issue #127. The dependencies of `apps/api`, `apps/web` and `packages/types` were behind, and `pnpm update` in the root had updated only the root package. Checking the update turned up two more problems that this change fixes:

- 4 of the 6 API unit suites and the e2e test failed before running anything, also on the old dependencies, because Jest couldn't resolve the `src/...` and `generated/...` imports. The tests couldn't say anything about the update.
- The production API image ran on Node 20, which reached end of life in April 2026, and the declared minimum of 20.19 was lower than what the installed `react-router` 8 and Babel 8 accept.

No observable behavior changes, so this change sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **Dependencies:** every workspace is updated within its current major versions, in the `package.json` files and `pnpm-lock.yaml`.
- **API tests:** Jest maps `src/...`, `generated/...` and the generated Prisma client's relative `.js` imports, in both the unit and e2e configs. The `test:e2e` script starts Jest with `--experimental-vm-modules`. The e2e spec checks the 401 without a token, the greeting with one, and a read from Postgres. It writes nothing to the database.
- **Node 24:** all three stages of `apps/api/Dockerfile.prod` use `node:24-alpine`, `engines.node` is `>=24.11.0`, `@types/node` in the API moves from 22 to 24, and `README.md` and `CLAUDE.md` state the new version. CI already used Node 24.

### Decisions

- **D1. Update within the current majors only, with `pnpm update -r`.** Each major upgrade gets its own issue and PR.
  - _Rejected: `pnpm update -r --latest`._ It would pull in every major at once. At the time it would also have paired `prisma` 8.0.0-rc.45 with `@prisma/client` 7.10.1.
- **D2. `react-router` in web is declared as `^8.5.5`, up from `^7.13.2`.** The app already ran 8.3.0, because the root `pnpm.overrides` allow versions above 7. `package.json` now says what is installed.
- **D3. Node 24 everywhere, at least 24.11.** CI and `apps/web` were on 24 already, and 24.11 is the lowest Node 24 that Babel 8 supports.
- **D4. `test:e2e` runs with `--experimental-vm-modules`.** Prisma 7 loads its query compiler with a dynamic import, which fails inside Jest without the flag. Node prints a warning on each run.
- **D5. One PR for the update, the test fix and Node 24.** The owner's call for the first two.
  - _Rejected: a separate PR for the test fix, merged first._

### Out of scope

- The major upgrades, tracked as sub-issues of #127: TypeScript 7 (#199), NestJS 12 (#200), ESLint 10 (#201), `@hookform/resolvers` 7 (#202), the small API dev tools (#203), Prisma 8 (#204) and Geist 6 (#205).
- The security findings from the review of the PR, which were there before it: a `.dockerignore` (#196), a non-root user in the API container (#197), and the `mysql2` and `effect` advisories (#198).
- Application code. Nothing under `apps/api/src` or `apps/web/src` changes.

## Capabilities

### New Capabilities

<!-- none: dependencies and tooling only (skip_specs) -->

### Modified Capabilities

<!-- none: dependencies and tooling only (skip_specs) -->

## Impact

- **apps/api:** `package.json` (dependencies, the `jest` block, `test:e2e`), `Dockerfile.prod`, `test/app.e2e-spec.ts` and `test/jest-e2e.json`.
- **apps/web:** `package.json` only.
- **@later/types:** a TypeScript patch update. The types don't change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `package.json`, `pnpm-lock.yaml`, `README.md` and `CLAUDE.md`.
- **Local setups:** they need Node 24.11 or later.
- **Prod:** nothing to run by hand. The merge deploys as usual, and the API image then runs on Node 24.
