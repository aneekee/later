# Tasks

No specs change. The group is one commit.

## 1. @hookform/resolvers 7

- [ ] 1.1 On 5.9.2, record the build, lint and `tsc` results, the peer warnings of `pnpm install`, and the login page's errors for empty, cleared, 255-character and 256-character fields, to compare with
- [ ] 1.2 Move `@hookform/resolvers` in `apps/web/package.json` to `^7.0.35` and update `pnpm-lock.yaml`; verify that the lockfile diff holds only this package
- [ ] 1.3 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (web lint has the same 14 warnings as before), and so does `tsc -b --force` in `apps/web`
- [ ] 1.4 In the browser: the errors from 1.1 are identical and invalid input sends no request; registering a new user and logging in as them work, and a wrong password shows the error toast

## Workflow follow-up

- Squash-merge the PR as `202-chore-upgrade-hookform-resolvers-to-7`. There are no prod migrations or scripts to run.
