# Tasks

Written after the work was done (see the note in proposal.md). Each group is one commit that was already on the branch, and a ticked task was done and checked. No specs change.

## 1. Dependencies (`e3e96f9`)

- [x] 1.1 Run `pnpm update -r`, which updates `package.json`, `apps/api/package.json`, `apps/web/package.json`, `packages/types/package.json` and `pnpm-lock.yaml` within the current majors (D1, D2)
- [x] 1.2 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (lint has warnings, no errors)
- [x] 1.3 Check the app in the browser: register, log in and out; add, edit, tier and delete a note; create a project and put the note in it; open the project page and the dashboard. No console errors

## 2. API tests (`b977b25`)

- [x] 2.1 Run the tests on the old lockfile too, which shows that the same four unit suites and the e2e test already failed there with the same errors
- [x] 2.2 Map the `src/...`, `generated/...` and relative `.js` imports in the `jest` block of `apps/api/package.json` and in `apps/api/test/jest-e2e.json`, and run `test:e2e` with `--experimental-vm-modules` (D4)
- [x] 2.3 Rewrite `apps/api/test/app.e2e-spec.ts`: the 401 without a token, the greeting with one, and a read from Postgres, with the performance recorder replaced so that nothing is written
- [x] 2.4 Gate: `prisma generate`, `pnpm build` and `pnpm lint` pass, and so do 6 of 6 unit suites and 3 of 3 e2e tests

## 3. Node 24 (`d54be3f`)

- [x] 3.1 Move the three stages of `apps/api/Dockerfile.prod` to `node:24-alpine`, `engines.node` in `package.json` to `>=24.11.0` and `@types/node` in `apps/api/package.json` to 24, and state the version in `README.md` and `CLAUDE.md` (D3)
- [x] 3.2 Gate: `prisma generate`, `pnpm build`, `pnpm lint`, the unit tests and the e2e tests pass on Node 24.12
- [x] 3.3 Build the production image for arm64 and amd64. Run the arm64 one against a throwaway database with all migrations applied: auth, notes, projects, the feed order, the note total and Swagger respond as expected. On amd64, only the build and loading `bcrypt` were checked

The browser check in 1.3 wasn't repeated after group 3, which changes nothing in `apps/web`.

## Workflow follow-up

- Squash-merge the PR as `127-chore-update-deps`. There are no prod migrations or scripts to run.
- After the deploy, check that the API starts on Node 24 and that login and the feed work.
