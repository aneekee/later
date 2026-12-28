# Tasks

No specs change. The group is one commit.

## 1. ESLint 10

- [x] 1.1 Record the `pnpm lint` output and the resolved configs of both apps on ESLint 9, to compare with
- [x] 1.2 Move `eslint` and `@eslint/js` to 10 in `apps/api/package.json` and `apps/web/package.json`, remove `@eslint/eslintrc` from `apps/api/package.json`, and update `pnpm-lock.yaml` with changes from this upgrade only
- [x] 1.3 Compare the lint output and the resolved configs with ESLint 9, and fix in the code whatever is new (D2). Nothing is new: the same 60 api and 89 web files are linted, with no problems in api and the same 14 warnings in web
- [x] 1.4 Add deliberate errors to `apps/api/src/main.ts` and `apps/web/src/App.tsx`, check that lint reports them and fails, and revert them. An unused variable and the new `preserve-caught-error` are reported in both
- [x] 1.5 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass, and so do 6 of 6 API unit tests. `pnpm check-types` runs nothing, because no package has that script, so `tsc` was run in both apps instead, and it passes

## Workflow follow-up

- Squash-merge the PR as `201-chore-upgrade-eslint-to-10`. There are no prod migrations or scripts to run.
