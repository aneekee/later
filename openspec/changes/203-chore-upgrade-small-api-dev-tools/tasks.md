# Tasks

No specs change. The group is one commit.

## 1. API dev tools

- [ ] 1.1 On the old versions, record the results of build, lint, unit tests, e2e tests and `tsc` in `apps/api`, to compare with
- [ ] 1.2 Confirm that nothing uses `ts-loader`: search the repo for it and for a webpack config, and check `nest-cli.json` (D1)
- [ ] 1.3 In `apps/api/package.json`, move `globals` to `^17.15.1` and `@types/supertest` to `^7.2.1`, remove `ts-loader`, and update `pnpm-lock.yaml`; verify that the lockfile diff holds only these packages and what only they bring in
- [ ] 1.4 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (the API has no lint warnings and web has the same 14 as before), and so do `pnpm --filter api test` and `pnpm --filter api test:e2e`
- [ ] 1.5 `tsc --noEmit -p tsconfig.json` in `apps/api` passes and covers `test/app.e2e-spec.ts`
- [ ] 1.6 `nest start --watch` starts the API without `ts-loader` and restarts on a change

## Workflow follow-up

- Squash-merge the PR as `203-chore-upgrade-small-api-dev-tools`. There are no prod migrations or scripts to run.
