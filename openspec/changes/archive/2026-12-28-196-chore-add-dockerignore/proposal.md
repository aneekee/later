# Proposal

## Why

Issue #196. The repo has no `.dockerignore`, and the builder stage of `apps/api/Dockerfile.prod` runs `COPY . .`. A build from a working checkout therefore copied `node_modules`, local env files, database dumps, query logs and Claude worktrees into the builder stage and Docker's build cache. The context was about 3 GB, and one such build filled Docker's disk and stopped the local Postgres.

This only changes what a build sends to Docker. No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **`.dockerignore`** in the repo root, which is the build context (see `scripts/build.sh`). It excludes `.git`, dependencies and build output, env files and local data, and tracked folders that the build doesn't use.

### Decisions

- **D1. A list of exclusions, not "exclude everything, then allow".** An allowlist would be stricter, but a new root config file or package would break the build until someone added it.
- **D2. `.git` is excluded.** `turbo prune api --docker` works without it.
- **D3. The list goes beyond the one in the issue.** It adds the other ignored local files (`.turbo`, `apps/api/generated`, `data`, `coverage`, logs, `*.pem`, `.DS_Store`), because Docker doesn't read `.gitignore`. It also adds the tracked folders `.agents`, `.github`, `brainstorm`, `docs` and `openspec`.

### Out of scope

- Running the container as a non-root user (#197).
- Any change to `Dockerfile.prod`.
- `apps/web` stays in the context. It's small, and `turbo prune` reads the whole workspace.
- Cleaning up old images and build cache on the owner's machine.

## Capabilities

### New Capabilities

<!-- none: tooling only (skip_specs) -->

### Modified Capabilities

<!-- none: tooling only (skip_specs) -->

## Impact

- **Root:** a new `.dockerignore`.
- **apps/api:** only the build context of its image. No code changes.
- **apps/web, @later/types, prisma/schema.prisma:** no change.
- **Prod:** nothing to run by hand.
