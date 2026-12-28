# Tasks

No specs change. The group is one commit.

## 1. TypeScript 6.0.x

- [x] 1.1 Record the build, lint and test results and the API's `dist` on the old versions, to compare with
- [x] 1.2 Set `typescript` to `~6.0.3` in `package.json`, `apps/api/package.json`, `apps/web/package.json` and `packages/types/package.json`, and update `pnpm-lock.yaml` (D1, D2). The install reports no unmet `typescript` peers
- [x] 1.3 Remove `baseUrl` from `apps/web/tsconfig.json`
- [x] 1.4 Add `types` and `rootDir` to `apps/api/tsconfig.json` (D3)
- [x] 1.5 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (web lint has the same 14 warnings as before), and so do 6 of 6 unit suites and 3 of 3 e2e tests. The API's compiled output is identical to the old build
- [x] 1.6 `pnpm dev` starts both apps, and the API restarts after a change in `apps/api/src/main.ts`
- [x] 1.7 Run the steps of `apps/api/Dockerfile.prod` outside Docker: `turbo prune api`, a frozen install, `prisma generate` and the build
- [x] 1.8 Check both apps and `@later/types` with `tsc` 7.1.2: no config or type errors, so step 2 waits only for the tools

## Workflow follow-up

- Squash-merge the PR as `199-chore-upgrade-typescript-to-7`. There are no prod migrations or scripts to run.
- Keep #199 open, or open a new issue, for step 2: TypeScript 7 once `ts-jest` and the Nest CLI support it.
