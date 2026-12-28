## Summary

There is no `.dockerignore`, so `COPY . .` in `apps/api/Dockerfile.prod` (line 7) copies every untracked local file into the builder stage and the build cache: env files, database dumps, query logs, worktrees and `node_modules`. The final image does not contain the env files.

A build from the project folder sent about 3 GB of context.

Found in the review of https://github.com/aneekee/later/pull/195; it predates that PR.

## Fix

Add a `.dockerignore` in the repo root (the build context is the root, see `scripts/build.sh`):

```
.git
.claude
**/node_modules
**/dist
**/.env*
apps/api/dumps
apps/api/logs
```

## Done when

- [ ] None of these files are in the builder stage.
- [ ] The image still builds, and the container starts and answers requests.

