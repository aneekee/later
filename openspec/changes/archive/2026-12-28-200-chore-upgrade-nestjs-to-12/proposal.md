# Proposal

## Why

Issue #200. NestJS 12 was left out of the dependency update in #195, because it is a major version for the whole framework: its packages are ESM-only, and it expects TypeScript 6, which #199 has since brought in. Staying on 11 means falling behind on fixes and on every package that follows the framework's major.

No behavior that the specs describe or that the web app relies on changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **All `@nestjs/*` packages in `apps/api` move together:** `common`, `core`, `platform-express` and `testing` to 12.7.6, `config` to 12.1.2, `jwt` to 12.0.6, `swagger` to 12.2.0, `cli` and `schematics` to 12.1.0.
- **The `test`, `test:watch`, `test:cov` and `test:debug` scripts** run Jest with `--experimental-vm-modules`, as `test:e2e` already did. Without it every suite fails with "Must use import to load ES Module".
- **`CLAUDE.md`** names NestJS 12 and the Jest flag.

### Decisions

- **D1. The API stays CommonJS.** Node 24 can `require()` the ESM packages, and the migration guide calls moving the app to ESM optional.
- **D2. Jest stays.** Its ESM support needs Node 24.9, which `engines.node` (`>=24.11.0`) covers.
  - _Rejected for now: Vitest, the new default for ESM projects._ It would be a second, unrelated migration.
- **D3. `nest upgrade` was only run with `--dry-run`** (in a `node:24-alpine` container), and its changes were made by hand with pnpm.
  - Its advice to set `"rootDir": "./src"` in `tsconfig.build.json` is not followed. `rootDir` is `./`, inherited from `tsconfig.json`, and `./src` would break the `dist/src/main` layout that `start:prod` and the Docker image use.
- **D4. `test:debug` starts `node_modules/jest/bin/jest.js`** instead of `.bin/jest`. The old path is pnpm's shell wrapper, so the script failed before this change too.

### What differs at runtime

About 65 requests were compared between the NestJS 11 and 12 builds (status, headers and body), and so was the OpenAPI document. One response differs:

- A URL with malformed percent-encoding that matches no route (`GET /api/v1/%E0%A4%A`) returns 400 "Failed to decode param" instead of 404. Routes with a parameter already returned this 400. It comes from the reworked HTTP adapter error mapping, and the web app never sends such a URL.

### Out of scope

- Moving the API to ESM, Vitest or oxlint.
- Raising `engines.node`. `@nestjs/schematics` declares Node 24.15 or later, but only `nest generate` and `nest upgrade` use it, and dry runs of both work on 24.12.
- TypeScript 7 (step 2 of #199).
- The unmet `chokidar` peer in the Nest CLI's own dependencies: `@angular-devkit/core` asks for 6 and the CLI brings 5. It's only used by the generators, and watch mode works.
- New NestJS 12 features, such as Standard Schema validation, route conflict checks and error codes.

## Capabilities

### New Capabilities

<!-- none: dependencies only (skip_specs) -->

### Modified Capabilities

<!-- none: dependencies only (skip_specs) -->

## Impact

- **apps/api:** `package.json`. Nothing under `src/` changes. In the compiled output, imports through the `src/*` and `generated/*` paths now end in `.js`.
- **apps/web, @later/types:** no change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml` and `CLAUDE.md`.
- **Prod:** nothing to run by hand.
