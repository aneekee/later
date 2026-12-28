# Tasks

No specs change. The group is one commit.

## 1. NestJS 12

- [x] 1.1 Record the build, lint and test results on NestJS 11, and the responses of about 65 requests against a throwaway database, to compare with
- [x] 1.2 Run `nest upgrade --dry-run` on a copy of `apps/api` and review its report (D3)
- [x] 1.3 Move the nine `@nestjs/*` packages in `apps/api/package.json` to 12 and update `pnpm-lock.yaml`
- [x] 1.4 Add `--experimental-vm-modules` to the Jest scripts in `apps/api/package.json` (D2, D4), and mention it in `CLAUDE.md`
- [x] 1.5 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (web lint has the same 14 warnings as before), and so do 6 of 6 unit suites and 3 of 3 e2e tests. `test:cov` and `test:debug` run too
- [x] 1.6 Compare the same requests on NestJS 12: the 400, 401, 403 and 409 responses and the OpenAPI document are identical. The one difference is in the proposal
- [x] 1.7 In the browser: register, login, token refresh, logout, and the note, project, feed and dashboard pages work, and `/api/docs` loads. `nest start --watch` restarts on a change
- [x] 1.8 Build `apps/api/Dockerfile.prod` from the tracked files, start the image and repeat the requests against it: identical to the local NestJS 12 build

## Workflow follow-up

- Squash-merge the PR as `200-chore-upgrade-nestjs-to-12`. There are no prod migrations or scripts to run.
