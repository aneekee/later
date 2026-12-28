# Tasks

No specs change. The group is one commit.

## 1. `.dockerignore`

- [x] 1.1 Add `.dockerignore` in the repo root (D1, D2, D3)
- [x] 1.2 List the context of the owner's main checkout, which holds env files, dumps, logs and worktrees: 219 files, 908 KB as a tar, and all of them are tracked
- [x] 1.3 Build `apps/api/Dockerfile.prod` from a checkout with `node_modules`, `dist` and `generated`: the context is 741 KB, `turbo prune api --docker` works without `.git`, and none of the excluded files are in the builder stage
- [x] 1.4 Start the container against a throwaway database: `GET /api` answers 401, and register, login, creating a project and listing projects work
- [x] 1.5 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (web lint has the same 14 warnings as before)

## Workflow follow-up

- Squash-merge the PR as `196-chore-add-dockerignore`. There are no prod migrations or scripts to run.
